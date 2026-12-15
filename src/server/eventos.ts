import 'server-only';
import { randomBytes } from 'node:crypto';
import { and, asc, count, desc, eq, isNull, sql } from 'drizzle-orm';
import { semMarcar, sortearNumero, totalValido } from '@/domain/bingo';
import { calcularEstatisticas, numerosQueFecham } from '@/domain/estatisticas';
import { etapaDoEvento, modoValido, problemaNaTecla, QUEDA_MS, VELOCIDADES, velocidadeValida } from '@/domain/jogo';
import { apurarPremios, compararPlacar, gravarRegras, lerRegras, mesmosPremios, problemaNasRegras, progressoDaCartela, type Regras } from '@/domain/premios';
import { db, schema } from './db';
import { estaPresente } from './presenca';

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

export async function criarEvento(nome: string, usuarioId: number) {
  for (let tentativa = 0; ; tentativa++) {
    try {
      const [e] = await db.insert(eventos).values({ nome, slug: slugDe(nome), criadoPor: usuarioId }).returning();
      return e;
    } catch (e) {
      if (tentativa >= 3 || restricaoVioladaUnica(e) === null) throw e;
    }
  }
}

export async function buscarEvento(slug: string) {
  const [e] = await db.select().from(eventos).where(eq(eventos.slug, slug)).limit(1);
  return e ?? null;
}

export async function bolasDaRodada(eventoId: number, rodada: number) {
  return db
    .select({ numero: sorteios.numero, ordem: sorteios.ordem, liberadaEm: sorteios.liberadaEm })
    .from(sorteios)
    .where(and(eq(sorteios.eventoId, eventoId), eq(sorteios.rodada, rodada)))
    .orderBy(asc(sorteios.ordem));
}

type Bola = Awaited<ReturnType<typeof bolasDaRodada>>[number];
const ordemDas = (bolas: Pick<Bola, 'numero' | 'ordem'>[]) => new Map(bolas.map((b) => [b.numero, b.ordem]));

/** A cartela como as regras da rodada precisam dela: os números e quantas bolas já tinham saído quando foi entregue. */
export function naRodada(c: Pick<schema.Cartela, 'id' | 'numeros' | 'criadaEm'>, bolas: Bola[]) {
  return { id: c.id, numeros: c.numeros, desde: bolas.filter((b) => b.liberadaEm <= c.criadaEm).length };
}

