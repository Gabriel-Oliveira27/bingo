import { NextResponse } from 'next/server';
import { buscarEvento, sortearBola } from '@/server/eventos';
import { usuarioDaApi } from '@/server/sessao';

export const dynamic = 'force-dynamic';

/**
 * POST /api/eventos/:slug/sortear { automatico? }: tira a próxima bola (só quem organiza). `automatico` diz que foi o
 * relógio do telão, e não uma pessoa: só vale com o sorteio automático ligado.
 */
export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const u = await usuarioDaApi('organizador');
  if (u instanceof NextResponse) return u;
  const evento = await buscarEvento((await params).slug);
  if (!evento) return NextResponse.json({ erro: 'Evento não encontrado.' }, { status: 404 });
  const corpo = (await req.json().catch(() => null)) as { automatico?: unknown } | null;
  const r = await sortearBola(evento, corpo?.automatico === true, u);
  return r.ok ? NextResponse.json(r) : NextResponse.json({ erro: r.erro }, { status: r.status });
}
