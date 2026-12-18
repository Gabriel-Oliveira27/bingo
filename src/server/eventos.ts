import 'server-only';
import { randomBytes } from 'node:crypto';
import { and, asc, count, desc, eq, isNull, sql } from 'drizzle-orm';
import { type Centro, centroLivre, ehCentro, lerCentro, semMarcar, sortearNumero, totalValido } from '@/domain/bingo';
import { calcularEstatisticas, numerosQueFecham } from '@/domain/estatisticas';
import { etapaDoEvento, modoValido, problemaNaTecla, QUEDA_MS, VELOCIDADES, velocidadeValida } from '@/domain/jogo';
import {
  compararPlacar,
  disputando,
  esperaDesempate,
  foraDaDisputa,
  gravarRegras,
  lerRegras,
  mesmaDisputa,
  problemaNasRegras,
  progressoDaCartela,
  type Regras,
} from '@/domain/premios';
import type { Tipo } from '@/domain/registros';
import { montarPartida } from './arquivo';
import { db, schema } from './db';
import { estaPresente } from './presenca';
import { comRegistro, inserirRegistros, type Operador, premiosNoPapel, registrar } from './registros';
import {
  anotarPremios,
  apurar,
  type Bola,
  bolasDaRodada,
  cartelasParaApurar,
  disputaDaRodada,
  encenacao,
  marcacoesDa,
  naRodada,
  ordemDas,
  registrosDosPremios,
} from './rodada';

const { eventos, cartelas, sorteios } = schema;

/** Tempo que um número liberado pode ficar sem marcar antes de contar como "atrasado". */
export const FOLGA_MARCAR_MS = 20_000;

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Nome da restrição única violada (erro 23505 do Postgres), ou null se o erro for outro. */
export function restricaoVioladaUnica(e: unknown): string | null {
  for (let x = e as { code?: string; constraint?: string; cause?: unknown } | undefined, i = 0; x && i < 4; i++) {
    if (x.code === '23505') return x.constraint ?? '';
    x = x.cause as typeof x;
  }
  return null;
}

function slugDe(nome: string) {
  const base = nome
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  // 40 bits aleatórios: o link do evento é público e não dá para adivinhar o de outro setor pelo nome.
  return `${base || 'bingo'}-${randomBytes(5).toString('hex')}`;
}

/** Eventos para a tela inicial, os abertos primeiro, com a etapa em que cada um está. */
export async function listarEventos() {
  const lista = await db
    .select({
      id: eventos.id,
      slug: eventos.slug,
      nome: eventos.nome,
      rodada: eventos.rodada,
      encerrado: eventos.encerrado,
      modo: eventos.modo,
      inscricoesAbertas: eventos.inscricoesAbertas,
      totalBolas: eventos.totalBolas,
      criadoEm: eventos.criadoEm,
      acessadoEm: eventos.acessadoEm,
      cartelas: count(cartelas.id),
      bolas: sql<number>`(select count(*) from bingo_sorteios s where s.evento_id = ${eventos.id} and s.rodada = ${eventos.rodada})::int`,
    })
    .from(eventos)
    .leftJoin(cartelas, eq(cartelas.eventoId, eventos.id))
    .where(isNull(eventos.excluidoEm))
    .groupBy(eventos.id)
    .orderBy(asc(eventos.encerrado), desc(eventos.criadoEm));
  return lista.map(({ acessadoEm, modo, ...e }) => {
    const etapa = etapaDoEvento(e);
    return {
      ...e,
      modo: modoValido(modo),
      etapa,
      /** Ainda é um presente fechado na lista: ninguém abriu o presente nem uma tela do evento. */
      fechado: acessadoEm === null && etapa === 'nao-iniciado',
    };
  });
}

