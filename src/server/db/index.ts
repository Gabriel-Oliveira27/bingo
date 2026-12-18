import 'server-only';
import { neon } from '@neondatabase/serverless';
import { drizzle as drizzleNeon, type NeonHttpDatabase } from 'drizzle-orm/neon-http';
import { drizzle as drizzlePg } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { ehNeon, opcoesPg } from './conexao.mjs';
import * as schema from './schema';

type Banco = NeonHttpDatabase<typeof schema>;

/**
 * PLAY_DB é o banco da internet (hoje o Supabase; ver conexao.mjs). DB_LOCAL liga o modo off-line: um PostgreSQL neste
 * computador (ver offline/). O código usa só o que os drivers têm em comum (consultas do Drizzle e `execute`, que
 * devolve `rows`), por isso o mesmo tipo serve para todos.
 */
function abrir(): Banco {
  const local = process.env.DB_LOCAL;
  if (local) {
    const conexoes = new Pool({ connectionString: local, max: 20 });
    // Uma conexão parada que cai não pode derrubar o servidor: a próxima consulta abre outra.
    conexoes.on('error', (e) => console.error('Conexão com o banco local caiu:', e.message));
    return drizzlePg(conexoes, { schema }) as unknown as Banco;
  }
  const url = process.env.PLAY_DB;
  if (!url) throw new Error('Defina PLAY_DB no .env');
  if (ehNeon(url)) return drizzleNeon(neon(url), { schema });
  // Poucas conexões por instância: quem divide o banco entre todas é o pooler do Supabase. Paradas, fecham logo.
  const conexoes = new Pool({ ...opcoesPg(url), max: 5, idleTimeoutMillis: 10_000, connectionTimeoutMillis: 10_000 });
  conexoes.on('error', (e) => console.error('Conexão com o banco caiu:', e.message));
  return drizzlePg(conexoes, { schema }) as unknown as Banco;
}

// Um só por processo: em desenvolvimento o Next recarrega os módulos e abriria conexões novas a cada mudança.
const guardado = globalThis as typeof globalThis & { __bingoDb?: Banco };
export const db = (guardado.__bingoDb ??= abrir());
export { schema };
