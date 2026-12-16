import 'server-only';
import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt) as (senha: string, sal: Buffer, tamanho: number) => Promise<Buffer>;

/** Hash de senha com scrypt e sal aleatório, no formato scrypt$sal$hash (base64url). */
export async function gerarHashSenha(senha: string) {
  const sal = randomBytes(16);
  const hash = await scryptAsync(senha.normalize('NFKC'), sal, 64);
  return `scrypt$${sal.toString('base64url')}$${hash.toString('base64url')}`;
}

const LEGIVEIS = 'abcdefghjkmnpqrstuvwxyz23456789';

/** Senha provisória fácil de ditar: três blocos de quatro, sem os que se confundem (0 e o, 1 e l). */
export function senhaProvisoria() {
  const bloco = () => Array.from({ length: 4 }, () => LEGIVEIS[randomInt(LEGIVEIS.length)]).join('');
  return `${bloco()}-${bloco()}-${bloco()}7`;
}

/** Confere a senha em tempo constante. */
export async function conferirSenha(senha: string, guardado: string) {
  const [alg, sal, hash] = guardado.split('$');
  if (alg !== 'scrypt' || !sal || !hash) return false;
  const esperado = Buffer.from(hash, 'base64url');
  const obtido = await scryptAsync(senha.normalize('NFKC'), Buffer.from(sal, 'base64url'), esperado.length);
  return timingSafeEqual(esperado, obtido);
}

/** Token aleatório para cookie (sessão ou cartela). */
export function novoToken() {
  return randomBytes(32).toString('base64url');
}

/** SHA-256 do token: é isso que vai para o banco. */
export function hashToken(token: string) {
  return createHash('sha256').update(token).digest('base64url');
}

/** Regras da senha nova. Retorna a mensagem de erro, ou null se estiver boa. */
export function problemaNaSenha(nova: string, usuario: string) {
  if (nova.length < 8) return 'A senha precisa ter pelo menos 8 caracteres.';
  if (nova.length > 128) return 'A senha pode ter no máximo 128 caracteres.';
  if (nova.toLowerCase().includes(usuario.toLowerCase())) return 'A senha não pode conter o nome de usuário.';
  if (!/[a-zA-Z]/.test(nova) || !/\d/.test(nova)) return 'Use letras e números na senha.';
  return null;
}
