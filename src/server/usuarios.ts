import 'server-only';
import { asc, eq, sql } from 'drizzle-orm';
import { ehAvatar, type Avatar } from '@/domain/avatares';
import { papelValido, type Papel } from '@/domain/papeis';
import { db, schema } from './db';
import { gerarHashSenha, senhaProvisoria } from './senha';

const { usuarios, sessoes, eventos, auditoria } = schema;

export type UsuarioLista = {
  id: number;
  usuario: string;
  nome: string;
  papel: Papel;
  ativo: boolean;
  /** Ainda não trocou a senha provisória. */
  provisoria: boolean;
  /** O último login. */
  ultimoAcesso: string | null;
  /** A última vez que usou o site (de minuto em minuto): o "on-line". */
  vistoEm: string | null;
  avatar: Avatar | null;
  /** A última coisa que fez e ficou na auditoria. */
  ultimaAcao: { acao: string; alvo: string | null; detalhe: string | null; em: string } | null;
  /** Em quantos aparelhos está com a sessão aberta. */
  aparelhos: number;
  /** Bingos que criou. */
  eventos: number;
};

export async function listarUsuarios(): Promise<UsuarioLista[]> {
  const linhas = await db
    .select({
      id: usuarios.id,
      usuario: usuarios.usuario,
      nome: usuarios.nome,
      papel: usuarios.papel,
      ativo: usuarios.ativo,
      provisoria: usuarios.trocarSenha,
      ultimoAcesso: usuarios.ultimoAcesso,
      vistoEm: usuarios.vistoEm,
      avatar: usuarios.avatar,
      ultimaAcao: sql<UsuarioLista['ultimaAcao']>`(select json_build_object('acao', a.acao, 'alvo', a.alvo, 'detalhe', a.detalhe, 'em', a.em) from ${auditoria} a where a.usuario_id = bingo_usuarios.id order by a.em desc, a.id desc limit 1)`,
      // Com o nome da tabela escrito: aqui dentro o Drizzle poria só "id", que seria o da tabela de dentro.
      aparelhos: sql<number>`(select count(*)::int from ${sessoes} s where s.usuario_id = bingo_usuarios.id and s.expira_em > now())`,
      eventos: sql<number>`(select count(*)::int from ${eventos} e where e.criado_por = bingo_usuarios.id and e.excluido_em is null)`,
    })
    .from(usuarios)
    .orderBy(asc(sql`lower(${usuarios.nome})`), asc(usuarios.id));
  return linhas.map((u) => ({
    ...u,
    papel: papelValido(u.papel),
    ultimoAcesso: u.ultimoAcesso?.toISOString() ?? null,
    vistoEm: u.vistoEm?.toISOString() ?? null,
    avatar: ehAvatar(u.avatar) ? u.avatar : null,
    // O json do Postgres traz a data como texto, sem o "Z" de alguns drivers: passa pelo Date para sair sempre igual.
    ultimaAcao: u.ultimaAcao ? { ...u.ultimaAcao, em: new Date(u.ultimaAcao.em).toISOString() } : null,
  }));
}

/** Cria com senha provisória, que só existe na resposta: o banco guarda o hash. Devolve null se o nome já existe. */
export async function criarUsuario(dados: { nome: string; usuario: string; papel: Papel }) {
  const senha = senhaProvisoria();
  const [novo] = await db
    .insert(usuarios)
    .values({ ...dados, senhaHash: await gerarHashSenha(senha), trocarSenha: true })
    .onConflictDoNothing({ target: usuarios.usuario })
    .returning({ id: usuarios.id });
  return novo ? { id: novo.id, senha } : null;
}

export async function mudarUsuario(id: number, mudanca: { nome?: string; papel?: Papel; ativo?: boolean }) {
  const [u] = await db.update(usuarios).set(mudanca).where(eq(usuarios.id, id)).returning({ id: usuarios.id });
  if (u && mudanca.ativo === false) await encerrarSessoes(id);
  return !!u;
}

/** Nova senha provisória. Derruba as sessões: quem estava dentro entra de novo com ela. */
export async function redefinirSenha(id: number) {
  const senha = senhaProvisoria();
  const [u] = await db
    .update(usuarios)
    .set({ senhaHash: await gerarHashSenha(senha), trocarSenha: true })
    .where(eq(usuarios.id, id))
    .returning({ id: usuarios.id });
  if (!u) return null;
  await encerrarSessoes(id);
  return senha;
}

/** O nome de agora, para a auditoria. */
export async function nomeDoUsuario(id: number) {
  const [u] = await db.select({ nome: usuarios.nome }).from(usuarios).where(eq(usuarios.id, id)).limit(1);
  return u?.nome ?? null;
}

export async function encerrarSessoes(id: number) {
  await db.delete(sessoes).where(eq(sessoes.usuarioId, id));
}

/** Apaga o usuário. Os bingos que ele criou continuam, sem dono. */
export async function excluirUsuario(id: number) {
  const [u] = await db.delete(usuarios).where(eq(usuarios.id, id)).returning({ id: usuarios.id });
  return !!u;
}

/** Os avatares de todo mundo, para o ranking mostrar o de cada um. Quem não escolheu fica de fora (vai com as iniciais). */
export async function avataresDeTodos(): Promise<Record<number, Avatar>> {
  const linhas = await db.select({ id: usuarios.id, avatar: usuarios.avatar }).from(usuarios).where(sql`${usuarios.avatar} is not null`);
  return Object.fromEntries(linhas.filter((l) => ehAvatar(l.avatar)).map((l) => [l.id, l.avatar as Avatar]));
}

/** Troca o avatar do próprio usuário. Null volta para as iniciais. */
export async function mudarAvatar(id: number, avatar: Avatar | null) {
  await db.update(usuarios).set({ avatar }).where(eq(usuarios.id, id));
}