/** Para os celulares: em que bola cada prêmio saiu e para quem. Conta também a bola que ainda está a caminho. */
async function apurarRodada(evento: schema.Evento, bolas: Bola[]) {
  // Com cartelas de papel não há o que apurar. Sem bola também não.
  const lista =
    evento.modo === 'impressa' || !bolas.length
      ? []
      : await db
          .select({ id: cartelas.id, nome: cartelas.nome, numeros: cartelas.numeros, criadaEm: cartelas.criadaEm })
          .from(cartelas)
          .where(eq(cartelas.eventoId, evento.id));
  const premios = apurarPremios(
    lista.map((c) => naRodada(c, bolas)),
    ordemDas(bolas),
    lerRegras(evento.padroes).premios,
  );
  return { premios, nomes: new Map(lista.map((c) => [c.id, c.nome])) };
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

/** Os números marcados na rodada. Com a marcação automática, são todos os da cartela que já saíram. */
export function marcacoesDa(c: schema.Cartela, rodada: number, sairam: { has(numero: number): boolean }) {
  if (c.automarcacao) return c.numeros.filter((n) => sairam.has(n));
  return c.rodadaMarcada === rodada ? c.marcados : [];
}

/** Configurações que o sorteador pode mudar, com os limites pedidos. */
export type MudancaConfig = Partial<{
  nome: string;
  modo: string;
  totalBolas: number;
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
export async function mudarConfig(evento: schema.Evento, m: MudancaConfig): Promise<string | null> {
  const set: Partial<schema.Evento> = {};
  if (m.nome !== undefined) {
    const nome = typeof m.nome === 'string' ? m.nome.trim().replace(/\s+/g, ' ') : '';
    if (nome.length < 2 || nome.length > 60) return 'O nome do evento precisa ter de 2 a 60 letras.';
    set.nome = nome;
  }
  // Bolas e modo só mudam sem cartelas entregues e sem bola na rodada: as letras e as cartelas dependem deles.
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
  if (m.regras !== undefined) {
    const problema = problemaNasRegras(m.regras);
    if (problema) return problema;
    // Trocar o que vale no meio da rodada reescreveria o passado (alguém "ganharia" numa bola antiga). O nome do que se
    // ganha pode mudar a qualquer hora.
    if (!mesmosPremios(m.regras.premios, lerRegras(evento.padroes).premios)) {
      const [{ n }] = await db
        .select({ n: count() })
        .from(sorteios)
        .where(and(eq(sorteios.eventoId, evento.id), eq(sorteios.rodada, evento.rodada)));
      if (n > 0) return 'O que dá prêmio só muda antes da primeira bola da rodada.';
    }
    set.padroes = gravarRegras(m.regras);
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
  if (!Object.keys(set).length) return null;
  // Conferido no próprio UPDATE: uma cartela gerada no meio do caminho não fica com as letras erradas.
  const vazio = sql`not exists (select 1 from bingo_cartelas where evento_id = ${evento.id})
    and not exists (select 1 from bingo_sorteios where evento_id = ${evento.id} and rodada = ${evento.rodada})`;
  const r = await db
    .update(eventos)
    .set(set)
    .where(precisaVazio ? and(eq(eventos.id, evento.id), vazio) : eq(eventos.id, evento.id))
    .returning({ id: eventos.id });
  esquecerEvento(evento.slug);
  if (!r.length) return 'A quantidade de bolas e o tipo de cartela só mudam antes da primeira cartela e da primeira bola.';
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
export async function sortearBola(evento: schema.Evento, automatico = false): Promise<ResultadoSorteio> {
  if (evento.encerrado) return { ok: false, erro: 'Este evento foi encerrado.', status: 409 };
  if (evento.pausa === 'revisao') return { ok: false, erro: 'Termine a revisão antes de sortear.', status: 409 };

  for (let tentativa = 0; tentativa < 5; tentativa++) {
    const bolas = await bolasDaRodada(evento.id, evento.rodada);
    const anterior = bolas.at(-1);
    if (anterior && anterior.liberadaEm.getTime() > Date.now())
      return { ok: false, erro: 'A bola anterior ainda está indo para o histórico.', status: 409 };
    const numero = sortearNumero(
      bolas.map((b) => b.numero),
      evento.totalBolas,
    );
    if (numero === null) return { ok: false, erro: 'Todas as bolas já saíram.', status: 409 };
    const agora = new Date();
    try {
      // Só insere se o evento ainda está como foi lido: mesma rodada, sem revisão, não encerrado e sem bola a caminho.
      // Assim uma revisão ou nova rodada que entrou entre a leitura e o sorteio não deixa sair bola fora de hora. O pedido
      // do automático só vale com ele ligado: um telão que não ficou sabendo que desligaram não sorteia sozinho.
      const r = await db.execute<{ numero: number; ordem: number; liberada_em: string; giro: number; historico: number }>(sql`
        insert into bingo_sorteios (evento_id, rodada, numero, ordem, liberada_em)
        select e.id, e.rodada, ${numero}, ${bolas.length + 1},
               ${agora}::timestamptz + make_interval(secs => (e.tempo_giro_ms + ${QUEDA_MS}::int + e.tempo_historico_ms) / 1000.0)
        from bingo_eventos e
        where e.id = ${evento.id} and e.rodada = ${evento.rodada} and not e.encerrado and e.pausa is null
          and (e.auto_ativo or not ${automatico}::boolean)
          and not exists (
            select 1 from bingo_sorteios s where s.evento_id = e.id and s.rodada = e.rodada and s.liberada_em > ${agora}::timestamptz
          )
        returning numero, ordem, liberada_em,
          (select tempo_giro_ms from bingo_eventos where id = ${evento.id}) as giro,
          (select tempo_historico_ms from bingo_eventos where id = ${evento.id}) as historico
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

/** Executa a ação. Retorna a mensagem de erro, ou null. */
export async function executarAcao(evento: schema.Evento, acao: Acao): Promise<string | null> {
  if (acao === 'abrir-inscricoes') {
    if (evento.encerrado) return 'Este evento foi encerrado. Reabra antes de distribuir cartelas.';
    if (evento.modo === 'impressa') return 'Este evento usa cartelas impressas. Não há cartelas para liberar no celular.';
  }
  const set: Partial<schema.Evento> = {
    'abrir-presente': { acessadoEm: evento.acessadoEm ?? new Date() },
    'nova-rodada': { rodada: evento.rodada + 1, pausa: null, autoAtivo: false, revisoes: 0 },
    encerrar: { encerrado: true, inscricoesAbertas: false, pausa: null, autoAtivo: false },
    reabrir: { encerrado: false },
    revisao: { pausa: 'revisao', revisoes: evento.revisoes + (evento.pausa ? 0 : 1) },
    retomar: { pausa: null },
    'abrir-inscricoes': { inscricoesAbertas: true },
    'fechar-inscricoes': { inscricoesAbertas: false },
  }[acao];
  await db.update(eventos).set(set).where(eq(eventos.id, evento.id));
  esquecerEvento(evento.slug);
  return null;
}

/** Apaga o evento junto com as cartelas e o histórico de sorteios (o banco apaga em cascata). */
export async function excluirEvento(evento: schema.Evento) {
  await db.delete(eventos).where(eq(eventos.id, evento.id));
  esquecerEvento(evento.slug);
}

/**
 * Tira uma cartela do evento (pegou por engano, foi embora). Some do placar; o celular dessa pessoa volta para a tela
 * de pegar cartela e pode pegar outra.
 */
export async function removerCartela(evento: schema.Evento, id: string) {
  if (!UUID.test(id)) return false;
  const r = await db
    .delete(cartelas)
    .where(and(eq(cartelas.eventoId, evento.id), eq(cartelas.id, id)))
    .returning({ id: cartelas.id });
  return r.length > 0;
}

/** Estado completo para o sorteador e a central: configurações, bolas, placar, atrasados e raio-x. */
export async function estadoDoEvento(evento: schema.Evento) {
  const agora = Date.now();
  const [bolas, todas] = await Promise.all([
    bolasDaRodada(evento.id, evento.rodada),
    db.select().from(cartelas).where(eq(cartelas.eventoId, evento.id)).orderBy(asc(cartelas.criadaEm)),
  ]);
  const regras = lerRegras(evento.padroes);
  const liberadas = bolas.filter((b) => b.liberadaEm.getTime() <= agora);
  const ordem = ordemDas(liberadas);
  const quando = new Map(liberadas.map((b) => [b.numero, b.liberadaEm.getTime()]));
  const jogando = new Map(todas.map((c) => [c.id, naRodada(c, liberadas)]));
  const premios = apurarPremios([...jogando.values()], ordem, regras.premios);

  const jogadores = todas
    .map((c) => {
      const marcados = marcacoesDa(c, evento.rodada, ordem);
      const p = progressoDaCartela(jogando.get(c.id)!, ordem, premios);
      return {
        id: c.id,
        codigo: c.codigo,
        nome: c.nome,
        /** O celular está com a cartela aberta agora. */
        presente: estaPresente(c.id),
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
      slug: evento.slug,
      nome: evento.nome,
      rodada: evento.rodada,
      encerrado: evento.encerrado,
      modo: modoValido(evento.modo),
      etapa: etapaDoEvento({ ...evento, bolas: bolas.length, cartelas: todas.length }),
      inscricoesAbertas: evento.inscricoesAbertas,
      totalBolas: evento.totalBolas,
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
    // Para sugerir revisão, só quem está jogando (já marcou algo nesta rodada) e ainda disputa algum prêmio. Quem pegou a cartela
    // e guardou o celular não deve pausar o sorteio de todo mundo.
    atrasados: jogadores
      .filter((j) => !j.acabou && j.marcados.length > 0 && j.semMarcar.length > 0)
      .map((j) => ({ id: j.id, nome: j.nome, quantos: j.semMarcar.length })),
    /** Números que dão um prêmio se saírem agora, e para quantas cartelas. */
    fecham: numerosQueFecham(todas, ordem, premios),
    estatisticas,
  };
}

export type EstadoEvento = Awaited<ReturnType<typeof estadoDoEvento>>;
