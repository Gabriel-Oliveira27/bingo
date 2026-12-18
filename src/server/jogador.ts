import 'server-only';
import { randomUUID } from 'node:crypto';
import { and, eq, gt, sql } from 'drizzle-orm';
import { cookies } from 'next/headers';
import { assinaturaCartela, centroLivre, gerarCartela, lerCentro, sorteadorSeguro } from '@/domain/bingo';
import { modoValido } from '@/domain/jogo';
import { limparNome } from '@/domain/nome';
import { foraDaDisputa, lerRegras, progressoDaCartela } from '@/domain/premios';
import { db, schema } from './db';
import { buscarEvento, eventoComBolas, restricaoVioladaUnica, UUID } from './eventos';
import { bloquearPor, contarTentativa } from './limites';
import { marcarPresenca } from './presenca';
import { comRegistro, registrar } from './registros';
import { marcacoesDa, naRodada } from './rodada';
import { hashToken, novoToken } from './senha';
import { cookieSeguro, ipDoCliente } from './sessao';

/**
 * Área do jogador. A cartela fica presa ao aparelho por um cookie httpOnly com um segredo (só o hash vai para o banco):
 * quem tem só o link do evento não consegue abrir nem marcar a cartela de outra pessoa. Os números da cartela e a
 * vitória ficam no servidor; o celular só pede para marcar e o servidor confere se o número já saiu.
 */

const nomeCookie = (eventoId: number) => `bingo_cartela_${eventoId}`;

/** Limites de marcação: toques em geral e tentativas de marcar número que não saiu. */
export const LIMITE_TOQUES = { max: 40, janelaMs: 10_000 };
/** 3 tentativas de marcar número que não saiu, dentro de 30 s, pausam a marcação por 10 s. */
export const LIMITE_ERROS = { max: 3, janelaMs: 30_000, pausaMs: 10_000 };

type Bloqueio = { bloqueadoPorMs: number; motivo: 'toques' | 'erros' };

/** A cartela deste aparelho e, na mesma consulta, se a marcação dela está pausada por erros. */
async function cartelaDoAparelho(evento: schema.Evento) {
  const valor = (await cookies()).get(nomeCookie(evento.id))?.value;
  if (!valor) return null;
  const [id, token] = valor.split('.');
  if (!id || !token || !UUID.test(id)) return null;
  const { cartelas, limites } = schema;
  const [linha] = await db
    .select({
      cartela: cartelas,
      erros: limites.contagem,
      restanteMs: sql<number>`greatest(0, round(extract(epoch from (${limites.reiniciaEm} - now())) * 1000))::int`,
    })
    .from(cartelas)
    .leftJoin(limites, and(eq(limites.chave, sql`'erro:' || ${cartelas.id}::text`), gt(limites.reiniciaEm, sql`now()`)))
    .where(and(eq(cartelas.id, id), eq(cartelas.eventoId, evento.id), eq(cartelas.tokenHash, hashToken(token))))
    .limit(1);
  if (!linha) return null;
  const pausada = (linha.erros ?? 0) >= LIMITE_ERROS.max;
  return { ...linha.cartela, pausadaPorMs: pausada ? Number(linha.restanteMs) : 0 };
}

async function gravarCookie(eventoId: number, cartelaId: string, token: string) {
  (await cookies()).set(nomeCookie(eventoId), `${cartelaId}.${token}`, {
    httpOnly: true,
    sameSite: 'lax',
    secure: await cookieSeguro(),
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });
}

