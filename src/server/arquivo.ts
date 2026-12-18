import 'server-only';
import { and, asc, desc, eq, sql } from 'drizzle-orm';
import { lerCentro } from '@/domain/bingo';
import { etapaDoEvento, modoValido } from '@/domain/jogo';
import type { Partida, Pessoa, PremioNaPartida } from '@/domain/partida';
import { podeAuditar } from '@/domain/papeis';
import { lerRegras, type Premio } from '@/domain/premios';
import { db, schema } from './db';
import { premiosNoPapel } from './registros';
import { apurar, bolasDaRodada, disputaDaRodada, marcacoesDa, ordemDas } from './rodada';
import type { UsuarioSessao } from './sessao';

/** O arquivo dos jogos: cada rodada inteira, de todos os eventos, inclusive os excluídos. */

const { cartelas, eventos, partidas, usuarios } = schema;

/**
 * A rodada atual do evento, do jeito que vai para o arquivo. `ganhadores`: os ids das cartelas que levaram prêmio, para
 * as regras de quem pode ganhar de novo nas próximas rodadas.
 */
export async function montarPartida(evento: schema.Evento): Promise<{ partida: Partida; ganhadores: string[] }> {
  const impressa = evento.modo === 'impressa';
  const [bolas, lista, disputa, papel] = await Promise.all([
    bolasDaRodada(evento.id, evento.rodada),
    db.select().from(cartelas).where(eq(cartelas.eventoId, evento.id)).orderBy(asc(cartelas.codigo)),
    disputaDaRodada(evento),
    impressa ? premiosNoPapel(evento) : [],
  ]);
  const regras = lerRegras(evento.padroes);
  const ordem = ordemDas(bolas);
  const porId = new Map(lista.map((c) => [c.id, c]));
  const pessoas = (ids: string[]): Pessoa[] => ids.flatMap((id) => porId.get(id) ?? []).map(({ codigo, nome }) => ({ codigo, nome }));
  const apurados = apurar(evento, lista, bolas, disputa, Infinity).premios;

  const anonimo = (nome: string): Pessoa => ({ codigo: null, nome });
  const noPapel = (premio: Premio): PremioNaPartida[] => {
    const saidas = papel.filter((p) => p.premio === premio);
    if (!saidas.length) return [{ premio, bola: null, ganhador: null, empatados: [], deFora: [], jogo: null }];
    return saidas.map((p) => ({ premio, bola: p.bola, ganhador: anonimo(p.nome), empatados: p.empatados.map(anonimo), deFora: [], jogo: p.jogo }));
  };
  const premios: PremioNaPartida[] = impressa
    ? regras.premios.flatMap(noPapel)
    : apurados.map((p) => ({
        premio: p.premio,
        bola: p.bola,
        ganhador: pessoas(p.ganhador ? [p.ganhador] : [])[0] ?? null,
        empatados: pessoas(p.empatados),
        deFora: pessoas(p.deFora),
        jogo: p.jogo,
      }));

  return {
    partida: {
      evento: evento.nome,
      modo: modoValido(evento.modo),
      totalBolas: evento.totalBolas,
      centro: lerCentro(evento.centro),
      regras,
      bolas: bolas.map((b) => ({ numero: b.numero, ordem: b.ordem, em: b.criadoEm.toISOString(), automatico: b.automatico })),
      cartelas: lista.map((c) => ({
        id: c.id,
        codigo: c.codigo,
        nome: c.nome,
        numeros: c.numeros,
        marcados: marcacoesDa(c, evento.rodada, ordem),
        automarcacao: c.automarcacao,
        entregueEm: c.criadaEm.toISOString(),
      })),
      premios,
    },
    ganhadores: apurados.flatMap((p) => p.ganhador ?? []),
  };
}

