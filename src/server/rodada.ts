import 'server-only';
import { createHash, randomInt } from 'node:crypto';
import { and, asc, eq, lt, sql } from 'drizzle-orm';
import { type Jogo, type Participante, MAX_NO_PAPEL, jogoValido, reveladoDepoisDe } from '@/domain/desempate';
import { limparNome } from '@/domain/nome';
import { apurarPremios, cedoDemais, type Disputa, esperaDesempate, lerRegras, type Premio, PREMIOS, type ResultadoPremio } from '@/domain/premios';
import { db, schema } from './db';
import { comRegistro, type Novo, type Operador, registrar } from './registros';

/**
 * A rodada em andamento: as bolas, quem levou cada prêmio, os empates e as marcações. O telão, a central, os celulares e
 * o arquivo passam todos por aqui, para chegarem sempre ao mesmo resultado.
 */

const { cartelas, desempates, partidas, sorteios } = schema;

export async function bolasDaRodada(eventoId: number, rodada: number) {
  return db
    .select({
      numero: sorteios.numero,
      ordem: sorteios.ordem,
      criadoEm: sorteios.criadoEm,
      liberadaEm: sorteios.liberadaEm,
      automatico: sorteios.automatico,
    })
    .from(sorteios)
    .where(and(eq(sorteios.eventoId, eventoId), eq(sorteios.rodada, rodada)))
    .orderBy(asc(sorteios.ordem));
}
export type Bola = Awaited<ReturnType<typeof bolasDaRodada>>[number];

export const ordemDas = (bolas: Pick<Bola, 'numero' | 'ordem'>[]) => new Map(bolas.map((b) => [b.numero, b.ordem]));

/** A cartela como as regras da rodada precisam dela: os números e quantas bolas já tinham saído quando foi entregue. */
export function naRodada(c: Pick<schema.Cartela, 'id' | 'numeros' | 'criadaEm'>, bolas: Pick<Bola, 'liberadaEm'>[]) {
  return { id: c.id, numeros: c.numeros, desde: bolas.filter((b) => b.liberadaEm <= c.criadaEm).length };
}

/** Os números marcados na rodada. Com a marcação automática, são todos os da cartela que já saíram. */
export function marcacoesDa(
  c: Pick<schema.Cartela, 'automarcacao' | 'numeros' | 'rodadaMarcada' | 'marcados'>,
  rodada: number,
  sairam: { has(numero: number): boolean },
) {
  if (c.automarcacao) return c.numeros.filter((n) => sairam.has(n));
  return c.rodadaMarcada === rodada ? c.marcados : [];
}

/** O que cada cartela precisa para apurar a rodada. */
export const cartelasParaApurar = (eventoId: number) =>
  db
    .select({ id: cartelas.id, codigo: cartelas.codigo, nome: cartelas.nome, numeros: cartelas.numeros, criadaEm: cartelas.criadaEm })
    .from(cartelas)
    .where(eq(cartelas.eventoId, eventoId))
    // A mesma ordem do estado do evento: a de quem empatou na escolha do desempate é a das cores na brincadeira. Sem ela,
    // o banco devolve na ordem em que guardou, que muda quando alguém marca, e as cores trocavam de dono.
    .orderBy(asc(cartelas.criadaEm), asc(cartelas.codigo));
export type CartelaParaApurar = Pick<schema.Cartela, 'id' | 'codigo' | 'nome' | 'numeros' | 'criadaEm'>;

/** As regras de quem pode ganhar de novo, quem já ganhou nas rodadas anteriores e os empates decididos nesta. */
export async function disputaDaRodada(evento: schema.Evento) {
  const { repetir, alcance } = lerRegras(evento.padroes);
  const contaAsAnteriores = repetir !== 'pode' && alcance === 'evento' && evento.rodada > 1;
  const [anteriores, decididos] = await Promise.all([
    contaAsAnteriores
      ? db
          .select({ ganhadores: partidas.ganhadores })
          .from(partidas)
          .where(and(eq(partidas.eventoId, evento.id), lt(partidas.rodada, evento.rodada)))
      : [],
    db
      .select()
      .from(desempates)
      .where(and(eq(desempates.eventoId, evento.id), eq(desempates.rodada, evento.rodada)))
      .orderBy(asc(desempates.id)),
  ]);
  return { repetir, jaGanharam: new Set(anteriores.flatMap((p) => p.ganhadores)), desempates: decididos };
}
type Decidido = Pick<typeof desempates.$inferSelect, 'premio' | 'bola' | 'ganhador' | 'jogo' | 'reveladoEm'>;
export type DisputaDaRodada = Pick<Awaited<ReturnType<typeof disputaDaRodada>>, 'repetir' | 'jaGanharam'> & { desempates: Decidido[] };

