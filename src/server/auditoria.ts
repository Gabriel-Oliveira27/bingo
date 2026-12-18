import 'server-only';
import { and, desc, eq, inArray, lt, sql } from 'drizzle-orm';
import { acoesDo, GUARDA_DIAS, type Acao, type Grupo } from '@/domain/auditoria';
import { db, schema } from './db';

const { auditoria, usuarios } = schema;

type Quem = { id: number; nome: string } | null;

/**
 * Anota uma ação na auditoria. Nunca derruba quem chamou: se o banco falhar aqui, a ação (que já aconteceu) continua valendo
 * e o erro vai para o log do servidor. Sem `quem`, a linha fica como "Alguém" (um convite aceito antes de existir usuário).
 */
export async function auditar(quem: Quem, acao: Acao, alvo?: string | null, detalhe?: string | null) {
  try {
    await db.insert(auditoria).values({ usuarioId: quem?.id ?? null, quem: quem?.nome ?? 'Alguém', acao, alvo: alvo ?? null, detalhe: detalhe ?? null });
    // De vez em quando, o que passou do prazo sai. No login, que é raro e não tem pressa.
    if (acao === 'entrou') await db.delete(auditoria).where(lt(auditoria.em, new Date(Date.now() - GUARDA_DIAS * 86400e3)));
  } catch (e) {
    console.error('Não deu para anotar na auditoria:', acao, e instanceof Error ? e.message : e);
  }
}

export type LinhaAuditoriaLista = {
  id: number;
  em: string;
  usuarioId: number | null;
  quem: string;
  avatar: string | null;
  acao: string;
  alvo: string | null;
  detalhe: string | null;
};

/** As linhas mais novas primeiro, de um grupo de ações e de uma pessoa, se pedido. */
export async function listarAuditoria({ grupo, usuarioId, limite = 300 }: { grupo?: Grupo; usuarioId?: number; limite?: number } = {}) {
  const filtros = [grupo ? inArray(auditoria.acao, acoesDo(grupo)) : undefined, usuarioId ? eq(auditoria.usuarioId, usuarioId) : undefined].filter(
    (f) => f !== undefined,
  );
  const linhas = await db
    .select({
      id: auditoria.id,
      em: auditoria.em,
      usuarioId: auditoria.usuarioId,
      quem: auditoria.quem,
      avatar: usuarios.avatar,
      acao: auditoria.acao,
      alvo: auditoria.alvo,
      detalhe: auditoria.detalhe,
    })
    .from(auditoria)
    .leftJoin(usuarios, eq(usuarios.id, auditoria.usuarioId))
    .where(filtros.length ? and(...filtros) : undefined)
    .orderBy(desc(auditoria.em), desc(auditoria.id))
    .limit(limite);
  return linhas.map((l): LinhaAuditoriaLista => ({ ...l, em: l.em.toISOString() }));
}

/** Quantas linhas há em cada grupo, para os filtros. */
export async function contarAuditoria() {
  const [{ total }] = await db.select({ total: sql<number>`count(*)::int` }).from(auditoria);
  return total;
}
