import { NextResponse } from 'next/server';
import { buscarEvento, UUID } from '@/server/eventos';
import { marcarPendentes } from '@/server/rodada';
import { usuarioDaApi } from '@/server/sessao';

export const dynamic = 'force-dynamic';

/**
 * POST /api/eventos/:slug/marcar-pendentes { cartela? }: na revisão, marca por quem falta os números que já saíram. Com
 * `cartela`, só nela.
 */
export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const u = await usuarioDaApi('organizador');
  if (u instanceof NextResponse) return u;
  const evento = await buscarEvento((await params).slug);
  if (!evento) return NextResponse.json({ erro: 'Evento não encontrado.' }, { status: 404 });
  if (evento.pausa !== 'revisao') return NextResponse.json({ erro: 'Comece a revisão antes de marcar pelas pessoas.' }, { status: 409 });
  const corpo = (await req.json().catch(() => null)) as { cartela?: unknown } | null;
  const cartela = corpo?.cartela;
  if (cartela !== undefined && (typeof cartela !== 'string' || !UUID.test(cartela)))
    return NextResponse.json({ erro: 'Cartela não encontrada.' }, { status: 404 });
  return NextResponse.json({ cartelas: await marcarPendentes(evento, u, cartela) });
}