/** O que o celular do jogador vê: o evento, as bolas já liberadas, os prêmios que saíram e a própria cartela (se tiver). */
export async function estadoDoJogador(slug: string) {
  const dados = await eventoComBolas(slug);
  if (!dados) return null;
  const { evento } = dados;
  const agora = Date.now();
  const bolas = dados.bolas.filter((b) => b.liberadaEm.getTime() <= agora);
  const cartela = await cartelaDoAparelho(evento);
  const ordem = new Map(bolas.map((b) => [b.numero, b.ordem]));
  // O prêmio que sai com a bola que ainda está a caminho do histórico não pode aparecer antes dela.
  const premios = dados.premios.map((p) =>
    p.bola !== null && p.bola <= bolas.length ? p : { ...p, bola: null, ganhador: null, empatados: [], deFora: [], jogo: null },
  );
  const deFora = foraDaDisputa(premios, dados.disputa);

  let minha = null;
  if (cartela) {
    marcarPresenca(cartela.id);
    const p = progressoDaCartela(naRodada(cartela, bolas), ordem, premios, deFora);
    const bloqueio: Bloqueio | null = cartela.pausadaPorMs > 0 ? { bloqueadoPorMs: cartela.pausadaPorMs, motivo: 'erros' } : null;
    minha = {
      codigo: cartela.codigo,
      nome: cartela.nome,
      numeros: cartela.numeros,
      marcados: marcacoesDa(cartela, evento.rodada, ordem),
      automarcacao: cartela.automarcacao,
      versao: cartela.marcacoesVersao,
      /** Os prêmios que esta cartela levou nesta rodada. */
      vitorias: p.vitorias.map((v) => v.premio),
      acabou: p.acabou,
      /** Já ganhou um prêmio e, pelas regras do evento, não leva outro. */
      fora: p.fora,
      alvo: p.alvo,
      faltam: p.faltam,
      bloqueio,
    };
  }

  return {
    evento: {
      nome: evento.nome,
      modo: modoValido(evento.modo),
      rodada: evento.rodada,
      totalBolas: evento.totalBolas,
      centro: lerCentro(evento.centro),
      regras: lerRegras(evento.padroes),
      pausa: evento.pausa,
      revisoes: evento.revisoes,
      encerrado: evento.encerrado,
      inscricoesAbertas: evento.inscricoesAbertas,
    },
    bolas: bolas.map((b) => b.numero),
    // Só o nome de quem ganhou: o id das cartelas dos outros não sai do servidor.
    premios: premios.map(({ premio, bola, ganhador, empatados, deFora: semLevar, jogo }) => ({
      premio,
      bola,
      ganhador: ganhador && (dados.nomes.get(ganhador) ?? null),
      /** Saiu empatado e o telão ainda vai mostrar quem leva. */
      decidindo: bola !== null && ganhador === null,
      /** Esta cartela fechou na mesma bola: disputa o desempate ou já perdeu. */
      empatei: !!cartela && empatados.includes(cartela.id),
      /** Esta cartela também fechou, mas já tinha ganhado outro prêmio. */
      jaTinhaGanhado: !!cartela && semLevar.includes(cartela.id),
      jogo,
    })),
    cartela: minha,
  };
}

export type EstadoJogador = NonNullable<Awaited<ReturnType<typeof estadoDoJogador>>>;

/** Reabre a cartela de um pedido já atendido (a resposta anterior se perdeu): troca o segredo e devolve o id. */
async function reabrirPedido(eventoId: number, pedido: string, token: string) {
  const [c] = await db
    .update(schema.cartelas)
    .set({ tokenHash: hashToken(token) })
    .where(and(eq(schema.cartelas.eventoId, eventoId), eq(schema.cartelas.pedido, pedido)))
    .returning({ id: schema.cartelas.id });
  return c?.id ?? null;
}

/**
 * Gera a cartela do aparelho. Se o aparelho já tem cartela neste evento, devolve a mesma. O `pedido` é um código
 * aleatório que o celular guarda: se a resposta se perder no Wi-Fi e a pessoa tocar de novo, ela recebe a mesma
 * cartela, em vez de deixar uma cartela fantasma no placar.
 */