/** Guarda o primeiro acesso ao evento: abrir o presente na lista ou, direto, uma das telas dele. */
export async function registrarAcesso(evento: schema.Evento) {
  if (evento.acessadoEm) return;
  await db
    .update(eventos)
    .set({ acessadoEm: new Date() })
    .where(and(eq(eventos.id, evento.id), isNull(eventos.acessadoEm)));
}

export async function criarEvento(nome: string, usuario: Operador) {
  for (let tentativa = 0; ; tentativa++) {
    try {
      const [e] = await db.insert(eventos).values({ nome, slug: slugDe(nome), criadoPor: usuario.id }).returning();
      await registrar(e, { tipo: 'evento-criado', usuario, dados: { nome } });
      return e;
    } catch (e) {
      if (tentativa >= 3 || restricaoVioladaUnica(e) === null) throw e;
    }
  }
}

/** O evento pelo endereço. Um excluído não existe mais para as telas nem para os celulares. */
export async function buscarEvento(slug: string) {
  const [e] = await db
    .select()
    .from(eventos)
    .where(and(eq(eventos.slug, slug), isNull(eventos.excluidoEm)))
    .limit(1);
  return e ?? null;
}

/** Para os celulares: em que bola cada prêmio saiu e para quem. Conta também a bola que ainda está a caminho. */
async function apurarRodada(evento: schema.Evento, bolas: Bola[]) {
  // Com cartelas de papel não há o que apurar. Sem bola também não.
  const semNada = evento.modo === 'impressa' || !bolas.length;
  const [lista, disputa] = await Promise.all([semNada ? [] : cartelasParaApurar(evento.id), disputaDaRodada(evento)]);
  return { ...apurar(evento, lista, bolas, disputa, Date.now()), nomes: new Map(lista.map((c) => [c.id, c.nome])) };
}

/*
 * Cache curto do evento, das bolas e dos prêmios para os celulares: 150 aparelhos consultando a cada 2 s viram uma
 * consulta por slug a cada 0,7 s. É seguro porque uma bola só vale para os jogadores pelo menos 3,4 s depois de sorteada (giro
 * mínimo de 2 s + queda de 0,9 s + destaque mínimo de 0,5 s), e o filtro "já liberada" é feito a cada pedido, nunca guardado.
 */
const CACHE_MS = 700;
type EventoComBolas = { evento: schema.Evento; bolas: Bola[] } & Awaited<ReturnType<typeof apurarRodada>>;
const cache = new Map<string, { ate: number; valor: Promise<EventoComBolas | null> }>();

export function eventoComBolas(slug: string) {
  const guardado = cache.get(slug);
  if (guardado && guardado.ate > Date.now()) return guardado.valor;
  const valor = (async () => {
    const evento = await buscarEvento(slug);
    if (!evento) return null;
    const bolas = await bolasDaRodada(evento.id, evento.rodada);
    return { evento, bolas, ...(await apurarRodada(evento, bolas)) };
  })();
  cache.set(slug, { ate: Date.now() + CACHE_MS, valor });
  valor.catch(() => cache.delete(slug));
  if (cache.size > 200) for (const [k, v] of cache) if (v.ate <= Date.now()) cache.delete(k);
  return valor;
}

/** Chamado depois de qualquer mudança no evento, para os celulares verem na hora. */
export function esquecerEvento(slug: string) {
  cache.delete(slug);
}

/** Configurações que o sorteador pode mudar, com os limites pedidos. */
export type MudancaConfig = Partial<{
  nome: string;
  modo: string;
  totalBolas: number;
  centro: Centro;
  regras: Regras;
  narrar: boolean;
  velocidadeGiro: string;
  tempoGiroMs: number;
  tempoHistoricoMs: number;
  autoAtivo: boolean;
  autoIntervaloS: number;
  teclaSortear: string;
  teclaAuto: string;
  revisaoAtiva: boolean;
  limiteRevisao: number;
}>;

const entre = (v: unknown, min: number, max: number): v is number =>
  typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;

