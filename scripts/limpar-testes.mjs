// Apaga TODOS os eventos, cartelas e sorteios, e o arquivo dos jogos (mantém os usuários). Use antes da festa para
// começar do zero.
// Como apaga os eventos de verdade também, exige confirmação: npm run bingo:zerar -- --apagar-tudo
// Com --local, apaga no banco deste computador (modo off-line ligado) em vez do da internet.
import { abrirBanco } from './banco.mjs';

if (!process.argv.includes('--apagar-tudo')) {
  console.log('Isto apaga todos os eventos, inclusive os que estão em uso, e o arquivo dos jogos. Para confirmar: npm run bingo:zerar -- --apagar-tudo');
  process.exit(1);
}
const { sql, fechar, onde } = await abrirBanco();
await sql`truncate bingo_sorteios, bingo_cartelas, bingo_eventos restart identity cascade`;
await sql`delete from bingo_limites`;
await fechar();
console.log(`Eventos, cartelas, sorteios e arquivo apagados ${onde}.`);