export async function pegarCartela(
  slug: string,
  nomeBruto: unknown,
  pedidoBruto: unknown,
): Promise<{ ok: true } | { ok: false; erro: string; status: number }> {
  const evento = await buscarEvento(slug);
  if (!evento) return { ok: false, erro: 'Este bingo não existe mais.', status: 404 };
  if (await cartelaDoAparelho(evento)) return { ok: true };

  const pedido = typeof pedidoBruto === 'string' && /^[0-9a-f]{32}$/.test(pedidoBruto) ? pedidoBruto : null;
  const token = novoToken();
  if (pedido) {
    const id = await reabrirPedido(evento.id, pedido, token);
    if (id) {
      await gravarCookie(evento.id, id, token);
      return { ok: true };
    }
  }

  const FECHADA = { ok: false, erro: 'As cartelas deste bingo não estão sendo distribuídas agora.', status: 409 } as const;
  if (evento.encerrado || !evento.inscricoesAbertas || evento.modo === 'impressa') return FECHADA;

  const nome = limparNome(nomeBruto);
  if ((nome.match(/\p{L}/gu) ?? []).length < 2) return { ok: false, erro: 'Escreva seu nome (pelo menos 2 letras).', status: 400 };

  const t = await contarTentativa(`nova-cartela:${evento.id}:${await ipDoCliente()}`, 60_000);
  if (t.contagem > 20) return { ok: false, erro: 'Muitas cartelas pedidas deste aparelho. Espere um minuto.', status: 429 };

  // Reserva o número da cartela (Cartela 1, 2, 3…) e confere de novo se a distribuição continua aberta: fechar no
  // telão vale na hora, mesmo para quem tocou em "Pegar" no mesmo segundo.
  const [vaga] = await db
    .update(schema.eventos)
    .set({ cartelasEmitidas: sql`${schema.eventos.cartelasEmitidas} + 1` })
    .where(and(eq(schema.eventos.id, evento.id), eq(schema.eventos.inscricoesAbertas, true), eq(schema.eventos.encerrado, false)))
    .returning({ codigo: schema.eventos.cartelasEmitidas, totalBolas: schema.eventos.totalBolas, centro: schema.eventos.centro });
  if (!vaga) return FECHADA;

  for (let tentativa = 0; tentativa < 10; tentativa++) {
    const numeros = gerarCartela(vaga.totalBolas, sorteadorSeguro, centroLivre(lerCentro(vaga.centro)));
    try {
      const id = randomUUID();
      await comRegistro(
        evento,
        db
          .insert(schema.cartelas)
          .values({
            id,
            eventoId: evento.id,
            codigo: vaga.codigo,
            nome,
            numeros,
            assinatura: assinaturaCartela(numeros),
            tokenHash: hashToken(token),
            rodadaMarcada: evento.rodada,
            pedido,
          })
          .returning({ id: schema.cartelas.id })
          .getSQL(),
        { tipo: 'cartela-entregue', cartela: { id, codigo: vaga.codigo, nome }, dados: { numeros } },
      );
      await gravarCookie(evento.id, id, token);
      return { ok: true };
    } catch (e) {
      const restricao = restricaoVioladaUnica(e);
      if (restricao === 'bingo_cartelas_evento_pedido' && pedido) {
        // Dois toques ao mesmo tempo com o mesmo pedido: o outro já criou; fica com aquela.
        const id = await reabrirPedido(evento.id, pedido, token);
        if (id) {
          await gravarCookie(evento.id, id, token);
          return { ok: true };
        }
      }
      if (restricao !== 'bingo_cartelas_evento_assinatura') throw e;
      // cartela igual a outra do evento: gera outra
    }
  }
  return { ok: false, erro: 'Não foi possível gerar uma cartela única. Tente de novo.', status: 500 };
}

/** As bolas que já valem para os jogadores. */
const liberadas = (bolas: { numero: number; liberadaEm: Date }[]) =>
  new Set(bolas.filter((b) => b.liberadaEm.getTime() <= Date.now()).map((b) => b.numero));

export type ResultadoMarcacao =
  | { ok: true; marcados: number[]; versao: number }
  | ({ ok: false; erro: string; status: number; aguardeMs?: number; errosAntesDaPausa?: number } & Partial<Bloqueio>);

/**
 * Marca ou desmarca um número. Regras do servidor (o celular não decide nada):
 * - só números da própria cartela;
 * - marcar só vale para número já liberado (no histórico do telão);
 * - número que acabou de aparecer no telão e ainda está indo para o histórico não é erro: volta 409 com quanto falta,
 *   e o celular tenta de novo sozinho;
 * - tentar marcar o que não saiu conta como erro; 3 erros em 30 s pausam a marcação por 10 s;
 * - toques demais em 10 s são recusados.
 * A gravação é um único UPDATE (o banco serializa toques simultâneos) e devolve a versão nova das marcações.
 */