/** O prêmio e, se o empate dele foi decidido no telão, em que brincadeira. */
export type PremioApurado = ResultadoPremio & { jogo: Jogo | null };

/**
 * Quem levou cada prêmio. Um empate que o telão ainda está mostrando continua em aberto até `agora` passar da hora em
 * que ele é revelado. Com `agora` infinito, conta tudo o que já foi decidido.
 */
export function apurar(
  evento: schema.Evento,
  lista: CartelaParaApurar[],
  bolas: Bola[],
  { repetir, jaGanharam, desempates: decididos }: DisputaDaRodada,
  agora: number,
): { premios: PremioApurado[]; disputa: Disputa } {
  const revelados = decididos.filter((d) => d.reveladoEm.getTime() <= agora);
  const disputa: Disputa = {
    repetir,
    jaGanharam,
    desempates: revelados,
    antigas: new Set(bolas.filter((b) => b.automatico === null).map((b) => b.ordem)),
  };
  const premios = apurarPremios(
    lista.map((c) => naRodada(c, bolas)),
    ordemDas(bolas),
    lerRegras(evento.padroes).premios,
    disputa,
  ).map((p) => ({
    ...p,
    jogo: p.empatados.length
      ? jogoValido(revelados.findLast((d) => d.premio === p.premio && d.bola === p.bola && d.ganhador === p.ganhador)?.jogo)
      : null,
  }));
  return { premios, disputa };
}

/* ─────────────── Diário dos prêmios ─────────────── */

/** Uma chave curta para o mesmo conjunto de cartelas, em qualquer ordem. */
const chaveDoGrupo = (ids: string[]) => createHash('sha256').update([...ids].sort().join()).digest('hex').slice(0, 32);

/** Os prêmios que saíram e os empates por decidir, para o diário. Cada um entra uma vez só, mesmo que se repita o pedido. */
export function registrosDosPremios(evento: schema.Evento, premios: ResultadoPremio[], lista: CartelaParaApurar[]): Novo[] {
  const { brindes } = lerRegras(evento.padroes);
  const porId = new Map(lista.map((c) => [c.id, c]));
  const nomesDe = (ids: string[]) => ids.flatMap((id) => porId.get(id)?.nome ?? []);
  return premios.flatMap((p): Novo[] => {
    const dados = { premio: p.premio, bola: p.bola, brinde: brindes[p.premio] };
    if (esperaDesempate(p))
      return [{ tipo: 'empate', dados: { ...dados, nomes: nomesDe(p.empatados) }, chave: `empate:${evento.rodada}:${p.premio}:${p.bola}:${chaveDoGrupo(p.empatados)}` }];
    const cartela = p.ganhador ? porId.get(p.ganhador) : undefined;
    if (!cartela) return [];
    return [{ tipo: 'premio', cartela, dados: { ...dados, empatados: nomesDe(p.empatados), deFora: nomesDe(p.deFora) }, chave: `premio:${evento.rodada}:${p.premio}:${cartela.id}` }];
  });
}

/** Confere a rodada e anota os prêmios que ainda não estiverem no diário (uma cartela removida pode passar o prêmio adiante). */
export async function anotarPremios(evento: schema.Evento) {
  if (evento.modo === 'impressa') return;
  const [bolas, lista, disputa] = await Promise.all([bolasDaRodada(evento.id, evento.rodada), cartelasParaApurar(evento.id), disputaDaRodada(evento)]);
  await registrar(evento, ...registrosDosPremios(evento, apurar(evento, lista, bolas, disputa, Infinity).premios, lista));
}

/* ─────────────── Desempate ─────────────── */

/** Um empate decidido, como o telão precisa dele para encenar. */
export function encenacao(d: typeof desempates.$inferSelect) {
  return {
    id: d.id,
    premio: d.premio,
    jogo: jogoValido(d.jogo) ?? 'roleta',
    semente: d.semente,
    participantes: d.participantes,
    ganhador: d.ganhador,
    comecouEm: d.criadoEm.getTime(),
  };
}
export type Encenacao = ReturnType<typeof encenacao>;

type Falha = { ok: false; erro: string; status: number };

