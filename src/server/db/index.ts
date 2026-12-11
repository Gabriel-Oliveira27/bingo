import 'server-only';
import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './schema';

const url = process.env.DB_POOLER || process.env.DB;
if (!url) throw new Error('Defina DB_POOLER ou DB no .env');

export const db = drizzle(neon(url), { schema });
export { schema };
