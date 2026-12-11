// Apaga TODOS os eventos, cartelas e sorteios (mantém os usuários). Use antes da festa para começar do zero.
// Como apaga os eventos de verdade também, exige confirmação: npm run bingo:zerar -- --apagar-tudo
import 'dotenv/config';
import { neon } from '@neondatabase/serverless';

if (!process.argv.includes('--apagar-tudo')) {
  console.log('Isto apaga todos os eventos, inclusive os que estão em uso. Para confirmar: npm run bingo:zerar -- --apagar-tudo');
  process.exit(1);
}
const sql = neon(process.env.DB_POOLER || process.env.DB);
await sql`truncate bingo_sorteios, bingo_cartelas, bingo_eventos restart identity cascade`;
await sql`delete from bingo_limites`;
console.log('Eventos, cartelas e sorteios apagados.');
