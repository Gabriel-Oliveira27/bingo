import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { auditar } from '@/server/auditoria';
import { db, schema } from '@/server/db';
import { contarTentativa, zerarTentativas } from '@/server/limites';
import { conferirSenha } from '@/server/senha';
import { abrirSessao, ipDoCliente } from '@/server/sessao';

export const dynamic = 'force-dynamic';

const MAX_TENTATIVAS = 5;
const MAX_POR_APARELHO = 20;
const JANELA_MS = 5 * 60 * 1000;
// Hash de uma senha qualquer: compara mesmo quando o usuário não existe, para o tempo de resposta não entregar isso.
const HASH_FALSO = 'scrypt$c2FsLWZhbHNvLWZpeG8$' + 'A'.repeat(86);

/** POST /api/entrar { usuario, senha } */
export async function POST(req: Request) {
  const corpo = (await req.json().catch(() => ({}))) as { usuario?: unknown; senha?: unknown };
  const usuario = typeof corpo.usuario === 'string' ? corpo.usuario.trim().toLowerCase() : '';
  const senha = typeof corpo.senha === 'string' ? corpo.senha : '';
  if (!usuario || !senha) return NextResponse.json({ erro: 'Preencha usuário e senha.' }, { status: 400 });
  if (usuario.length > 64 || senha.length > 256)
    return NextResponse.json({ erro: 'Usuário ou senha não conferem.' }, { status: 401 });

  // Dois limites: por aparelho e usuário (5 tentativas) e por aparelho no geral (20), para quem troca de usuário a
  // cada tentativa também parar. Cada tentativa custa um scrypt, então o limite protege a CPU do notebook também.
  const ip = await ipDoCliente();
  const chave = `login:${ip}:${usuario}`;
  const [t, geral] = await Promise.all([contarTentativa(chave, JANELA_MS), contarTentativa(`login-ip:${ip}`, JANELA_MS)]);
  if (t.contagem > MAX_TENTATIVAS || geral.contagem > MAX_POR_APARELHO) {
    const segundos = Math.ceil(Math.max(t.contagem > MAX_TENTATIVAS ? t.restanteMs : 0, geral.contagem > MAX_POR_APARELHO ? geral.restanteMs : 0) / 1000);
    return NextResponse.json(
      { erro: `Muitas tentativas. Tente de novo em ${Math.ceil(segundos / 60)} min.` },
      { status: 429, headers: { 'Retry-After': String(segundos) } },
    );
  }

  const [u] = await db.select().from(schema.usuarios).where(eq(schema.usuarios.usuario, usuario)).limit(1);
  const ok = await conferirSenha(senha, u?.senhaHash ?? HASH_FALSO);
  if (!u || !ok) return NextResponse.json({ erro: 'Usuário ou senha não conferem.' }, { status: 401 });

  // Só quem acertou a senha fica sabendo que o acesso foi desligado.
  if (!u.ativo) return NextResponse.json({ erro: 'Seu acesso está desligado. Fale com quem administra o site.' }, { status: 403 });

  await zerarTentativas(chave);
  await abrirSessao(u.id);
  await auditar(u, 'entrou');
  return NextResponse.json({ trocarSenha: u.trocarSenha });
}