/** Os nomes digitados na conferência das cartelas impressas, um participante para cada. */
function participantesDoPapel(nomes: unknown): Participante[] | null {
  if (!Array.isArray(nomes) || nomes.length < 2 || nomes.length > MAX_NO_PAPEL) return null;
  const limpos = nomes.map(limparNome);
  return limpos.every(Boolean) ? limpos.map((nome, i) => ({ id: String(i + 1), nome })) : null;
}

/**
 * Decide um empate: sorteia quem leva, com o gerador seguro do sistema, e guarda o resultado antes de responder. O telão
 * só encena. Pedir de novo o mesmo empate (clique duplo, outro telão) devolve o mesmo resultado.
 */
export async function desempatar(
  evento: schema.Evento,
  pedido: { premio?: unknown; jogo?: unknown; nomes?: unknown },
  usuario: Operador,
): Promise<{ ok: true; desempate: Encenacao } | Falha> {
  if (evento.encerrado) return { ok: false, erro: 'Este evento foi encerrado.', status: 409 };
  const jogo = jogoValido(pedido.jogo);
  if (!jogo) return { ok: false, erro: 'Escolha como vai ser o desempate.', status: 400 };
  const agora = Date.now();
  const regras = lerRegras(evento.padroes);

  let premio: Premio;
  let bola: number;
  let participantes: Participante[];
  const [todas, lista, disputa] = await Promise.all([
    bolasDaRodada(evento.id, evento.rodada),
    evento.modo === 'impressa' ? [] : cartelasParaApurar(evento.id),
    disputaDaRodada(evento),
  ]);
  const bolas = todas.filter((b) => b.liberadaEm.getTime() <= agora);

  if (evento.modo === 'impressa') {
    if (evento.pausa !== 'revisao') return { ok: false, erro: 'Abra a conferência antes de desempatar.', status: 409 };
    const escolhido = regras.premios.find((p) => p === pedido.premio);
    if (!escolhido) return { ok: false, erro: 'Escolha qual prêmio está em jogo.', status: 400 };
    const nomes = participantesDoPapel(pedido.nomes);
    if (!nomes) return { ok: false, erro: `Escreva o nome de quem empatou, de 2 a ${MAX_NO_PAPEL} pessoas.`, status: 400 };
    const cedo = cedoDemais(escolhido, bolas.length);
    if (cedo) return { ok: false, erro: cedo, status: 400 };
    [premio, bola, participantes] = [escolhido, bolas.length, nomes];
  } else {
    const { premios } = apurar(evento, lista, bolas, disputa, agora);
    const empate = premios.find((p) => esperaDesempate(p) && (pedido.premio === undefined || p.premio === pedido.premio));
    if (!empate) return { ok: false, erro: 'Esse empate já foi decidido.', status: 409 };
    const nomeDe = new Map(lista.map((c) => [c.id, c.nome]));
    [premio, bola] = [empate.premio, empate.bola!];
    participantes = empate.empatados.map((id) => ({ id, nome: nomeDe.get(id) ?? '' }));
  }

  const revela = new Date(agora + reveladoDepoisDe(jogo));
  const grupo = chaveDoGrupo(participantes.map((p) => (evento.modo === 'impressa' ? `${p.id}:${p.nome}` : p.id)));
  const ganhador = participantes[randomInt(participantes.length)];
  const brinde = regras.brindes[premio];
  const daCartela = lista.find((c) => c.id === ganhador.id);
  const quem = daCartela ? { cartela: daCartela } : { nome: ganhador.nome };
  const novos: Novo[] = [
    { tipo: 'desempate', usuario, ...quem, dados: { premio, bola, jogo, brinde, nomes: participantes.map((p) => p.nome) } },
    ...(daCartela
      ? // Com o empate decidido, dá para saber quem leva este prêmio e os que dependiam dele.
        registrosDosPremios(
          evento,
          apurar(evento, lista, bolas, { ...disputa, desempates: [...disputa.desempates, { premio, bola, ganhador: ganhador.id, jogo, reveladoEm: revela }] }, Infinity).premios,
          lista,
        )
      : [registroNoPapel(evento, premio, bola, ganhador.nome, { jogo, empatados: participantes.filter((p) => p !== ganhador).map((p) => p.nome) })]),
  ];

  await comRegistro(
    evento,
    db
      .insert(desempates)
      .values({ eventoId: evento.id, rodada: evento.rodada, premio, bola, grupo, participantes, ganhador: ganhador.id, jogo, semente: randomInt(2 ** 31 - 1), criadoEm: new Date(agora), reveladoEm: revela })
      .onConflictDoNothing()
      .returning({ id: desempates.id })
      .getSQL(),
    ...novos,
  );
  // O que vale é o que ficou no banco: se outro pedido chegou antes, é o resultado dele.
  const [d] = await db
    .select()
    .from(desempates)
    .where(
      and(
        eq(desempates.eventoId, evento.id),
        eq(desempates.rodada, evento.rodada),
        eq(desempates.premio, premio),
        eq(desempates.bola, bola),
        eq(desempates.grupo, grupo),
      ),
    );
  return { ok: true, desempate: encenacao(d) };
}

