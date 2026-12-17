import 'server-only';
import { randomUUID } from 'node:crypto';
import { and, eq, lt, sql } from 'drizzle-orm';
import { cookies } from 'next/headers';
import { avancar, criarSala, entrarNaSala, lerCodigo, lerOpcoes, limparNick, lugarDe, novoCodigo, pedirNaSala, verSala, type JogoDeSala, type Pedido, type Sala } from '@/domain/sala';
import { db, schema } from './db';
import { restricaoVioladaUnica } from './eventos';
import { contarTentativa } from './limites';
import { hashToken, novoToken } from './senha';
import { cookieSeguro, ipDoCliente } from './sessao';

/**
 * As salas ao vivo. Quem senta não precisa de usuário: o lugar fica preso ao aparelho por um cookie httpOnly com um
 * segredo, e só o hash vai para o banco. Não há processo rodando para cada sala: cada consulta de quem está com ela aberta
 * faz o que já passou da hora (a jogada do computador, a próxima rodada), e a versão garante que só uma delas grave.
 */

const { salas } = schema;

const COOKIE_APARELHO = 'central_aparelho';
/** Sala parada há mais que isto é apagada. */
const DURA = sql`now() - interval '1 day'`;
/** Quantas vezes tentar de novo quando outra pessoa gravou no mesmo instante. */
const TENTATIVAS = 8;

const novoId = () => randomUUID().slice(0, 8);

/** O segredo deste aparelho, em hash, ou null se ele nunca sentou numa sala. */
async function donoDoAparelho() {
  const segredo = (await cookies()).get(COOKIE_APARELHO)?.value;
  return segredo ? hashToken(segredo) : null;
}
async function garantirAparelho() {
  const jar = await cookies();
  const segredo = jar.get(COOKIE_APARELHO)?.value ?? novoToken();
  // Regravar a cada entrada renova o prazo.
  jar.set(COOKIE_APARELHO, segredo, { httpOnly: true, sameSite: 'lax', secure: await cookieSeguro(), path: '/', maxAge: 60 * 60 * 24 * 30 });
  return hashToken(segredo);
}

type Linha = { codigo: string; estado: Sala; versao: number };

async function buscar(codigo: string): Promise<Linha | null> {
  const [linha] = await db.select({ codigo: salas.codigo, estado: salas.estado, versao: salas.versao }).from(salas).where(eq(salas.codigo, codigo)).limit(1);
  return linha ?? null;
}

/** Grava por cima da versão lida. Falso: alguém gravou antes, é preciso ler de novo. */
async function gravar({ codigo, versao }: Linha, estado: Sala) {
  const r = await db
    .update(salas)
    .set({ estado, versao: versao + 1, mudadaEm: sql`now()` })
    .where(and(eq(salas.codigo, codigo), eq(salas.versao, versao)))
    .returning({ versao: salas.versao });
  return r.length > 0;
}

const visao = (l: Linha, dono: string | null) => ({ codigo: l.codigo, versao: l.versao, ...verSala(l.estado, dono, Date.now()) });
export type EstadoSala = ReturnType<typeof visao>;

export type RespostaSala = { ok: true; sala: EstadoSala } | { ok: false; erro: string; status: number };
const NAO_EXISTE = { ok: false, erro: 'Esta sala não existe mais. Peça um convite novo.', status: 404 } as const;

/** A sala para este aparelho. Antes de responder, faz o que já passou da hora. */
export async function estadoDaSala(codigoBruto: string): Promise<EstadoSala | null> {
  const codigo = lerCodigo(codigoBruto);
  if (!codigo) return null;
  const dono = await donoDoAparelho();
  let linha = await buscar(codigo);
  if (!linha) return null;
  const estado = avancar(linha.estado, Date.now());
  if (estado !== linha.estado) {
    // Se outro aparelho fez primeiro, vale o dele.
    if (await gravar(linha, estado)) linha = { codigo, estado, versao: linha.versao + 1 };
    else linha = await buscar(codigo);
  }
  return linha && visao(linha, dono);
}

/** Lê, muda e grava; se alguém gravou no meio, lê de novo e refaz a conta. */
async function mudar(codigoBruto: string, dono: string, passo: (s: Sala, agora: number) => Sala | string): Promise<RespostaSala> {
  const codigo = lerCodigo(codigoBruto);
  if (!codigo) return NAO_EXISTE;
  for (let i = 0; i < TENTATIVAS; i++) {
    const linha = await buscar(codigo);
    if (!linha) return NAO_EXISTE;
    const estado = passo(linha.estado, Date.now());
    if (typeof estado === 'string') return { ok: false, erro: estado, status: 409 };
    if (estado === linha.estado) return { ok: true, sala: visao(linha, dono) };
    if (await gravar(linha, estado)) return { ok: true, sala: visao({ codigo, estado, versao: linha.versao + 1 }, dono) };
  }
  return { ok: false, erro: 'A sala está muito movimentada. Tente de novo.', status: 409 };
}

/** Abre uma sala com quem pediu já sentado. `computador`: completa os lugares e começa na hora. */
export async function abrirSala(jogo: JogoDeSala, opcoes: unknown, nickBruto: unknown, computador: boolean): Promise<RespostaSala> {
  const nick = limparNick(nickBruto);
  if (!nick) return { ok: false, erro: 'Escreva um nick, com pelo menos uma letra ou número.', status: 400 };
  const t = await contarTentativa(`nova-sala:${await ipDoCliente()}`, 60_000);
  if (t.contagem > 15) return { ok: false, erro: 'Muitas salas abertas deste endereço. Espere um minuto.', status: 429 };
  await db.delete(salas).where(lt(salas.mudadaEm, DURA));

  const dono = await garantirAparelho();
  let estado = criarSala(jogo, lerOpcoes(jogo, opcoes), nick, dono, novoId);
  if (computador) {
    const pronta = pedirNaSala(estado, dono, { tipo: 'comecar', completar: true }, Date.now(), novoId);
    if (typeof pronta === 'string') return { ok: false, erro: pronta, status: 409 };
    estado = pronta;
  }
  for (let i = 0; ; i++) {
    const codigo = novoCodigo();
    try {
      await db.insert(salas).values({ codigo, estado });
      return { ok: true, sala: visao({ codigo, estado, versao: 1 }, dono) };
    } catch (e) {
      // Código que já existe: sorteia outro.
      if (i >= 5 || restricaoVioladaUnica(e) === null) throw e;
    }
  }
}

/** Senta quem recebeu o convite. Quem já está sentado continua no mesmo lugar. */
export async function entrarPeloConvite(codigo: string, nickBruto: unknown): Promise<RespostaSala> {
  const t = await contarTentativa(`entrar-sala:${await ipDoCliente()}`, 60_000);
  if (t.contagem > 60) return { ok: false, erro: 'Muitas entradas deste endereço. Espere um minuto.', status: 429 };
  const dono = await garantirAparelho();
  return mudar(codigo, dono, (s, agora) => entrarNaSala(s, limparNick(nickBruto), dono, agora, novoId));
}

export async function pedirPelaSala(codigo: string, pedido: Pedido): Promise<RespostaSala> {
  const dono = await donoDoAparelho();
  if (!dono) return { ok: false, erro: 'Você não está nesta sala.', status: 403 };
  return mudar(codigo, dono, (s, agora) => (lugarDe(s, dono) < 0 ? 'Você não está mais nesta sala.' : pedirNaSala(s, dono, pedido, agora, novoId)));
}