/** Valida e aplica a mudança. Retorna a mensagem de erro, ou null. */
export async function mudarConfig(evento: schema.Evento, m: MudancaConfig, usuario: Operador): Promise<string | null> {
  const set: Partial<schema.Evento> = {};
  if (m.nome !== undefined) {
    const nome = typeof m.nome === 'string' ? m.nome.trim().replace(/\s+/g, ' ') : '';
    if (nome.length < 2 || nome.length > 60) return 'O nome do evento precisa ter de 2 a 60 letras.';
    set.nome = nome;
  }
  // Bolas, modo e número no centro só mudam sem cartelas entregues e sem bola na rodada: as letras e as cartelas
  // dependem deles.
  let precisaVazio = false;
  if (m.modo !== undefined) {
    const modo = modoValido(m.modo);
    if (modo !== m.modo) return 'Escolha entre cartelas no celular e cartelas impressas.';
    if (modo !== evento.modo) {
      precisaVazio = true;
      if (modo === 'impressa') set.inscricoesAbertas = false;
    }
    set.modo = modo;
  }
  if (m.totalBolas !== undefined) {
    if (!totalValido(m.totalBolas)) return 'A quantidade de bolas vai de 50 a 100, de 5 em 5.';
    if (m.totalBolas !== evento.totalBolas) precisaVazio = true;
    set.totalBolas = m.totalBolas;
  }
  if (m.centro !== undefined) {
    if (!ehCentro(m.centro)) return 'Escolha o que vai no centro da cartela.';
    // Só o desenho da casa livre muda com o jogo andando: número no centro muda as próprias cartelas.
    if (centroLivre(m.centro) !== centroLivre(lerCentro(evento.centro))) precisaVazio = true;
    set.centro = m.centro;
  }
  if (m.regras !== undefined) {
    const problema = problemaNasRegras(m.regras);
    if (problema) return problema;
    // Trocar o que vale no meio da rodada reescreveria o passado (alguém "ganharia" numa bola antiga). O nome do que se
    // ganha pode mudar a qualquer hora.
    const novas = lerRegras(gravarRegras(m.regras));
    if (!mesmaDisputa(novas, lerRegras(evento.padroes))) {
      const [{ n }] = await db
        .select({ n: count() })
        .from(sorteios)
        .where(and(eq(sorteios.eventoId, evento.id), eq(sorteios.rodada, evento.rodada)));
      if (n > 0) return 'O que dá prêmio, e quem pode ganhar de novo, só muda antes da primeira bola da rodada.';
    }
    set.padroes = gravarRegras(novas);
  }
  if (m.narrar !== undefined) set.narrar = Boolean(m.narrar);
  if (m.velocidadeGiro !== undefined) {
    if (!VELOCIDADES.some((v) => v === m.velocidadeGiro)) return 'Escolha a velocidade calma, normal ou rápida.';
    set.velocidadeGiro = m.velocidadeGiro;
  }
  if (m.tempoGiroMs !== undefined) {
    if (!entre(m.tempoGiroMs, 2000, 10000)) return 'O giro do globo vai de 2 a 10 segundos.';
    set.tempoGiroMs = Math.round(m.tempoGiroMs);
  }
  if (m.tempoHistoricoMs !== undefined) {
    if (!entre(m.tempoHistoricoMs, 500, 10000)) return 'O tempo em destaque vai de 0,5 a 10 segundos.';
    set.tempoHistoricoMs = Math.round(m.tempoHistoricoMs);
  }
  if (m.autoAtivo !== undefined) set.autoAtivo = Boolean(m.autoAtivo);
  if (m.autoIntervaloS !== undefined) {
    if (m.autoIntervaloS !== 60 && m.autoIntervaloS !== 120) return 'O intervalo automático é de 1 ou 2 minutos.';
    set.autoIntervaloS = m.autoIntervaloS;
  }
  for (const campo of ['teclaSortear', 'teclaAuto'] as const) {
    if (m[campo] === undefined) continue;
    const problema = problemaNaTecla(m[campo]);
    if (problema) return problema;
    set[campo] = m[campo];
  }
  if ((set.teclaSortear ?? evento.teclaSortear) === (set.teclaAuto ?? evento.teclaAuto))
    return 'Sortear e ligar o automático precisam de teclas diferentes.';
  if (m.revisaoAtiva !== undefined) set.revisaoAtiva = Boolean(m.revisaoAtiva);
  if (m.limiteRevisao !== undefined) {
    if (m.limiteRevisao !== 2 && m.limiteRevisao !== 3) return 'A revisão é sugerida com 2 ou 3 pessoas.';
    set.limiteRevisao = m.limiteRevisao;
  }
  const mudou = Object.fromEntries(
    (Object.keys(set) as (keyof typeof set)[])
      .filter((k) => JSON.stringify(set[k]) !== JSON.stringify(evento[k]))
      .map((k) => [k, [evento[k], set[k]]]),
  );
  if (!Object.keys(mudou).length) return null;
  // Conferido no próprio UPDATE: uma cartela gerada no meio do caminho não fica com as letras erradas.
  const vazio = sql`not exists (select 1 from bingo_cartelas where evento_id = ${evento.id})
    and not exists (select 1 from bingo_sorteios where evento_id = ${evento.id} and rodada = ${evento.rodada})`;
  const r = await comRegistro(
    evento,
    db
      .update(eventos)
      .set(set)
      .where(precisaVazio ? and(eq(eventos.id, evento.id), vazio) : eq(eventos.id, evento.id))
      .returning({ id: eventos.id })
      .getSQL(),
    { tipo: 'configuracao', usuario, dados: { mudou } },
  );
  esquecerEvento(evento.slug);
  if (!r.length)
    return 'A quantidade de bolas, o tipo de cartela e o número no centro só mudam antes da primeira cartela e da primeira bola.';
  return null;
}

