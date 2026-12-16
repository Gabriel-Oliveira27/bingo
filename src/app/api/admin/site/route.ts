import { NextResponse } from 'next/server';
import { ehJogo } from '@/domain/catalogo';
import { ehTema, type Site } from '@/domain/site';
import { usuarioDaApi } from '@/server/sessao';
import { mudarSite } from '@/server/site';

export const dynamic = 'force-dynamic';

/** PATCH /api/admin/site { tema?, desligados?, convidados? }: vale para todo mundo na próxima página aberta. */
export async function PATCH(req: Request) {
  const eu = await usuarioDaApi('admin');
  if (eu instanceof NextResponse) return eu;
  const corpo = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const mudanca: Partial<Site> = {};
  if ('tema' in corpo) {
    if (!ehTema(corpo.tema)) return NextResponse.json({ erro: 'Esse clima não existe.' }, { status: 400 });
    mudanca.tema = corpo.tema;
  }
  for (const qual of ['desligados', 'convidados'] as const) {
    if (!(qual in corpo)) continue;
    const jogos = corpo[qual];
    if (!Array.isArray(jogos) || !jogos.every(ehJogo)) return NextResponse.json({ erro: 'Esse jogo não existe.' }, { status: 400 });
    mudanca[qual] = [...new Set(jogos)];
  }
  if (Object.keys(mudanca).length === 0) return NextResponse.json({ erro: 'Nada para mudar.' }, { status: 400 });
  await mudarSite(mudanca);
  return NextResponse.json({ ok: true });
}
