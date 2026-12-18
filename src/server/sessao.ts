import { cache } from 'react';
import 'server-only';
import { and, eq, gt, lt } from 'drizzle-orm';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { NextResponse } from 'next/server';
import { gravarVisto } from '@/domain/auditoria';
import { ehAvatar } from '@/domain/avatares';
import { papelValido, podeComo, type Papel } from '@/domain/papeis';
import { db, schema } from './db';
import { limparLimitesVencidos } from './limites';
import { hashToken, novoToken } from './senha';

export const COOKIE_SESSAO = 'bingo_sessao';
const DURACAO_MS = 12 * 60 * 60 * 1000; // um turno de festa

const { sessoes, usuarios } = schema;

/** Cookie só por HTTPS quando a conexão chegou por HTTPS (atrás de um proxy que avisa pelo x-forwarded-proto). */
export async function cookieSeguro() {
  const h = await headers();
  return (h.get('x-forwarded-proto') ?? 'http') === 'https';
}

/** Abre uma sessão para o usuário e grava o cookie (httpOnly). */
export async function abrirSessao(usuarioId: number) {
  const token = novoToken();
  const expiraEm = new Date(Date.now() + DURACAO_MS);
  await db.insert(sessoes).values({ id: hashToken(token), usuarioId, expiraEm });
  await Promise.all([
    db.update(usuarios).set({ ultimoAcesso: new Date(), vistoEm: new Date() }).where(eq(usuarios.id, usuarioId)),
    db.delete(sessoes).where(lt(sessoes.expiraEm, new Date())),
    limparLimitesVencidos(),
  ]);
  (await cookies()).set(COOKIE_SESSAO, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: await cookieSeguro(),
    path: '/',
    expires: expiraEm,
  });
}

export async function fecharSessao() {
  const jar = await cookies();
  const token = jar.get(COOKIE_SESSAO)?.value;
  if (token) await db.delete(sessoes).where(eq(sessoes.id, hashToken(token)));
  jar.delete(COOKIE_SESSAO);
}

/**
 * Usuário da sessão atual, ou null. De passagem, anota que a pessoa está usando o site (o "on-line" da administração), no
 * máximo uma vez por minuto: as salas ao vivo consultam a cada segundo e não podem virar uma gravação a cada consulta.
 * Numa mesma página, a moldura e o conteúdo perguntam juntos: a consulta sai uma vez só (cache do React).
 */
export const usuarioAtual = cache(async () => {
  const token = (await cookies()).get(COOKIE_SESSAO)?.value;
  if (!token) return null;
  const [linha] = await db
    .select({
      id: usuarios.id,
      usuario: usuarios.usuario,
      nome: usuarios.nome,
      papel: usuarios.papel,
      trocarSenha: usuarios.trocarSenha,
      avatar: usuarios.avatar,
      vistoEm: usuarios.vistoEm,
    })
    .from(sessoes)
    .innerJoin(usuarios, eq(usuarios.id, sessoes.usuarioId))
    .where(and(eq(sessoes.id, hashToken(token)), gt(sessoes.expiraEm, new Date()), eq(usuarios.ativo, true)))
    .limit(1);
  if (!linha) return null;
  const agora = new Date();
  if (gravarVisto(linha.vistoEm, agora)) await db.update(usuarios).set({ vistoEm: agora }).where(eq(usuarios.id, linha.id)).catch(() => {});
  const { id, usuario, nome, trocarSenha } = linha;
  return { id, usuario, nome, trocarSenha, papel: papelValido(linha.papel), avatar: ehAvatar(linha.avatar) ? linha.avatar : null };
});

export type UsuarioSessao = NonNullable<Awaited<ReturnType<typeof usuarioAtual>>>;

/** Para páginas: exige login, senha definitiva e o papel. Quem não tem o papel volta para o início. */
export async function exigirUsuario(minimo: Papel = 'jogador') {
  const u = await usuarioAtual();
  if (!u) redirect('/entrar');
  if (u.trocarSenha) redirect('/trocar-senha');
  if (!podeComo(u.papel, minimo)) redirect('/');
  return u;
}

/** Para o que também é aberto a convidados: quem entrou, com a senha já definitiva, ou null. */
export async function usuarioOuConvidado() {
  const u = await usuarioAtual();
  if (u?.trocarSenha) redirect('/trocar-senha');
  return u;
}

/** Para rotas de API: devolve o usuário ou uma resposta 401/403 pronta. */
export async function usuarioDaApi(minimo: Papel): Promise<UsuarioSessao | NextResponse> {
  const u = await usuarioAtual();
  if (!u) return NextResponse.json({ erro: 'Entre com seu usuário para continuar.' }, { status: 401 });
  if (u.trocarSenha) return NextResponse.json({ erro: 'Troque a senha provisória antes de continuar.' }, { status: 403 });
  if (!podeComo(u.papel, minimo)) return NextResponse.json({ erro: 'Seu usuário não tem permissão para isso.' }, { status: 403 });
  return u;
}

/**
 * IP de quem chamou, para os limites de tentativa. O server.mjs troca o x-forwarded-for pelo IP real da conexão, então
 * um cabeçalho forjado pelo cliente não escapa do limite (atrás de um proxy confiável, use CONFIAR_PROXY=1).
 */
export async function ipDoCliente() {
  const h = await headers();
  return h.get('x-forwarded-for')?.split(',')[0].trim() || 'local';
}