export async function marcarNumero(slug: string, numero: unknown, marcar: unknown): Promise<ResultadoMarcacao> {
  const dados = await eventoComBolas(slug);
  if (!dados) return { ok: false, erro: 'Este bingo não existe mais.', status: 404 };
  const { evento, bolas } = dados;
  const cartela = await cartelaDoAparelho(evento);
  if (!cartela) return { ok: false, erro: 'Esta cartela não está mais neste aparelho.', status: 403 };
  if (typeof numero !== 'number' || !Number.isInteger(numero) || numero === 0 || !cartela.numeros.includes(numero))
    return { ok: false, erro: 'Esse número não está na sua cartela.', status: 400 };
  if (typeof marcar !== 'boolean') return { ok: false, erro: 'Pedido inválido.', status: 400 };

  const toques = await contarTentativa(`toque:${cartela.id}`, LIMITE_TOQUES.janelaMs);
  if (toques.contagem > LIMITE_TOQUES.max) {
    // Uma linha por pausa, não uma por toque.
    if (toques.contagem === LIMITE_TOQUES.max + 1) await registrar(evento, { tipo: 'toques-demais', cartela });
    return { ok: false, erro: 'Muitos toques seguidos.', status: 429, bloqueadoPorMs: toques.restanteMs, motivo: 'toques' };
  }
  if (cartela.pausadaPorMs > 0)
    return {
      ok: false,
      erro: 'Marcação pausada por tentar números que não saíram.',
      status: 429,
      bloqueadoPorMs: cartela.pausadaPorMs,
      motivo: 'erros',
    };

  // Outra aba ou um toque que já estava a caminho quando ela ligou: não há o que marcar.
  if (cartela.automarcacao)
    return { ok: true, marcados: marcacoesDa(cartela, evento.rodada, liberadas(bolas)), versao: cartela.marcacoesVersao };

  if (marcar) {
    const agora = Date.now();
    const bola = bolas.find((b) => b.numero === numero);
    const liberaEm = bola?.liberadaEm.getTime() ?? Infinity;
    if (liberaEm > agora) {
      if (bola && liberaEm - evento.tempoHistoricoMs <= agora)
        return { ok: false, erro: 'Essa bola acabou de sair. Ela vale assim que for para o histórico.', status: 409, aguardeMs: liberaEm - agora };
      const chave = `erro:${cartela.id}`;
      const e = await contarTentativa(chave, LIMITE_ERROS.janelaMs);
      const pausou = e.contagem >= LIMITE_ERROS.max;
      await registrar(evento, { tipo: 'errou', cartela, dados: { numero, pausou } });
      if (pausou) {
        const ms = await bloquearPor(chave, LIMITE_ERROS.pausaMs);
        return { ok: false, erro: 'Esse número ainda não saiu.', status: 422, bloqueadoPorMs: ms, motivo: 'erros' };
      }
      return { ok: false, erro: 'Esse número ainda não saiu.', status: 422, errosAntesDaPausa: LIMITE_ERROS.max - e.contagem };
    }
  }

  const r = await comRegistro<{ marcados: number[]; versao: number }>(
    evento,
    sql`
      update bingo_cartelas c set
        rodada_marcada = ${evento.rodada},
        rodada_tocada = ${evento.rodada},
        marcacoes_versao = c.marcacoes_versao + 1,
        marcados = coalesce((
          select jsonb_agg(n order by n) from (
            select t.v::int as n
            from jsonb_array_elements_text(
              case when c.rodada_marcada = ${evento.rodada} then c.marcados else '[]'::jsonb end
            ) as t(v)
            where t.v::int <> ${numero}::int
            union
            select ${numero}::int where ${marcar}::boolean
          ) s
        ), '[]'::jsonb)
      where c.id = ${cartela.id}::uuid
      returning c.marcados as marcados, c.marcacoes_versao as versao`,
    { tipo: marcar ? 'marcou' : 'desmarcou', cartela, dados: { numero } },
  );
  const [linha] = r;
  if (!linha) return { ok: false, erro: 'Esta cartela não está mais neste aparelho.', status: 403 };
  return { ok: true, marcados: linha.marcados, versao: Number(linha.versao) };
}

/**
 * Liga ou desliga a marcação automática da cartela deste aparelho. Ligada, o servidor conta como marcado todo número que
 * sai (ver marcacoesDa): nenhum toque passa pela rede, e vale também com o celular bloqueado. Ao desligar, o que ela
 * marcou fica marcado.
 */
export async function mudarAutomarcacao(slug: string, ligar: unknown): Promise<{ ok: true } | { ok: false; erro: string; status: number }> {
  if (typeof ligar !== 'boolean') return { ok: false, erro: 'Pedido inválido.', status: 400 };
  const dados = await eventoComBolas(slug);
  if (!dados) return { ok: false, erro: 'Este bingo não existe mais.', status: 404 };
  const { evento, bolas } = dados;
  const cartela = await cartelaDoAparelho(evento);
  if (!cartela) return { ok: false, erro: 'Esta cartela não está mais neste aparelho.', status: 403 };
  const toques = await contarTentativa(`toque:${cartela.id}`, LIMITE_TOQUES.janelaMs);
  if (toques.contagem > LIMITE_TOQUES.max) return { ok: false, erro: 'Muitos toques seguidos. Espere um pouco.', status: 429 };

  const { cartelas } = schema;
  await comRegistro(
    evento,
    db
      .update(cartelas)
      .set({
        automarcacao: ligar,
        rodadaTocada: evento.rodada,
        marcacoesVersao: sql`${cartelas.marcacoesVersao} + 1`,
        ...(ligar ? {} : { marcados: marcacoesDa(cartela, evento.rodada, liberadas(bolas)), rodadaMarcada: evento.rodada }),
      })
      .where(and(eq(cartelas.id, cartela.id), eq(cartelas.automarcacao, !ligar)))
      .returning({ id: cartelas.id })
      .getSQL(),
    { tipo: ligar ? 'automatica-ligada' : 'automatica-desligada', cartela },
  );
  return { ok: true };
}
