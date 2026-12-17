import { NextResponse } from 'next/server';
import type { Pedido } from '@/domain/sala';
import { entrarPeloConvite, estadoDaSala, pedirPelaSala } from '@/server/salas';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ codigo: string }> };

/** GET /api/salas/:codigo: a sala como este aparelho pode ver. É esta consulta que faz a sala andar sozinha. */
export async function GET(_req: Request, { params }: Params) {
  const sala = await estadoDaSala((await params).codigo);
  return sala ? NextResponse.json(sala) : NextResponse.json({ erro: 'Esta sala não existe mais.' }, { status: 404 });
}

/** POST /api/salas/:codigo { tipo, ... }: `entrar` (com `nick`) ou um pedido de quem já está sentado (ver pedirNaSala). */
export async function POST(req: Request, { params }: Params) {
  const { codigo } = await params;
  const corpo: unknown = await req.json().catch(() => null);
  const pedido = (corpo && typeof corpo === 'object' ? corpo : {}) as Pedido;
  const r = pedido.tipo === 'entrar' ? await entrarPeloConvite(codigo, pedido.nick) : await pedirPelaSala(codigo, pedido);
  return r.ok ? NextResponse.json(r.sala) : NextResponse.json({ erro: r.erro }, { status: r.status });
}
