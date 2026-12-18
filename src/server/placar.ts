import 'server-only';
import { desc, eq, sql } from 'drizzle-orm';
import { ehJogo } from '@/domain/catalogo';
import type { Jogador, PartidaEnviada, PartidaJogada, Resumo } from '@/domain/placar';
import { db } from './db';
import { placar } from './db/schema';

/**
 * O placar de todos: cada partida de quem tem usuário é uma linha em bingo_placar, e o ranking sai da soma que o banco faz
 * por pessoa, jogo e modo (a mesma conta de `resumir` em src/domain/placar.ts), sem trazer partida por partida.
 */

/** Grava as partidas de um usuário. As que já estavam lá (mesma chave) ficam como estavam. Devolve quantas entraram. */
export async function gravarPartidas(usuarioId: number, partidas: PartidaEnviada[]) {
  const unicas = [...new Map(partidas.map((p) => [p.id, p])).values()];
  if (unicas.length === 0) return 0;
  const novas = await db
    .insert(placar)
    .values(
      unicas.map((p) => ({
        usuarioId,
        chave: p.id,
        jogo: p.jogo,
        modo: p.modo,
        nomeModo: p.nomeModo,
        venceu: p.venceu,
        pontos: p.pontos,
        segundos: p.segundos,
        em: new Date(p.em),
      })),
    )
    .onConflictDoNothing({ target: [placar.usuarioId, placar.chave] })
    .returning({ id: placar.id });
  return novas.length;
}

/** O Postgres devolve a hora como Date ou como texto, conforme o driver: sai sempre no mesmo formato. */
const iso = (x: unknown) => (x === null || x === undefined ? null : new Date(x as string | Date).toISOString());
const numero = (x: unknown) => (x === null || x === undefined ? null : Number(x));

type LinhaResumo = {
  usuario_id: number;
  nome: string;
  jogo: string;
  modo: string;
  partidas: number;
  vitorias: number;
  nome_modo: string;
  nome_modo_em: unknown;
  melhor_tempo: unknown;
  melhor_tempo_em: unknown;
  melhor_pontos: unknown;
  melhor_pontos_em: unknown;
  primeira_em: unknown;
  ultima_em: unknown;
  ultima_vitoria_em: unknown;
};

/** O resumo de cada pessoa em cada jogo e modo, com o nome de agora de cada uma. */
export async function resumosDoPlacar(): Promise<Resumo[]> {
  // Nos empates de hora, vale a que entrou antes (o id), como na ordem da lista em `resumir`.
  const r = await db.execute<LinhaResumo>(sql`
    select p.usuario_id, u.nome, p.jogo, p.modo,
      count(*)::int as partidas,
      (count(*) filter (where p.venceu))::int as vitorias,
      coalesce((array_agg(p.nome_modo order by p.em desc, p.id desc) filter (where p.nome_modo <> ''))[1], '') as nome_modo,
      max(p.em) filter (where p.nome_modo <> '') as nome_modo_em,
      min(p.segundos) filter (where p.venceu and p.segundos is not null) as melhor_tempo,
      (array_agg(p.em order by p.segundos, p.em, p.id) filter (where p.venceu and p.segundos is not null))[1] as melhor_tempo_em,
      max(p.pontos) as melhor_pontos,
      (array_agg(p.em order by p.pontos desc, p.em, p.id) filter (where p.pontos is not null))[1] as melhor_pontos_em,
      min(p.em) as primeira_em,
      max(p.em) as ultima_em,
      max(p.em) filter (where p.venceu) as ultima_vitoria_em
    from bingo_placar p
    join bingo_usuarios u on u.id = p.usuario_id
    group by p.usuario_id, u.nome, p.jogo, p.modo
  `);
  const resumos: Resumo[] = [];
  for (const l of r.rows) {
    // Um jogo que saiu do catálogo some do placar, mas as partidas dele continuam no banco.
    if (!ehJogo(l.jogo)) continue;
    resumos.push({
      jogo: l.jogo,
      modo: l.modo,
      nomeModo: l.nome_modo,
      nomeModoEm: iso(l.nome_modo_em),
      jogador: { id: Number(l.usuario_id), nome: l.nome },
      partidas: Number(l.partidas),
      vitorias: Number(l.vitorias),
      melhorTempo: numero(l.melhor_tempo),
      melhorTempoEm: iso(l.melhor_tempo_em),
      melhorPontos: numero(l.melhor_pontos),
      melhorPontosEm: iso(l.melhor_pontos_em),
      primeiraEm: iso(l.primeira_em) ?? '',
      ultimaEm: iso(l.ultima_em) ?? '',
      ultimaVitoriaEm: iso(l.ultima_vitoria_em),
    });
  }
  return resumos;
}

/** As últimas partidas de alguém, da mais nova para a mais velha. */
export async function ultimasPartidas(jogador: Jogador & { id: number }, quantas: number): Promise<PartidaJogada[]> {
  const linhas = await db
    .select()
    .from(placar)
    .where(eq(placar.usuarioId, jogador.id))
    .orderBy(desc(placar.em), desc(placar.id))
    .limit(quantas);
  return linhas.flatMap((l) =>
    ehJogo(l.jogo)
      ? [
          {
            id: l.chave,
            jogo: l.jogo,
            modo: l.modo,
            nomeModo: l.nomeModo,
            venceu: l.venceu,
            pontos: l.pontos,
            segundos: l.segundos,
            em: l.em.toISOString(),
            jogador,
          },
        ]
      : [],
  );
}
