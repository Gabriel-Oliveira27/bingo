import { NextResponse } from 'next/server';
import { buscarEvento } from '@/server/eventos';
import { confirmarNoPapel } from '@/server/rodada';
import { usuarioDaApi } from '@/server/sessao';

export const dynamic = 'force-dynamic';

/** POST /api/eventos/:slug/premio { premio, nome }: a conferência confirmou uma cartela impressa. */
export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const u = await usuarioDaApi('organizador');
  if (u instanceof NextResponse) return u;
  const evento = await buscarEvento((await params).slug);
  if (!evento) return NextResponse.json({ erro: 'Evento não encontrado.' }, { status: 404 });
  const { premio, nome } = (await req.json().catch(() => ({}))) as { premio?: unknown; nome?: unknown };
  const erro = await confirmarNoPapel(evento, premio, nome, u);
  return erro ? NextResponse.json({ erro }, { status: 409 }) : NextResponse.json({ ok: true });
}
