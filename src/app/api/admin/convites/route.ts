import { NextResponse } from 'next/server';
import { nomeDoConvidado, papelDoConvite } from '@/domain/convites';
import { NOME_PAPEL } from '@/domain/papeis';
import { auditar } from '@/server/auditoria';
import { criarConvite } from '@/server/convites';
import { usuarioDaApi } from '@/server/sessao';

export const dynamic = 'force-dynamic';

/** POST /api/admin/convites { nome, papel? }: cria o convite e devolve o link para mandar. */
export async function POST(req: Request) {
  const eu = await usuarioDaApi('admin');
  if (eu instanceof NextResponse) return eu;
  const corpo = (await req.json().catch(() => ({}))) as { nome?: unknown; papel?: unknown };
  const nome = nomeDoConvidado(corpo.nome);
  if (!nome) return NextResponse.json({ erro: 'O nome precisa ter de 2 a 60 letras.' }, { status: 400 });
  const papel = papelDoConvite(corpo.papel);
  if (!papel) return NextResponse.json({ erro: 'Escolha o que a pessoa vai poder fazer.' }, { status: 400 });
  const novo = await criarConvite({ nome, papel, criadoPor: eu.id });
  await auditar(eu, 'convite-criado', nome, NOME_PAPEL[papel].toLocaleLowerCase('pt-BR'));
  return NextResponse.json({ ...novo, nome }, { headers: { 'Cache-Control': 'no-store' } });
}
