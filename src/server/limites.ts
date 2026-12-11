import 'server-only';
import { sql } from 'drizzle-orm';
import { db } from './db';

/** Milissegundos até a janela reiniciar, pelo relógio do banco. */
const RESTANTE = sql.raw(`greatest(0, round(extract(epoch from (reinicia_em - now())) * 1000))::int as restante_ms`);

/**
 * Conta uma tentativa na `chave` dentro de uma janela de `janelaMs`. Atômico no banco (um upsert), então vale mesmo
 * com várias instâncias do servidor. Retorna a contagem na janela atual e quando ela reinicia.
 */
export async function contarTentativa(chave: string, janelaMs: number) {
  const segundos = Math.max(1, Math.round(janelaMs / 1000));
  const r = await db.execute<{ contagem: number; reinicia_em: string; restante_ms: number }>(sql`
    insert into bingo_limites (chave, contagem, reinicia_em)
    values (${chave}, 1, now() + make_interval(secs => ${segundos}))
    on conflict (chave) do update set
      contagem = case when bingo_limites.reinicia_em <= now() then 1 else bingo_limites.contagem + 1 end,
      reinicia_em = case when bingo_limites.reinicia_em <= now() then now() + make_interval(secs => ${segundos})
                         else bingo_limites.reinicia_em end
    returning contagem, reinicia_em, ${RESTANTE}
  `);
  const linha = r.rows[0];
  return { contagem: Number(linha.contagem), reiniciaEm: new Date(linha.reinicia_em), restanteMs: Number(linha.restante_ms) };
}

/** Lê a contagem atual sem somar (0 se a janela já passou). */
export async function lerTentativas(chave: string) {
  const r = await db.execute<{ contagem: number; reinicia_em: string; restante_ms: number }>(sql`
    select contagem, reinicia_em, ${RESTANTE} from bingo_limites where chave = ${chave} and reinicia_em > now()
  `);
  const linha = r.rows[0];
  return linha
    ? { contagem: Number(linha.contagem), reiniciaEm: new Date(linha.reinicia_em), restanteMs: Number(linha.restante_ms) }
    : { contagem: 0, reiniciaEm: null, restanteMs: 0 };
}

/** Segura a chave por `ms` a partir de agora (o bloqueio dura um tempo fixo, contado do último erro). */
export async function bloquearPor(chave: string, ms: number) {
  const segundos = Math.max(1, Math.round(ms / 1000));
  const r = await db.execute<{ restante_ms: number }>(sql`
    update bingo_limites set reinicia_em = now() + make_interval(secs => ${segundos}) where chave = ${chave}
    returning ${RESTANTE}
  `);
  return Number(r.rows[0].restante_ms);
}

export async function zerarTentativas(chave: string) {
  await db.execute(sql`delete from bingo_limites where chave = ${chave}`);
}

/** Apaga contadores vencidos há mais de um dia (chamado ao abrir sessão, para a tabela não crescer sem fim). */
export async function limparLimitesVencidos() {
  await db.execute(sql`delete from bingo_limites where reinicia_em < now() - interval '1 day'`);
}
