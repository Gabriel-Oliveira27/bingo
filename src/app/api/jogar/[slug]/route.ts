import { NextResponse } from 'next/server';
import { estadoDoJogador, pegarCartela } from '@/server/jogador';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ slug: string }> };

/** GET /api/jogar/:slug: evento, bolas liberadas e a cartela deste aparelho. */
export async function GET(_req: Request, { params }: Params) {
  const r = await estadoDoJogador((await params).slug);
  return r ? NextResponse.json(r) : NextResponse.json({ erro: 'Este bingo não existe.' }, { status: 404 });
}

/** POST /api/jogar/:slug { nome, pedido }: pega uma cartela para este aparelho (o mesmo pedido devolve a mesma). */
export async function POST(req: Request, { params }: Params) {
  const { nome, pedido } = (await req.json().catch(() => ({}))) as { nome?: unknown; pedido?: unknown };
  const r = await pegarCartela((await params).slug, nome, pedido);
  return r.ok ? NextResponse.json({ ok: true }) : NextResponse.json({ erro: r.erro }, { status: r.status });
}
