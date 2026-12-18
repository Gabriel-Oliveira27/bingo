import 'dotenv/config';
import { defineConfig } from 'drizzle-kit';
import { opcoesPg } from './src/server/db/conexao.mjs';

// O banco da internet (PLAY_DB), com o TLS conferido como no site. No Supabase, pela porta de sessão do pooler: mudar
// tabelas precisa de uma conexão inteira.
const url = process.env.PLAY_DB;
if (!url) throw new Error('Defina PLAY_DB no .env');
const { connectionString, ssl } = opcoesPg(url, { sessao: true });
const u = new URL(connectionString);

export default defineConfig({
  schema: './src/server/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    host: u.hostname,
    port: Number(u.port || 5432),
    user: decodeURIComponent(u.username),
    password: decodeURIComponent(u.password),
    database: decodeURIComponent(u.pathname.slice(1)) || 'postgres',
    ssl,
  },
  // Só as tabelas deste schema; as bingo_v1_* (primeira versão) ficam intocadas.
  tablesFilter: [
    'bingo_usuarios',
    'bingo_sessoes',
    'bingo_limites',
    'bingo_ajustes',
    'bingo_eventos',
    'bingo_cartelas',
    'bingo_sorteios',
    'bingo_desempates',
    'bingo_partidas',
    'bingo_registros',
    'bingo_salas',
    'bingo_convites',
    'bingo_auditoria',
    'bingo_placar',
  ],
});
