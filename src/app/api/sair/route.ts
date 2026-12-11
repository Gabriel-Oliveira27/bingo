import { NextResponse } from 'next/server';
import { fecharSessao } from '@/server/sessao';

/** POST /api/sair */
export async function POST() {
  await fecharSessao();
  return NextResponse.json({ ok: true });
}
