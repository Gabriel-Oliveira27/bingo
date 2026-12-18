import { NextResponse } from 'next/server';
import { ehPapel, NOME_PAPEL, type Papel } from '@/domain/papeis';
import { auditar } from '@/server/auditoria';
import { usuarioDaApi } from '@/server/sessao';
import { encerrarSessoes, excluirUsuario, mudarUsuario, nomeDoUsuario, redefinirSenha } from '@/server/usuarios';
import { nomeLimpo } from '../nome';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ id: string }> };
const erro = (texto: string, status: number) => NextResponse.json({ erro: texto }, { status });
const naoAchou = () => erro('Esse usuário não existe mais.', 404);

/**
 * Quem está mexendo e em quem. Ninguém muda o próprio papel, se desliga ou se exclui: assim sempre sobra pelo menos um
 * administrador, o que está fazendo a mudança.
 */
async function preparar({ params }: Params) {
  const eu = await usuarioDaApi('admin');
  if (eu instanceof NextResponse) return eu;
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id <= 0) return naoAchou();
  // O nome de antes da mudança, para a auditoria dizer de quem se trata.
  const nome = await nomeDoUsuario(id);
  return nome === null ? naoAchou() : { eu, id, nome, souEu: id === eu.id };
}

/** PATCH /api/admin/usuarios/:id { nome?, papel?, ativo? } */
export async function PATCH(req: Request, contexto: Params) {
  const p = await preparar(contexto);
  if (p instanceof NextResponse) return p;
  const corpo = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const mudanca: { nome?: string; papel?: Papel; ativo?: boolean } = {};
  if ('nome' in corpo) {
    const nome = nomeLimpo(corpo.nome);
    if (!nome) return erro('O nome precisa ter de 2 a 60 letras.', 400);
    mudanca.nome = nome;
  }
  if ('papel' in corpo) {
    if (!ehPapel(corpo.papel)) return erro('Escolha o que a pessoa pode fazer.', 400);
    if (p.souEu && corpo.papel !== 'admin') return erro('Você não pode tirar a sua própria administração. Peça a outro administrador.', 409);
    mudanca.papel = corpo.papel;
  }
  if ('ativo' in corpo) {
    if (typeof corpo.ativo !== 'boolean') return erro('Pedido inválido.', 400);
    if (p.souEu && !corpo.ativo) return erro('Você não pode desligar o seu próprio acesso.', 409);
    mudanca.ativo = corpo.ativo;
  }
  if (Object.keys(mudanca).length === 0) return erro('Nada para mudar.', 400);
  if (!(await mudarUsuario(p.id, mudanca))) return naoAchou();
  const mudou = [
    mudanca.nome && mudanca.nome !== p.nome ? `nome para ${mudanca.nome}` : '',
    mudanca.papel ? `agora é ${NOME_PAPEL[mudanca.papel].toLocaleLowerCase('pt-BR')}` : '',
  ].filter(Boolean);
  if (mudou.length) await auditar(p.eu, 'usuario-mudado', p.nome, mudou.join(', '));
  if (mudanca.ativo !== undefined) await auditar(p.eu, mudanca.ativo ? 'usuario-religado' : 'usuario-desligado', p.nome);
  return NextResponse.json({ ok: true });
}

/** POST /api/admin/usuarios/:id { acao: 'nova-senha' | 'encerrar-sessoes' } */
export async function POST(req: Request, contexto: Params) {
  const p = await preparar(contexto);
  if (p instanceof NextResponse) return p;
  const { acao } = (await req.json().catch(() => ({}))) as { acao?: unknown };
  if (acao === 'encerrar-sessoes') {
    await encerrarSessoes(p.id);
    await auditar(p.eu, 'sessoes-encerradas', p.nome);
    return NextResponse.json({ ok: true });
  }
  if (acao !== 'nova-senha') return erro('Ação desconhecida.', 400);
  if (p.souEu) return erro('Para mudar a sua senha, use "Trocar minha senha".', 409);
  const senha = await redefinirSenha(p.id);
  if (!senha) return naoAchou();
  await auditar(p.eu, 'senha-zerada', p.nome);
  return NextResponse.json({ senha }, { headers: { 'Cache-Control': 'no-store' } });
}

/** DELETE /api/admin/usuarios/:id */
export async function DELETE(_req: Request, contexto: Params) {
  const p = await preparar(contexto);
  if (p instanceof NextResponse) return p;
  if (p.souEu) return erro('Você não pode excluir o seu próprio usuário.', 409);
  if (!(await excluirUsuario(p.id))) return naoAchou();
  await auditar(p.eu, 'usuario-excluido', p.nome);
  return NextResponse.json({ ok: true });
}