/** O que o passo a passo de configuração mostra, e quantas cartelas e bolas já travam parte das escolhas. */
export async function resumoParaConfigurar(evento: schema.Evento) {
  const [[c], [b]] = await Promise.all([
    db.select({ n: count() }).from(cartelas).where(eq(cartelas.eventoId, evento.id)),
    db
      .select({ n: count() })
      .from(sorteios)
      .where(and(eq(sorteios.eventoId, evento.id), eq(sorteios.rodada, evento.rodada))),
  ]);
  const config = {
    modo: modoValido(evento.modo),
    totalBolas: evento.totalBolas,
    centro: lerCentro(evento.centro),
    regras: lerRegras(evento.padroes),
    velocidadeGiro: velocidadeValida(evento.velocidadeGiro),
    tempoGiroMs: evento.tempoGiroMs,
    tempoHistoricoMs: evento.tempoHistoricoMs,
    narrar: evento.narrar,
    revisaoAtiva: evento.revisaoAtiva,
    limiteRevisao: evento.limiteRevisao,
    autoAtivo: evento.autoAtivo,
    autoIntervaloS: evento.autoIntervaloS,
    teclaSortear: evento.teclaSortear,
    teclaAuto: evento.teclaAuto,
  };
  return { config, cartelas: c.n, bolas: b.n };
}
export type ConfigJogo = Awaited<ReturnType<typeof resumoParaConfigurar>>['config'];

export type ResultadoSorteio =
  | { ok: true; numero: number; ordem: number; giroMs: number; historicoMs: number; liberadaEm: number }
  | { ok: false; erro: string; status: number };

/**
 * Sorteia a próxima bola. A bola só passa a valer para os jogadores em `liberadaEm` (giro + queda no copinho + tempo
 * em destaque), e a próxima só pode sair depois disso. Os índices únicos barram duplicatas de cliques simultâneos.
 */
