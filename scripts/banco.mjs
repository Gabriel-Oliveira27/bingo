// Abre o banco para os scripts de manutenção: o Neon do .env, ou o PostgreSQL deste computador com --local (o mesmo do
// modo off-line; ele precisa estar ligado, isto é, com o offline/iniciar.sh aberto).
import 'dotenv/config';
import fs from 'node:fs';

const CONEXAO = new URL('../offline/dados/conexao', import.meta.url);

/** Endereço do banco local, guardado pelo offline/preparar.sh. */
export function conexaoLocal() {
  if (process.env.DB_LOCAL) return process.env.DB_LOCAL;
  const texto = fs.existsSync(CONEXAO) ? fs.readFileSync(CONEXAO, 'utf8') : '';
  const url = /^DB_LOCAL=(.+)$/m.exec(texto)?.[1].trim();
  if (!url) throw new Error('O modo off-line ainda não foi preparado neste computador. Rode: bash offline/preparar.sh');
  return url;
}

/** Devolve `sql` (usado como sql`select ... ${valor}`, retorna as linhas) e `fechar`. */
export async function abrirBanco() {
  if (process.argv.includes('--local') || process.env.DB_LOCAL) {
    const { default: pg } = await import('pg');
    const banco = new pg.Pool({ connectionString: conexaoLocal(), max: 2 });
    const sql = async (partes, ...valores) =>
      (await banco.query(partes.reduce((s, p, i) => `${s}$${i}${p}`), valores)).rows;
    return { sql, fechar: () => banco.end(), onde: 'no banco deste computador' };
  }
  const { neon } = await import('@neondatabase/serverless');
  const url = process.env.DB_POOLER || process.env.DB;
  if (!url) throw new Error('Defina DB_POOLER ou DB no .env');
  return { sql: neon(url), fechar: async () => {}, onde: 'no banco da internet' };
}
