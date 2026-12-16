// Cria ou reinicia um usuário com senha provisória (troca obrigatória no primeiro acesso). No dia a dia isso se faz pela
// tela "Administrar" do site; este comando serve para o primeiro administrador e para quando ninguém consegue entrar.
//   npm run acesso -- fulano               cria/reinicia "fulano" e guarda a senha em .env.local
//   npm run acesso -- fulano --papel admin muda só o papel (admin, organizador ou jogador), sem mexer na senha; se ele não
//                                          existe, é criado com esse papel
//   npm run acesso -- fulano --remover     remove o usuário
//   npm run acesso -- fulano --local       faz no banco deste computador (modo off-line ligado)
// A senha provisória nunca aparece no terminal: fica em .env.local como SENHA_PROVISORIA_<USUARIO>.
import { randomBytes, scrypt } from 'node:crypto';
import fs from 'node:fs';
import { promisify } from 'node:util';
import { abrirBanco } from './banco.mjs';

const argumentos = process.argv.slice(2);
const iPapel = argumentos.indexOf('--papel');
const papel = iPapel >= 0 ? argumentos[iPapel + 1] : null;
if (papel !== null && !['admin', 'organizador', 'jogador'].includes(papel)) throw new Error('Papel: admin, organizador ou jogador');
const usuario = argumentos.find((a, i) => !a.startsWith('--') && (iPapel < 0 || i !== iPapel + 1)) ?? 'sorteador';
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

if (papel) {
  const mudou = await sql`update bingo_usuarios set papel = ${papel}, ativo = true where usuario = ${usuario} returning id`;
  if (mudou.length) {
    console.log(`Usuário "${usuario}" agora é ${papel} ${onde}.`);
    await fechar();
    process.exit(0);
  }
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

// Sem administrador ninguém abre a tela "Administrar": o primeiro usuário criado num banco novo já nasce um.
await sql`
  insert into bingo_usuarios (usuario, nome, senha_hash, trocar_senha, papel)
  values (${usuario}, ${nome}, ${senhaHash}, true,
    coalesce(${papel}::text, case when exists (select 1 from bingo_usuarios where papel = 'admin') then 'organizador' else 'admin' end))
  on conflict (usuario) do update set senha_hash = excluded.senha_hash, trocar_senha = true, ativo = true
`;
await sql`delete from bingo_sessoes where usuario_id = (select id from bingo_usuarios where usuario = ${usuario})`;
gravarEnvLocal(senha);
await fechar();
console.log(`Usuário "${usuario}" pronto ${onde}. Senha provisória em .env.local (${variavel}); o primeiro acesso pede para trocar.`);