export async function sortearBola(evento: schema.Evento, automatico: boolean, usuario: Operador): Promise<ResultadoSorteio> {
  if (evento.encerrado) return { ok: false, erro: 'Este evento foi encerrado.', status: 409 };
  if (evento.pausa === 'revisao') return { ok: false, erro: 'Termine a revisão antes de sortear.', status: 409 };

  for (let tentativa = 0; tentativa < 5; tentativa++) {
    const [bolas, lista, disputa] = await Promise.all([
      bolasDaRodada(evento.id, evento.rodada),
      evento.modo === 'impressa' ? [] : cartelasParaApurar(evento.id),
      disputaDaRodada(evento),
    ]);
    const anterior = bolas.at(-1);
    if (anterior && anterior.liberadaEm.getTime() > Date.now())
      return { ok: false, erro: 'A bola anterior ainda está indo para o histórico.', status: 409 };
    // Quem leva este prêmio pode mudar quem ainda disputa os próximos: a próxima bola espera o desempate terminar.
    if (apurar(evento, lista, bolas, disputa, Date.now()).premios.some(esperaDesempate))
      return { ok: false, erro: 'Houve empate. Faça o desempate antes da próxima bola.', status: 409 };
    const numero = sortearNumero(
      bolas.map((b) => b.numero),
      evento.totalBolas,
    );
    if (numero === null) return { ok: false, erro: 'Todas as bolas já saíram.', status: 409 };
    const ordem = bolas.length + 1;
    // O que esta bola decide já vai para o diário junto com ela.
    const agora = new Date();
    const comEla = [...bolas, { numero, ordem, criadoEm: agora, liberadaEm: new Date(agora.getTime() + 1), automatico }];
    const novos = [
      { tipo: 'bola' as const, usuario: automatico ? undefined : usuario, dados: { numero, ordem, automatico } },
      ...registrosDosPremios(evento, apurar(evento, lista, comEla, disputa, Infinity).premios, lista),
    ];
    try {
      // Só insere se o evento ainda está como foi lido: mesma rodada, sem revisão, não encerrado e sem bola a caminho.
      // Assim uma revisão ou nova rodada que entrou entre a leitura e o sorteio não deixa sair bola fora de hora. O pedido
      // do automático só vale com ele ligado: um telão que não ficou sabendo que desligaram não sorteia sozinho.
      const r = await db.execute<{ numero: number; ordem: number; liberada_em: string; giro: number; historico: number }>(sql`
        with feito as (
          insert into bingo_sorteios (evento_id, rodada, numero, ordem, liberada_em, automatico)
          select e.id, e.rodada, ${numero}, ${ordem},
                 ${agora}::timestamptz + make_interval(secs => (e.tempo_giro_ms + ${QUEDA_MS}::int + e.tempo_historico_ms) / 1000.0),
                 ${automatico}::boolean
          from bingo_eventos e
          where e.id = ${evento.id} and e.rodada = ${evento.rodada} and not e.encerrado and e.excluido_em is null and e.pausa is null
            and (e.auto_ativo or not ${automatico}::boolean)
            and not exists (
              select 1 from bingo_sorteios s where s.evento_id = e.id and s.rodada = e.rodada and s.liberada_em > ${agora}::timestamptz
            )
          returning numero, ordem, liberada_em
        ),
        anotado as (${inserirRegistros(evento, novos, sql`where exists (select 1 from feito)`)})
        select f.*, e.tempo_giro_ms as giro, e.tempo_historico_ms as historico
        from feito f, bingo_eventos e where e.id = ${evento.id}
      `);
      const b = r.rows[0];
      if (!b) return { ok: false, erro: 'O sorteio mudou (revisão, nova rodada ou bola a caminho). Tente de novo.', status: 409 };
      esquecerEvento(evento.slug);
      return {
        ok: true,
        numero: Number(b.numero),
        ordem: Number(b.ordem),
        giroMs: Number(b.giro),
        historicoMs: Number(b.historico),
        liberadaEm: new Date(b.liberada_em).getTime(),
      };
    } catch (e) {
      // Só repete quando outro sorteio simultâneo pegou a mesma ordem ou número; qualquer outro erro sobe.
      if (restricaoVioladaUnica(e) === null) throw e;
    }
  }
  return { ok: false, erro: 'O sorteio ficou ocupado. Tente de novo.', status: 503 };
}

