import { NextResponse } from 'next/server';
import { CODIGO_VALIDO } from '@/domain/convites';
import { USUARIO_VALIDO } from '@/domain/papeis';
import { auditar } from '@/server/auditoria';
import { aceitarConvite } from '@/server/convites';
import { contarTentativa } from '@/server/limites';
import { problemaNaSenha } from '@/server/senha';
import { abrirSessao, ipDoCliente } from '@/server/sessao';

export const dynamic = 'force-dynamic';

const JANELA_MS = 10 * 60 * 1000;
const MAX_POR_APARELHO = 15;

/** POST /api/convites/:codigo { usuario, senha }: aceita o convite, cria o usuário e já entra. Aberta, como o login. */
export async function POST(req: Request, { params }: { params: Promise<{ codigo: string }> }) {
  const { codigo } = await params;
  if (!CODIGO_VALIDO.test(codigo)) return NextResponse.json({ erro: 'Este convite não existe.' }, { status: 404 });

  // Cada pedido custa um scrypt: o limite protege a CPU, como no login.
  const t = await contarTentativa(`convite-ip:${await ipDoCliente()}`, JANELA_MS);
  if (t.contagem > MAX_POR_APARELHO)
    return NextResponse.json({ erro: `Muitas tentativas. Tente de novo em ${Math.ceil(t.restanteMs / 60_000)} min.` }, { status: 429 });

  const corpo = (await req.json().catch(() => ({}))) as { usuario?: unknown; senha?: unknown };
  const usuario = typeof corpo.usuario === 'string' ? corpo.usuario.trim().toLowerCase() : '';
  const senha = typeof corpo.senha === 'string' ? corpo.senha : '';
  if (!USUARIO_VALIDO.test(usuario))
    return NextResponse.json({ erro: 'O usuário precisa ter de 3 a 32 letras sem acento, números, ponto, _ ou -.' }, { status: 400 });
  const problema = problemaNaSenha(senha, usuario);
  if (problema) return NextResponse.json({ erro: problema }, { status: 400 });

  const aceite = await aceitarConvite(codigo, usuario, senha);
  if (!aceite.ok) return NextResponse.json({ erro: aceite.erro }, { status: aceite.status });
  await abrirSessao(aceite.usuarioId);
  await auditar({ id: aceite.usuarioId, nome: aceite.nome }, 'convite-aceito', aceite.nome, usuario);
  return NextResponse.json({ ok: true });
}
