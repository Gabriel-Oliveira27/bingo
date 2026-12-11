import { NextResponse } from 'next/server';
import { buscarEvento, sortearBola } from '@/server/eventos';
import { usuarioDaApi } from '@/server/sessao';

export const dynamic = 'force-dynamic';

/** POST /api/eventos/:slug/sortear: tira a próxima bola (só o sorteador logado). */
export async function POST(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const u = await usuarioDaApi();
  if (u instanceof NextResponse) return u;
  const evento = await buscarEvento((await params).slug);
  if (!evento) return NextResponse.json({ erro: 'Evento não encontrado.' }, { status: 404 });
  const r = await sortearBola(evento);
  return r.ok ? NextResponse.json(r) : NextResponse.json({ erro: r.erro }, { status: r.status });
}
