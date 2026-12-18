import { NextResponse } from 'next/server';
import { auditar } from '@/server/auditoria';
import { cancelarConvite, excluirConvite, renovarConvite } from '@/server/convites';
import { usuarioDaApi } from '@/server/sessao';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ id: string }> };
const erro = (texto: string, status: number) => NextResponse.json({ erro: texto }, { status });

async function preparar({ params }: Params) {
  const eu = await usuarioDaApi('admin');
  if (eu instanceof NextResponse) return eu;
  const id = Number((await params).id);
  return Number.isSafeInteger(id) && id > 0 ? { eu, id } : erro('Esse convite não existe mais.', 404);
}

/** PATCH /api/admin/convites/:id { acao: 'cancelar' | 'renovar' }. Renovar dá um link novo, com o prazo contado de novo. */
export async function PATCH(req: Request, contexto: Params) {
  const p = await preparar(contexto);
  if (p instanceof NextResponse) return p;
  const { acao } = (await req.json().catch(() => ({}))) as { acao?: unknown };
  if (acao === 'cancelar') {
    const c = await cancelarConvite(p.id);
    if (!c) return erro('Esse convite já foi aceito ou cancelado.', 409);
    await auditar(p.eu, 'convite-cancelado', c.nome);
    return NextResponse.json({ ok: true });
  }
  if (acao === 'renovar') {
    const novo = await renovarConvite(p.id);
    if (!novo) return erro('Esse convite já foi aceito.', 409);
    await auditar(p.eu, 'convite-renovado', novo.nome);
    return NextResponse.json(novo, { headers: { 'Cache-Control': 'no-store' } });
  }
  return erro('Nada para mudar.', 400);
}

/** DELETE /api/admin/convites/:id: some da lista. O usuário que nasceu dele continua. */
export async function DELETE(_req: Request, contexto: Params) {
  const p = await preparar(contexto);
  if (p instanceof NextResponse) return p;
  const c = await excluirConvite(p.id);
  if (!c) return erro('Esse convite não existe mais.', 404);
  await auditar(p.eu, 'convite-excluido', c.nome);
  return NextResponse.json({ ok: true });
}
