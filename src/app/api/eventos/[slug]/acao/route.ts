import { NextResponse } from 'next/server';
import { ACOES, buscarEvento, executarAcao, type Acao } from '@/server/eventos';
import { usuarioDaApi } from '@/server/sessao';

export const dynamic = 'force-dynamic';

/**
 * POST /api/eventos/:slug/acao { acao, rodada? }: abrir o presente, nova rodada, revisão, inscrições, encerrar. A nova
 * rodada só vale com a `rodada` que está na tela de quem pediu.
 */
export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const u = await usuarioDaApi('organizador');
  if (u instanceof NextResponse) return u;
  const evento = await buscarEvento((await params).slug);
  if (!evento) return NextResponse.json({ erro: 'Evento não encontrado.' }, { status: 404 });
  const { acao, rodada } = (await req.json().catch(() => ({}))) as { acao?: string; rodada?: unknown };
  if (!ACOES.includes(acao as Acao)) return NextResponse.json({ erro: 'Ação desconhecida.' }, { status: 400 });
  const erro = await executarAcao(evento, acao as Acao, u, rodada);
  return erro ? NextResponse.json({ erro }, { status: 409 }) : NextResponse.json({ ok: true });
}