export const ACOES = [
  'abrir-presente',
  'nova-rodada',
  'encerrar',
  'reabrir',
  'revisao',
  'retomar',
  'abrir-inscricoes',
  'fechar-inscricoes',
] as const;
export type Acao = (typeof ACOES)[number];

/**
 * Executa a ação. `rodada` é a rodada que a pessoa está vendo, e só a nova rodada precisa dela. Retorna a mensagem de
 * erro, ou null. Pedir o que já está feito não faz nada.
 */
export async function executarAcao(evento: schema.Evento, acao: Acao, usuario: Operador, rodada?: unknown): Promise<string | null> {
  if (acao === 'nova-rodada') return novaRodada(evento, rodada, usuario);
  if (acao === 'abrir-inscricoes') {
    if (evento.encerrado) return 'Este evento foi encerrado. Reabra antes de distribuir cartelas.';
    if (evento.modo === 'impressa') return 'Este evento usa cartelas impressas. Não há cartelas para liberar no celular.';
  }
  const { tipo, set, feita }: { tipo: Tipo; set: Partial<schema.Evento>; feita: boolean } = {
    'abrir-presente': { tipo: 'evento-aberto' as const, set: { acessadoEm: new Date() }, feita: evento.acessadoEm !== null },
    encerrar: { tipo: 'encerrado' as const, set: { encerrado: true, inscricoesAbertas: false, pausa: null, autoAtivo: false }, feita: evento.encerrado },
    reabrir: { tipo: 'reaberto' as const, set: { encerrado: false }, feita: !evento.encerrado },
    revisao: { tipo: 'revisao-comecou' as const, set: { pausa: 'revisao', revisoes: evento.revisoes + 1 }, feita: evento.pausa === 'revisao' },
    retomar: { tipo: 'revisao-terminou' as const, set: { pausa: null }, feita: evento.pausa === null },
    'abrir-inscricoes': { tipo: 'distribuicao-aberta' as const, set: { inscricoesAbertas: true }, feita: evento.inscricoesAbertas },
    'fechar-inscricoes': { tipo: 'distribuicao-encerrada' as const, set: { inscricoesAbertas: false }, feita: !evento.inscricoesAbertas },
  }[acao];
  if (feita) return null;
  await comRegistro(evento, db.update(eventos).set(set).where(eq(eventos.id, evento.id)).returning({ id: eventos.id }).getSQL(), { tipo, usuario });
  esquecerEvento(evento.slug);
  return null;
}

/**
 * Guarda a rodada inteira no arquivo e começa outra, no mesmo comando. Só vale para a rodada que a pessoa estava vendo:
 * um clique repetido, ou vindo de outra tela, não pula duas.
 */
