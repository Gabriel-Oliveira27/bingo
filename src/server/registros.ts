import 'server-only';
import { and, asc, count, desc, eq, inArray, sql, type SQL } from 'drizzle-orm';
import { jogoValido } from '@/domain/desempate';
import { PREMIOS } from '@/domain/premios';
import { type Grupo, type Registro, type Tipo, tiposDoGrupo } from '@/domain/registros';
import { db, schema } from './db';

const { registros } = schema;

/** Quem da operação fez a ação. */
export type Operador = { id: number; nome: string };

export type Novo = {
  tipo: Tipo;
  /** Sem ela, a rodada atual do evento. */
  rodada?: number;
  usuario?: Operador;
  cartela?: Pick<schema.Cartela, 'id' | 'codigo' | 'nome'>;
  /** Com cartelas impressas, só o nome. */
  nome?: string;
  dados?: Record<string, unknown>;
  /** Para anotar uma vez só: repetir a mesma chave no evento não faz nada. */
  chave?: string;
};

type EventoDoRegistro = Pick<schema.Evento, 'id' | 'rodada'>;

/** O INSERT do diário, para rodar sozinho ou dentro de outro comando. `se`: um `where` que decide se anota. */
export function inserirRegistros(evento: EventoDoRegistro, novos: Novo[], se: SQL = sql``) {
  const linhas = novos.map((n) => ({
    rodada: n.rodada ?? evento.rodada,
    tipo: n.tipo,
    usuario_id: n.usuario?.id,
    usuario: n.usuario?.nome,
    cartela_id: n.cartela?.id,
    cartela: n.cartela?.codigo,
    nome: n.cartela?.nome ?? n.nome,
    dados: n.dados ?? {},
    chave: n.chave,
  }));
  return sql`
    insert into bingo_registros (evento_id, rodada, tipo, usuario_id, usuario, cartela_id, cartela, nome, dados, chave)
    select ${evento.id}::int, r.rodada, r.tipo, r.usuario_id, r.usuario, r.cartela_id, r.cartela, r.nome, r.dados, r.chave
    from jsonb_to_recordset(${JSON.stringify(linhas)}::jsonb)
      as r(rodada int, tipo text, usuario_id int, usuario text, cartela_id uuid, cartela int, nome text, dados jsonb, chave text)
    ${se}
    on conflict (evento_id, chave) do nothing`;
}

/** Anota no diário. */
export async function registrar(evento: EventoDoRegistro, ...novos: Novo[]) {
  if (novos.length) await db.execute(inserirRegistros(evento, novos));
}

/**
 * Roda `comando` (um INSERT, UPDATE ou DELETE com `returning`) e, se ele mexeu em alguma linha, anota no diário no mesmo
 * comando: ou ficam os dois, ou nenhum. O driver do Neon não tem transação, então é assim que nada se perde no meio.
 */
export async function comRegistro<T extends Record<string, unknown>>(evento: EventoDoRegistro, comando: SQL, ...novos: Novo[]) {
  const r = await db.execute<T>(sql`
    with feito as (${comando}),
    anotado as (${inserirRegistros(evento, novos, sql`where exists (select 1 from feito)`)})
    select * from feito`);
  return r.rows;
}

/* ─────────────── Ler ─────────────── */

export type Filtro = { rodada?: number; grupo?: Grupo | null; cartela?: number | null };

const onde = (eventoId: number, { rodada, grupo, cartela }: Filtro) =>
  and(
    eq(registros.eventoId, eventoId),
    rodada === undefined ? undefined : eq(registros.rodada, rodada),
    grupo ? inArray(registros.tipo, tiposDoGrupo(grupo)) : undefined,
    cartela ? eq(registros.cartela, cartela) : undefined,
  );

const COLUNAS = {
  id: registros.id,
  rodada: registros.rodada,
  tipo: registros.tipo,
  em: registros.em,
  usuario: registros.usuario,
  cartela: registros.cartela,
  nome: registros.nome,
  dados: registros.dados,
};

/** Uma página do diário, do mais novo para o mais antigo, e quantos registros há ao todo. */
export async function lerRegistros(eventoId: number, filtro: Filtro, pagina: number, porPagina: number) {
  const [linhas, [{ n }]] = await Promise.all([
    db
      .select(COLUNAS)
      .from(registros)
      .where(onde(eventoId, filtro))
      .orderBy(desc(registros.id))
      .limit(porPagina)
      .offset((pagina - 1) * porPagina),
    db.select({ n: count() }).from(registros).where(onde(eventoId, filtro)),
  ]);
  return { linhas: linhas satisfies Registro[], total: n };
}

/** O diário inteiro do evento, na ordem em que aconteceu. */
export const todosOsRegistros = (eventoId: number): Promise<Registro[]> =>
  db.select(COLUNAS).from(registros).where(eq(registros.eventoId, eventoId)).orderBy(asc(registros.id));

/** Com cartelas impressas, os prêmios que a conferência confirmou: é quem confere que diz, então o diário é a fonte. */
export async function premiosNoPapel(evento: EventoDoRegistro) {
  const linhas = await db
    .select({ nome: registros.nome, dados: registros.dados })
    .from(registros)
    .where(and(eq(registros.eventoId, evento.id), eq(registros.rodada, evento.rodada), eq(registros.tipo, 'premio')))
    .orderBy(asc(registros.id));
  return linhas.flatMap(({ nome, dados }) => {
    const premio = PREMIOS.find((p) => p === dados.premio);
    if (!premio) return [];
    const empatados = Array.isArray(dados.empatados) ? dados.empatados.map(String) : [];
    return [{ nome: nome ?? '', premio, bola: Number(dados.bola), empatados, jogo: jogoValido(dados.jogo) }];
  });
}
