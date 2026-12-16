import { NextResponse } from 'next/server';
import { buscarEvento, removerCartela } from '@/server/eventos';
import { usuarioDaApi } from '@/server/sessao';

export const dynamic = 'force-dynamic';

/** DELETE /api/eventos/:slug/cartelas/:id: tira uma cartela do evento. */
export async function DELETE(_req: Request, { params }: { params: Promise<{ slug: string; id: string }> }) {
  const u = await usuarioDaApi('organizador');
  if (u instanceof NextResponse) return u;
  const { slug, id } = await params;
  const evento = await buscarEvento(slug);
  if (!evento) return NextResponse.json({ erro: 'Evento não encontrado.' }, { status: 404 });
  return (await removerCartela(evento, id, u))
    ? NextResponse.json({ ok: true })
    : NextResponse.json({ erro: 'Cartela não encontrada.' }, { status: 404 });
}