async function novaRodada(evento: schema.Evento, vista: unknown, usuario: Operador): Promise<string | null> {
  const MUDOU = 'A rodada já mudou. Confira na tela e tente de novo.';
  if (vista !== evento.rodada) return MUDOU;
  if (evento.encerrado) return 'Este evento foi encerrado. Reabra antes de começar outra rodada.';
  const { partida, ganhadores } = await montarPartida(evento);
  if (!partida.bolas.length) return 'Nenhuma bola saiu nesta rodada ainda.';
  const r = await db.execute(sql`
    with feito as (
      update bingo_eventos set rodada = rodada + 1, pausa = null, auto_ativo = false, revisoes = 0
      where id = ${evento.id} and rodada = ${evento.rodada} and not encerrado
      returning id
    ),
    guardada as (
      insert into bingo_partidas (evento_id, rodada, ganhadores, dados)
      select id, ${evento.rodada}::int, ${JSON.stringify(ganhadores)}::jsonb, ${JSON.stringify(partida)}::jsonb from feito
      on conflict (evento_id, rodada) do update set ganhadores = excluded.ganhadores, dados = excluded.dados, criada_em = now()
    ),
    anotado as (${inserirRegistros(evento, [{ tipo: 'rodada-nova', rodada: evento.rodada + 1, usuario }], sql`where exists (select 1 from feito)`)})
    select id from feito`);
  esquecerEvento(evento.slug);
  return r.rows.length ? null : MUDOU;
}

/**
 * Tira o evento das telas e dos celulares. Nada é apagado: as cartelas, as bolas e as rodadas continuam no arquivo.
 */
export async function excluirEvento(evento: schema.Evento, usuario: Operador) {
  await comRegistro(
    evento,
    db
      .update(eventos)
      .set({ excluidoEm: new Date(), inscricoesAbertas: false, autoAtivo: false })
      .where(eq(eventos.id, evento.id))
      .returning({ id: eventos.id })
      .getSQL(),
    { tipo: 'evento-excluido', usuario, dados: { nome: evento.nome } },
  );
  esquecerEvento(evento.slug);
}

/**
 * Tira uma cartela do evento (pegou por engano, foi embora). Some do placar; o celular dessa pessoa volta para a tela
 * de pegar cartela e pode pegar outra. Os números e as marcações dela ficam no diário.
 */
export async function removerCartela(evento: schema.Evento, id: string, usuario: Operador) {
  if (!UUID.test(id)) return false;
  const [c] = await db
    .select()
    .from(cartelas)
    .where(and(eq(cartelas.eventoId, evento.id), eq(cartelas.id, id)));
  if (!c) return false;
  const sairam = new Set((await bolasDaRodada(evento.id, evento.rodada)).map((b) => b.numero));
  const r = await comRegistro(
    evento,
    db
      .delete(cartelas)
      .where(and(eq(cartelas.eventoId, evento.id), eq(cartelas.id, id)))
      .returning({ id: cartelas.id })
      .getSQL(),
    {
      tipo: 'cartela-removida',
      usuario,
      cartela: c,
      dados: { numeros: c.numeros, marcados: marcacoesDa(c, evento.rodada, sairam), automarcacao: c.automarcacao },
    },
  );
  esquecerEvento(evento.slug);
  // Se era dela algum prêmio, ele passa adiante.
  if (r.length) await anotarPremios(evento);
  return r.length > 0;
}

