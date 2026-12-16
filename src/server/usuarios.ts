import 'server-only';
import { asc, eq, sql } from 'drizzle-orm';
import { papelValido, type Papel } from '@/domain/papeis';
import { db, schema } from './db';
import { gerarHashSenha, senhaProvisoria } from './senha';

const { usuarios, sessoes, eventos } = schema;

export type UsuarioLista = {
  id: number;
  usuario: string;
  nome: string;
  papel: Papel;
  ativo: boolean;
  /** Ainda não trocou a senha provisória. */
  provisoria: boolean;
  ultimoAcesso: string | null;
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
      // Com o nome da tabela escrito: aqui dentro o Drizzle poria só "id", que seria o da tabela de dentro.
      aparelhos: sql<number>`(select count(*)::int from ${sessoes} s where s.usuario_id = bingo_usuarios.id and s.expira_em > now())`,
      eventos: sql<number>`(select count(*)::int from ${eventos} e where e.criado_por = bingo_usuarios.id and e.excluido_em is null)`,
    })
    .from(usuarios)
    .orderBy(asc(sql`lower(${usuarios.nome})`), asc(usuarios.id));
  return linhas.map((u) => ({ ...u, papel: papelValido(u.papel), ultimoAcesso: u.ultimoAcesso?.toISOString() ?? null }));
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

export async function encerrarSessoes(id: number) {
  await db.delete(sessoes).where(eq(sessoes.usuarioId, id));
}

/** Apaga o usuário. Os bingos que ele criou continuam, sem dono. */
export async function excluirUsuario(id: number) {
  const [u] = await db.delete(usuarios).where(eq(usuarios.id, id)).returning({ id: usuarios.id });
  return !!u;
}
