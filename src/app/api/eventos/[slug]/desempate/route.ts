import { NextResponse } from 'next/server';
import { buscarEvento, esquecerEvento } from '@/server/eventos';
import { desempatar } from '@/server/rodada';
import { usuarioDaApi } from '@/server/sessao';

export const dynamic = 'force-dynamic';

/**
 * POST /api/eventos/:slug/desempate { premio, jogo, nomes? }: sorteia quem leva um prêmio empatado. `nomes` é só para
 * cartelas impressas, em que o sistema não sabe quem empatou. A resposta traz o resultado e o que o telão precisa para
 * encenar.
 */
export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const u = await usuarioDaApi('organizador');
  if (u instanceof NextResponse) return u;
  const evento = await buscarEvento((await params).slug);
  if (!evento) return NextResponse.json({ erro: 'Evento não encontrado.' }, { status: 404 });
  const corpo = (await req.json().catch(() => null)) as { premio?: unknown; jogo?: unknown; nomes?: unknown } | null;
  const r = await desempatar(evento, corpo ?? {}, u);
  esquecerEvento(evento.slug);
  return r.ok ? NextResponse.json(r.desempate) : NextResponse.json({ erro: r.erro }, { status: r.status });
}
