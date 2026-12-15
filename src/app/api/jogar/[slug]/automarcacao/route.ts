import { NextResponse } from 'next/server';
import { mudarAutomarcacao } from '@/server/jogador';

export const dynamic = 'force-dynamic';

/** POST /api/jogar/:slug/automarcacao { ligar }: os números que saírem passam a se marcar sozinhos, ou deixam de se marcar. */
export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { ligar } = (await req.json().catch(() => ({}))) as { ligar?: unknown };
  const r = await mudarAutomarcacao((await params).slug, ligar);
  return r.ok ? NextResponse.json(r) : NextResponse.json({ erro: r.erro }, { status: r.status });
}