/** Os eventos que a pessoa pode auditar, com o que já se jogou em cada um. Os mais recentes primeiro. */
export async function listarArquivo(quem: UsuarioSessao) {
  // Dentro das subconsultas a coluna vai com o nome da tabela: sem junção, o Drizzle escreveria só "id".
  const lista = await db
    .select({
      id: eventos.id,
      nome: eventos.nome,
      modo: eventos.modo,
      rodada: eventos.rodada,
      encerrado: eventos.encerrado,
      inscricoesAbertas: eventos.inscricoesAbertas,
      criadoEm: eventos.criadoEm,
      excluidoEm: eventos.excluidoEm,
      /** Nulo: o usuário de quem criou foi excluído. */
      criador: usuarios.nome,
      cartelas: sql<number>`(select count(*) from bingo_cartelas c where c.evento_id = bingo_eventos.id)::int`,
      bolas: sql<number>`(select count(*) from bingo_sorteios s where s.evento_id = bingo_eventos.id and s.rodada = bingo_eventos.rodada)::int`,
      jogadas: sql<number>`(select count(distinct s.rodada) from bingo_sorteios s where s.evento_id = bingo_eventos.id)::int`,
      ultima: sql<string | null>`(select max(s.criado_em) from bingo_sorteios s where s.evento_id = bingo_eventos.id)`,
    })
    .from(eventos)
    .leftJoin(usuarios, eq(usuarios.id, eventos.criadoPor))
    .where(quem.papel === 'admin' ? undefined : eq(eventos.criadoPor, quem.id))
    .orderBy(desc(eventos.criadoEm));
  return lista.map(({ ultima, modo, ...e }) => ({ ...e, modo: modoValido(modo), etapa: etapaDoEvento(e), ultimaBola: ultima ? new Date(ultima) : null }));
}

/** O evento pelo id, mesmo excluído. Para quem não pode auditar, é como se não existisse. */
export async function eventoDoArquivo(idBruto: string, quem: UsuarioSessao) {
  const id = /^\d{1,9}$/.test(idBruto) ? Number(idBruto) : null;
  if (id === null) return null;
  const [evento] = await db.select().from(eventos).where(eq(eventos.id, id)).limit(1);
  return evento && podeAuditar(quem, evento.criadoPor) ? evento : null;
}

export type RodadaDoArquivo = {
  rodada: number;
  partida: Partida;
  /** 'guardada': já terminou. 'atual': a que está no evento agora. 'so-bolas': de antes de existir o arquivo. */
  situacao: 'guardada' | 'atual' | 'so-bolas';
};

/** Uma rodada do evento. As que terminaram vêm do arquivo; a atual é montada agora. */
export async function rodadaDoArquivo(evento: schema.Evento, rodada: number): Promise<RodadaDoArquivo | null> {
  if (!Number.isInteger(rodada) || rodada < 1 || rodada > evento.rodada) return null;
  if (rodada === evento.rodada) return { rodada, situacao: 'atual', partida: (await montarPartida(evento)).partida };
  const [guardada] = await db
    .select({ dados: partidas.dados })
    .from(partidas)
    .where(and(eq(partidas.eventoId, evento.id), eq(partidas.rodada, rodada)));
  if (guardada) return { rodada, situacao: 'guardada', partida: guardada.dados };
  const bolas = await bolasDaRodada(evento.id, rodada);
  return {
    rodada,
    situacao: 'so-bolas',
    partida: {
      evento: evento.nome,
      modo: modoValido(evento.modo),
      totalBolas: evento.totalBolas,
      centro: lerCentro(evento.centro),
      regras: lerRegras(evento.padroes),
      bolas: bolas.map((b) => ({ numero: b.numero, ordem: b.ordem, em: b.criadoEm.toISOString(), automatico: b.automatico })),
      cartelas: [],
      premios: [],
    },
  };
}

/** Todas as rodadas do evento, para baixar. */
export async function todasAsRodadas(evento: schema.Evento) {
  const rodadas = await Promise.all(Array.from({ length: evento.rodada }, (_, i) => rodadaDoArquivo(evento, i + 1)));
  return rodadas.filter((r): r is RodadaDoArquivo => r !== null);
}
