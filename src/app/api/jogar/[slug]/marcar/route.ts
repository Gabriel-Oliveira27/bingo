import { NextResponse } from 'next/server';
import { marcarNumero } from '@/server/jogador';

export const dynamic = 'force-dynamic';

/** POST /api/jogar/:slug/marcar { numero, marcar }: o servidor confere se o número já saiu. */
export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { numero, marcar } = (await req.json().catch(() => ({}))) as { numero?: unknown; marcar?: unknown };
  const r = await marcarNumero((await params).slug, numero, marcar);
  if (r.ok) return NextResponse.json(r);
  const { status, ...corpo } = r;
  return NextResponse.json(corpo, { status });
}
