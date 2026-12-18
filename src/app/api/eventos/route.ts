import { NextResponse } from 'next/server';
import { auditar } from '@/server/auditoria';
import { criarEvento, listarEventos } from '@/server/eventos';
import { usuarioDaApi } from '@/server/sessao';

export const dynamic = 'force-dynamic';

/** GET /api/eventos: lista para a tela inicial. */
export async function GET() {
  const u = await usuarioDaApi('organizador');
  if (u instanceof NextResponse) return u;
  return NextResponse.json(await listarEventos());
}

/** POST /api/eventos { nome }: cria um bingo de setor. */
export async function POST(req: Request) {
  const u = await usuarioDaApi('organizador');
  if (u instanceof NextResponse) return u;
  const corpo = (await req.json().catch(() => ({}))) as { nome?: unknown };
  const nome = typeof corpo.nome === 'string' ? corpo.nome.trim().replace(/\s+/g, ' ') : '';
  if (nome.length < 2 || nome.length > 60)
    return NextResponse.json({ erro: 'Dê um nome de 2 a 60 letras, como "Bingo da T.I".' }, { status: 400 });
  const e = await criarEvento(nome, u);
  await auditar(u, 'evento-criado', nome);
  return NextResponse.json({ slug: e.slug });
}
