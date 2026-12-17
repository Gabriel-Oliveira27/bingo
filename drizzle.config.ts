import 'dotenv/config';
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  schema: './src/server/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: { url: (process.env.DB || process.env.DB_POOLER)! },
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
  ],
});