/** Estado completo para o sorteador e a central: configurações, bolas, placar, atrasados e raio-x. */
export async function estadoDoEvento(evento: schema.Evento) {
  const agora = Date.now();
  const impressa = evento.modo === 'impressa';
  const [bolas, todas, disputa, noPapel] = await Promise.all([
    bolasDaRodada(evento.id, evento.rodada),
    db.select().from(cartelas).where(eq(cartelas.eventoId, evento.id)).orderBy(asc(cartelas.criadaEm), asc(cartelas.codigo)),
    disputaDaRodada(evento),
    impressa ? premiosNoPapel(evento) : [],
  ]);
  const regras = lerRegras(evento.padroes);
  const liberadas = bolas.filter((b) => b.liberadaEm.getTime() <= agora);
  const ordem = ordemDas(liberadas);
  const quando = new Map(liberadas.map((b) => [b.numero, b.liberadaEm.getTime()]));
  const { premios, disputa: valendo } = apurar(evento, todas, liberadas, disputa, agora);
  const deFora = foraDaDisputa(premios, valendo);
  const encenando = disputa.desempates.findLast((d) => d.reveladoEm.getTime() > agora);

  const jogadores = todas
    .map((c) => {
      const marcados = marcacoesDa(c, evento.rodada, ordem);
      const p = progressoDaCartela(naRodada(c, liberadas), ordem, premios, deFora);
      return {
        id: c.id,
        codigo: c.codigo,
        nome: c.nome,
        /** O celular está com a cartela aberta agora. */
        presente: estaPresente(c.id),
        /** A própria pessoa já mexeu nas marcações nesta rodada. */
        tocou: c.rodadaTocada === evento.rodada,
        numeros: c.numeros,
        marcados,
        semMarcar: semMarcar(c.numeros, marcados, quando, agora, FOLGA_MARCAR_MS),
        ...p,
      };
    })
    .sort(compararPlacar);

  const estatisticas = calcularEstatisticas(
    todas.map((c) => ({ id: c.id, numeros: c.numeros, marcados: marcacoesDa(c, evento.rodada, ordem) })),
    liberadas.map((b) => b.numero),
    premios,
    evento.totalBolas,
  );

  return {
    // Hora do servidor no fim do cálculo (o telão usa para acertar o relógio dele com o do servidor).
    agora: Date.now(),
    evento: {
      id: evento.id,
      slug: evento.slug,
      nome: evento.nome,
      rodada: evento.rodada,
      encerrado: evento.encerrado,
      modo: modoValido(evento.modo),
      etapa: etapaDoEvento({ ...evento, bolas: bolas.length, cartelas: todas.length }),
      inscricoesAbertas: evento.inscricoesAbertas,
      totalBolas: evento.totalBolas,
      centro: lerCentro(evento.centro),
      regras,
      narrar: evento.narrar,
      velocidadeGiro: velocidadeValida(evento.velocidadeGiro),
      tempoGiroMs: evento.tempoGiroMs,
      tempoHistoricoMs: evento.tempoHistoricoMs,
      autoAtivo: evento.autoAtivo,
      autoIntervaloS: evento.autoIntervaloS,
      teclaSortear: evento.teclaSortear,
      teclaAuto: evento.teclaAuto,
      revisaoAtiva: evento.revisaoAtiva,
      limiteRevisao: evento.limiteRevisao,
      pausa: evento.pausa,
    },
    bolas: bolas.map((b) => ({ numero: b.numero, ordem: b.ordem, liberadaEm: b.liberadaEm.getTime() })),
    jogadores,
    /** Cada prêmio que está valendo, a bola em que saiu e quem levou (os ids das cartelas). */
    premios,
    /** Um desempate que o telão está mostrando agora: outro telão aberto, ou este recarregado, entra no meio. */
    desempate: encenando ? encenacao(encenando) : null,
    /** Com cartelas impressas, os prêmios que a conferência já confirmou nesta rodada. O do desempate, só depois dele. */
    noPapel: noPapel.filter((p) => !(encenando && p.premio === encenando.premio && p.bola === encenando.bola)),
    // Para sugerir revisão, só quem está jogando (a pessoa já marcou algo nesta rodada) e ainda disputa algum prêmio. Quem
    // pegou a cartela e guardou o celular não deve pausar o sorteio de todo mundo.
    atrasados: jogadores
      .filter((j) => disputando(j) && j.tocou && j.semMarcar.length > 0)
      .map((j) => ({ id: j.id, nome: j.nome, quantos: j.semMarcar.length })),
    /** Quantas cartelas têm algum número que já saiu sem marcar. É o que o sorteador pode adiantar na revisão. */
    pendentes: jogadores.filter((j) => j.marcados.length < j.acertos).length,
    /** Números que dão um prêmio se saírem agora, e para quantas cartelas. */
    fecham: numerosQueFecham(
      todas.filter((c) => !deFora.has(c.id)),
      ordem,
      premios,
    ),
    estatisticas,
  };
}

export type EstadoEvento = Awaited<ReturnType<typeof estadoDoEvento>>;
