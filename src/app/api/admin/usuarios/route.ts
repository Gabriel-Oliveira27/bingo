import { NextResponse } from 'next/server';
import { ehPapel, NOME_PAPEL, USUARIO_VALIDO } from '@/domain/papeis';
import { auditar } from '@/server/auditoria';
import { usuarioDaApi } from '@/server/sessao';
import { criarUsuario } from '@/server/usuarios';
import { nomeLimpo } from './nome';

export const dynamic = 'force-dynamic';

/** POST /api/admin/usuarios { nome, usuario, papel }: cria e devolve a senha provisória, que só aparece nesta resposta. */
export async function POST(req: Request) {
  const eu = await usuarioDaApi('admin');
  if (eu instanceof NextResponse) return eu;
  const corpo = (await req.json().catch(() => ({}))) as { nome?: unknown; usuario?: unknown; papel?: unknown };
  const nome = nomeLimpo(corpo.nome);
  if (!nome) return NextResponse.json({ erro: 'O nome precisa ter de 2 a 60 letras.' }, { status: 400 });
  const usuario = typeof corpo.usuario === 'string' ? corpo.usuario.trim().toLowerCase() : '';
  if (!USUARIO_VALIDO.test(usuario))
    return NextResponse.json({ erro: 'O usuário precisa ter de 3 a 32 letras sem acento, números, ponto, _ ou -.' }, { status: 400 });
  if (!ehPapel(corpo.papel)) return NextResponse.json({ erro: 'Escolha o que a pessoa pode fazer.' }, { status: 400 });
  const novo = await criarUsuario({ nome, usuario, papel: corpo.papel });
  if (!novo) return NextResponse.json({ erro: `O usuário "${usuario}" já existe. Escolha outro.` }, { status: 409 });
  await auditar(eu, 'usuario-criado', nome, `${usuario}, ${NOME_PAPEL[corpo.papel].toLocaleLowerCase('pt-BR')}`);
  return NextResponse.json({ ...novo, usuario }, { headers: { 'Cache-Control': 'no-store' } });
}
