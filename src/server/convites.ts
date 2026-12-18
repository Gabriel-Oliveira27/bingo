import 'server-only';
import { randomBytes } from 'node:crypto';
import { and, desc, eq, gt, isNull, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { codigoDeBytes, linkDoConvite, problemaNoConvite, situacaoDo, vencimentoDoConvite, type SituacaoConvite } from '@/domain/convites';
import { papelValido, type Papel } from '@/domain/papeis';
import { db, schema } from './db';
import { enderecoParaCelular } from './endereco';
import { gerarHashSenha } from './senha';

const { convites, usuarios } = schema;

/** Um código novo, só com bytes que não favorecem nenhuma letra. */
function novoCodigo(): string {
  for (;;) {
    const codigo = codigoDeBytes(randomBytes(24));
    if (codigo) return codigo;
  }
}

/**
 * De onde sai o link do convite. ENDERECO_CONVITE (ex.: https://playzenir.vercel.app) fixa; sem ela, é o endereço em que a
 * administração foi aberta. Aberta por "localhost", vira o IP da máquina na rede, para o link abrir no celular (o mesmo
 * cuidado do QR code das cartelas).
 */
export async function origemDosConvites() {
  const fixo = process.env.ENDERECO_CONVITE?.trim();
  return fixo || (await enderecoParaCelular(''));
}

export type ConviteLista = {
  id: number;
  nome: string;
  papel: Papel;
  codigo: string;
  link: string;
  situacao: SituacaoConvite;
  criadoEm: string;
  expiraEm: string;
  usadoEm: string | null;
  /** O usuário que nasceu do convite. */
  usuario: string | null;
  /** Quem mandou. */
  criadoPor: string | null;
};

export async function listarConvites(): Promise<ConviteLista[]> {
  const criador = alias(usuarios, 'criador');
  const [origem, linhas] = await Promise.all([
    origemDosConvites(),
    db
      .select({
        id: convites.id,
        nome: convites.nome,
        papel: convites.papel,
        codigo: convites.codigo,
        criadoEm: convites.criadoEm,
        expiraEm: convites.expiraEm,
        usadoEm: convites.usadoEm,
        canceladoEm: convites.canceladoEm,
        usuario: usuarios.usuario,
        criadoPor: criador.nome,
      })
      .from(convites)
      .leftJoin(usuarios, eq(usuarios.id, convites.usuarioId))
      .leftJoin(criador, eq(criador.id, convites.criadoPor))
      .orderBy(desc(convites.criadoEm), desc(convites.id)),
  ]);
  const agora = new Date();
  return linhas.map((c) => ({
    id: c.id,
    nome: c.nome,
    papel: papelValido(c.papel),
    codigo: c.codigo,
    link: linkDoConvite(origem, c.codigo),
    situacao: situacaoDo(c, agora),
    criadoEm: c.criadoEm.toISOString(),
    expiraEm: c.expiraEm.toISOString(),
    usadoEm: c.usadoEm?.toISOString() ?? null,
    usuario: c.usuario,
    criadoPor: c.criadoPor,
  }));
}

export async function criarConvite(dados: { nome: string; papel: Papel; criadoPor: number }) {
  // Dois códigos iguais são quase impossíveis (31^10), mas a coluna é única: se acontecer, tenta outro.
  for (let tentativa = 0; tentativa < 3; tentativa++) {
    const [novo] = await db
      .insert(convites)
      .values({ ...dados, codigo: novoCodigo(), expiraEm: vencimentoDoConvite(new Date()) })
      .onConflictDoNothing({ target: convites.codigo })
      .returning({ id: convites.id, codigo: convites.codigo });
    if (novo) return { ...novo, link: linkDoConvite(await origemDosConvites(), novo.codigo) };
  }
  throw new Error('Não deu para gerar o código do convite.');
}

const naoUsado = (id: number) => and(eq(convites.id, id), isNull(convites.usadoEm));

/** Cancela um convite que ainda não foi aceito. O link para de valer na hora. */
export async function cancelarConvite(id: number) {
  const [c] = await db
    .update(convites)
    .set({ canceladoEm: new Date() })
    .where(and(naoUsado(id), isNull(convites.canceladoEm)))
    .returning({ id: convites.id, nome: convites.nome });
  return c ?? null;
}

/** Link novo para o mesmo convite, com o prazo contado de novo. O link antigo para de valer. Vale também para o cancelado. */
export async function renovarConvite(id: number) {
  const [c] = await db
    .update(convites)
    .set({ codigo: novoCodigo(), expiraEm: vencimentoDoConvite(new Date()), canceladoEm: null })
    .where(naoUsado(id))
    .returning({ id: convites.id, codigo: convites.codigo, nome: convites.nome });
  return c ? { id: c.id, codigo: c.codigo, nome: c.nome, link: linkDoConvite(await origemDosConvites(), c.codigo) } : null;
}

/** Tira o convite da lista. O usuário que nasceu dele continua. */
export async function excluirConvite(id: number) {
  const [c] = await db.delete(convites).where(eq(convites.id, id)).returning({ id: convites.id, nome: convites.nome });
  return c ?? null;
}

/** O convite do link, como a página dele precisa. */
export async function conviteDoCodigo(codigo: string) {
  const [c] = await db
    .select({ id: convites.id, nome: convites.nome, papel: convites.papel, expiraEm: convites.expiraEm, usadoEm: convites.usadoEm, canceladoEm: convites.canceladoEm })
    .from(convites)
    .where(eq(convites.codigo, codigo))
    .limit(1);
  return c ? { ...c, papel: papelValido(c.papel) } : null;
}

export type Aceite = { ok: true; usuarioId: number; nome: string } | { ok: false; erro: string; status: number };

/**
 * Cria o usuário do convite, com a senha que a pessoa escolheu (já definitiva). O convite é tomado antes num único UPDATE
 * condicional: dois aceites ao mesmo tempo não criam dois usuários. Se o nome de usuário for pego no meio do caminho, o
 * convite volta a valer.
 */
export async function aceitarConvite(codigo: string, usuario: string, senha: string): Promise<Aceite> {
  const c = await conviteDoCodigo(codigo);
  const problema = problemaNoConvite(c, new Date());
  if (!c || problema) return { ok: false, erro: problema ?? 'Convite inválido.', status: 410 };

  const emUso = async () => {
    const [u] = await db.select({ id: usuarios.id }).from(usuarios).where(eq(usuarios.usuario, usuario)).limit(1);
    return !!u;
  };
  const ocupado = { ok: false as const, erro: `O usuário "${usuario}" já existe. Escolha outro.`, status: 409 };
  if (await emUso()) return ocupado;

  const senhaHash = await gerarHashSenha(senha);
  const [tomado] = await db
    .update(convites)
    .set({ usadoEm: new Date() })
    .where(and(naoUsado(c.id), isNull(convites.canceladoEm), gt(convites.expiraEm, sql`now()`)))
    .returning({ id: convites.id });
  if (!tomado) return { ok: false, erro: 'Este convite acabou de ser usado ou cancelado.', status: 410 };

  const [novo] = await db
    .insert(usuarios)
    .values({ usuario, nome: c.nome, papel: c.papel, senhaHash, trocarSenha: false, senhaTrocadaEm: new Date() })
    .onConflictDoNothing({ target: usuarios.usuario })
    .returning({ id: usuarios.id });
  if (!novo) {
    await db.update(convites).set({ usadoEm: null }).where(eq(convites.id, c.id));
    return ocupado;
  }
  await db.update(convites).set({ usuarioId: novo.id }).where(eq(convites.id, c.id));
  return { ok: true, usuarioId: novo.id, nome: c.nome };
}
