import { NextResponse } from 'next/server';
import { auditar } from '@/server/auditoria';
import { buscarEvento, estadoDoEvento, excluirEvento, mudarConfig, type MudancaConfig } from '@/server/eventos';
import { usuarioDaApi } from '@/server/sessao';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ slug: string }> };

/** GET /api/eventos/:slug: estado completo (sorteador e central). */
export async function GET(_req: Request, { params }: Params) {
  const u = await usuarioDaApi('organizador');
  if (u instanceof NextResponse) return u;
  const evento = await buscarEvento((await params).slug);
  if (!evento) return NextResponse.json({ erro: 'Evento não encontrado.' }, { status: 404 });
  return NextResponse.json(await estadoDoEvento(evento));
}

/** PATCH /api/eventos/:slug { ...configurações } */
export async function PATCH(req: Request, { params }: Params) {
  const u = await usuarioDaApi('organizador');
  if (u instanceof NextResponse) return u;
  const evento = await buscarEvento((await params).slug);
  if (!evento) return NextResponse.json({ erro: 'Evento não encontrado.' }, { status: 404 });
  const corpo = (await req.json().catch(() => ({}))) as MudancaConfig;
  const erro = await mudarConfig(evento, corpo, u);
  return erro ? NextResponse.json({ erro }, { status: 400 }) : NextResponse.json({ ok: true });
}

/** DELETE /api/eventos/:slug: tira o evento das telas e dos celulares. Os jogos dele continuam no arquivo. */
export async function DELETE(_req: Request, { params }: Params) {
  const u = await usuarioDaApi('organizador');
  if (u instanceof NextResponse) return u;
  const evento = await buscarEvento((await params).slug);
  if (!evento) return NextResponse.json({ erro: 'Evento não encontrado.' }, { status: 404 });
  await excluirEvento(evento, u);
  await auditar(u, 'evento-excluido', evento.nome);
  return NextResponse.json({ ok: true });
}
