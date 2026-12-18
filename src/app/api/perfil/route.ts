import { NextResponse } from 'next/server';
import { ehAvatar } from '@/domain/avatares';
import { auditar } from '@/server/auditoria';
import { usuarioDaApi } from '@/server/sessao';
import { mudarAvatar } from '@/server/usuarios';

export const dynamic = 'force-dynamic';

/** PATCH /api/perfil { avatar }: o desenho do próprio perfil. Null volta para as iniciais. */
export async function PATCH(req: Request) {
  const eu = await usuarioDaApi('jogador');
  if (eu instanceof NextResponse) return eu;
  const corpo = (await req.json().catch(() => ({}))) as { avatar?: unknown };
  if (corpo.avatar !== null && !ehAvatar(corpo.avatar)) return NextResponse.json({ erro: 'Esse avatar não existe.' }, { status: 400 });
  if (corpo.avatar === eu.avatar) return NextResponse.json({ ok: true });
  await mudarAvatar(eu.id, corpo.avatar);
  await auditar(eu, 'avatar');
  return NextResponse.json({ ok: true });
}
