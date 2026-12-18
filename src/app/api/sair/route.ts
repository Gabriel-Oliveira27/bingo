import { NextResponse } from 'next/server';
import { auditar } from '@/server/auditoria';
import { fecharSessao, usuarioAtual } from '@/server/sessao';

/** POST /api/sair */
export async function POST() {
  const eu = await usuarioAtual();
  await fecharSessao();
  if (eu) await auditar(eu, 'saiu');
  return NextResponse.json({ ok: true });
}