/* ─────────────── Cartelas impressas ─────────────── */

/** Com papel, a chave junta a bola e o nome: um clique duplo não dá o prêmio duas vezes. */
function registroNoPapel(evento: schema.Evento, premio: Premio, bola: number, nome: string, empate?: { jogo: Jogo; empatados: string[] }): Novo {
  return {
    tipo: 'premio',
    nome: nome || undefined,
    dados: { premio, bola, brinde: lerRegras(evento.padroes).brindes[premio], ...empate },
    chave: `papel:${evento.rodada}:${premio}:${bola}:${nome.toLocaleLowerCase('pt-BR')}`,
  };
}

/** A conferência confirmou uma cartela de papel. O nome é opcional. Retorna a mensagem de erro, ou null. */
export async function confirmarNoPapel(evento: schema.Evento, premioBruto: unknown, nome: unknown, usuario: Operador): Promise<string | null> {
  if (evento.modo !== 'impressa') return 'Neste evento o sistema já sabe quem ganhou.';
  if (evento.pausa !== 'revisao') return 'Abra a conferência antes de liberar o prêmio.';
  const premio = PREMIOS.find((p) => p === premioBruto);
  if (!premio || !lerRegras(evento.padroes).premios.includes(premio)) return 'Escolha qual prêmio saiu.';
  const agora = Date.now();
  const bolas = (await bolasDaRodada(evento.id, evento.rodada)).filter((b) => b.liberadaEm.getTime() <= agora);
  const cedo = cedoDemais(premio, bolas.length);
  if (cedo) return cedo;
  await registrar(evento, { ...registroNoPapel(evento, premio, bolas.length, limparNome(nome)), usuario });
  return null;
}

/* ─────────────── Marcar por quem falta ─────────────── */

/**
 * Na revisão, o sorteador marca os números que já saíram e que faltam marcar, em todas as cartelas ou numa só. Retorna
 * em quantas mexeu. Um único comando: um toque no celular ao mesmo tempo não se perde.
 */
export async function marcarPendentes(evento: schema.Evento, usuario: Operador, cartelaId?: string) {
  const agora = new Date();
  const r = await db.execute<{ n: number }>(sql`
    with liberadas as (
      select numero from bingo_sorteios
      where evento_id = ${evento.id} and rodada = ${evento.rodada} and liberada_em <= ${agora}::timestamptz
    ),
    alvo as (
      select c.id,
        (select coalesce(jsonb_agg(l.numero order by l.numero), '[]'::jsonb) from liberadas l where c.numeros @> to_jsonb(l.numero)) as todos,
        case when c.rodada_marcada = ${evento.rodada} then c.marcados else '[]'::jsonb end as tinha
      from bingo_cartelas c
      where c.evento_id = ${evento.id} and not c.automarcacao ${cartelaId ? sql`and c.id = ${cartelaId}::uuid` : sql``}
      for update of c
    ),
    feito as (
      update bingo_cartelas c
      set marcados = a.todos, rodada_marcada = ${evento.rodada}, marcacoes_versao = c.marcacoes_versao + 1
      from alvo a
      where c.id = a.id and not a.tinha @> a.todos
      returning c.id, c.codigo, c.nome,
        (select jsonb_agg(x) from jsonb_array_elements(a.todos) as t(x) where not a.tinha @> x) as novos
    ),
    anotado as (
      insert into bingo_registros (evento_id, rodada, tipo, usuario_id, usuario, cartela_id, cartela, nome, dados)
      select ${evento.id}, ${evento.rodada}, 'marcada-pelo-sorteador', ${usuario.id}::int, ${usuario.nome}::text, id, codigo, nome,
        jsonb_build_object('numeros', novos)
      from feito
    )
    select count(*)::int as n from feito`);
  return Number(r.rows[0].n);
}
