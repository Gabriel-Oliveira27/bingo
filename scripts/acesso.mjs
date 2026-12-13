// Cria ou reinicia um usuário operador com senha provisória (troca obrigatória no primeiro acesso).
//   npm run acesso -- sorteador            cria/reinicia "sorteador" e guarda a senha em .env.local
//   npm run acesso -- fulano --remover     remove o usuário
//   npm run acesso -- fulano --local       faz no banco deste computador (modo off-line ligado)
// A senha provisória nunca aparece no terminal: fica em .env.local como SENHA_PROVISORIA_<USUARIO>.
import { randomBytes, scrypt } from 'node:crypto';
import fs from 'node:fs';
import { promisify } from 'node:util';
import { abrirBanco } from './banco.mjs';

const argumentos = process.argv.slice(2);
const usuario = argumentos.find((a) => !a.startsWith('--')) ?? 'sorteador';
if (!/^[a-z0-9._-]{3,32}$/.test(usuario)) throw new Error('Usuário: 3 a 32 letras minúsculas, números, ponto, _ ou -');

const { sql, fechar, onde } = await abrirBanco();
const variavel = `SENHA_PROVISORIA_${usuario.toUpperCase().replace(/[^A-Z0-9]/g, '_')}`;

function gravarEnvLocal(valor) {
  const arquivo = '.env.local';
  const linhas = fs.existsSync(arquivo) ? fs.readFileSync(arquivo, 'utf8').split(/\r?\n/) : [];
  const sem = linhas.filter((l) => l && !l.startsWith(`${variavel}=`));
  if (valor !== null) sem.push(`${variavel}=${valor}`);
  fs.writeFileSync(arquivo, sem.join('\n') + '\n');
}

if (argumentos.includes('--remover')) {
  await sql`delete from bingo_usuarios where usuario = ${usuario}`;
  gravarEnvLocal(null);
  console.log(`Usuário "${usuario}" removido ${onde}.`);
  await fechar();
  process.exit(0);
}

// Senha provisória legível: 3 blocos de 4 (sem caracteres que confundem, como 0/O e 1/l).
const alfabeto = 'abcdefghjkmnpqrstuvwxyz23456789';
const bytes = randomBytes(12);
const blocos = [0, 1, 2].map((b) => Array.from(bytes.subarray(b * 4, b * 4 + 4), (x) => alfabeto[x % alfabeto.length]).join(''));
const senha = blocos.join('-') + '7';

const sal = randomBytes(16);
const hash = await promisify(scrypt)(senha.normalize('NFKC'), sal, 64);
const senhaHash = `scrypt$${sal.toString('base64url')}$${hash.toString('base64url')}`;
const nome = usuario === 'sorteador' ? 'Sorteador' : usuario;

await sql`
  insert into bingo_usuarios (usuario, nome, senha_hash, trocar_senha)
  values (${usuario}, ${nome}, ${senhaHash}, true)
  on conflict (usuario) do update set senha_hash = excluded.senha_hash, trocar_senha = true
`;
await sql`delete from bingo_sessoes where usuario_id = (select id from bingo_usuarios where usuario = ${usuario})`;
gravarEnvLocal(senha);
await fechar();
console.log(`Usuário "${usuario}" pronto ${onde}. Senha provisória em .env.local (${variavel}); o primeiro acesso pede para trocar.`);
