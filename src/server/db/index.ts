import 'server-only';
import { neon } from '@neondatabase/serverless';
import { drizzle as drizzleNeon, type NeonHttpDatabase } from 'drizzle-orm/neon-http';
import { drizzle as drizzlePg } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

type Banco = NeonHttpDatabase<typeof schema>;

/**
 * DB_LOCAL liga o modo off-line: um PostgreSQL neste computador (ver offline/). Sem ela, usa o Neon pela internet.
 * O código usa só o que os dois têm em comum (consultas do Drizzle e `execute`, que devolve `rows`), por isso o mesmo
 * tipo serve para ambos.
 */
function abrir(): Banco {
  const local = process.env.DB_LOCAL;
  if (local) {
    const conexoes = new Pool({ connectionString: local, max: 20 });
    // Uma conexão parada que cai não pode derrubar o servidor: a próxima consulta abre outra.
    conexoes.on('error', (e) => console.error('Conexão com o banco local caiu:', e.message));
    return drizzlePg(conexoes, { schema }) as unknown as Banco;
  }
  const url = process.env.DB_POOLER || process.env.DB;
  if (!url) throw new Error('Defina DB_POOLER ou DB no .env');
  return drizzleNeon(neon(url), { schema });
}

// Um só por processo: em desenvolvimento o Next recarrega os módulos e abriria conexões novas a cada mudança.
const guardado = globalThis as typeof globalThis & { __bingoDb?: Banco };
export const db = (guardado.__bingoDb ??= abrir());
export { schema };
