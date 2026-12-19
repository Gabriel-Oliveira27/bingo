import 'server-only';
import { sql } from 'drizzle-orm';
import type { Metadata } from 'next';
import { lerSite, nomeDe, type ItemVitrine, type Site } from '@/domain/site';
import { db, schema } from './db';

/** Toda página lê os ajustes; guardar por alguns segundos evita uma ida ao banco em cada uma. */
const VALE_MS = 5_000;
const guardado = globalThis as typeof globalThis & { __siteLido?: { site: Site; ate: number } };

export async function ajustesDoSite(): Promise<Site> {
  const lido = guardado.__siteLido;
  if (lido && lido.ate > Date.now()) return lido.site;
  try {
    const linhas = await db.select({ chave: schema.ajustes.chave, valor: schema.ajustes.valor }).from(schema.ajustes);
    const site = lerSite(Object.fromEntries(linhas.map((l) => [l.chave, l.valor])));
    guardado.__siteLido = { site, ate: Date.now() + VALE_MS };
    return site;
  } catch (e) {
    // O clima do site não pode derrubar uma página: fica o último conhecido, ou o padrão.
    console.error('Não deu para ler os ajustes do site:', e instanceof Error ? e.message : e);
    return lido?.site ?? lerSite({});
  }
}

export async function mudarSite(mudanca: Partial<Site>) {
  const linhas = Object.entries(mudanca).map(([chave, valor]) => ({ chave, valor }));
  if (linhas.length)
    await db
      .insert(schema.ajustes)
      .values(linhas)
      .onConflictDoUpdate({ target: schema.ajustes.chave, set: { valor: sql`excluded.valor`, mudadoEm: sql`now()` } });
  guardado.__siteLido = undefined;
}

/** O título da aba de um jogo: o nome que ele tem agora (Administrar › Jogos). */
export async function tituloDoJogo(item: ItemVitrine): Promise<Metadata> {
  return { title: nomeDe(await ajustesDoSite(), item) };
}
