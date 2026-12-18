import { ehPapel, type Papel } from './papeis';

/**
 * Convites: quem administra põe só o nome da pessoa (e o que ela vai poder fazer) e manda o link /invite/<código>. Quem
 * abre o link escolhe o próprio usuário e a senha, e já entra. Cada convite vale uma vez e vence em alguns dias.
 */

/** Por quantos dias o link vale. */
export const VALIDADE_CONVITE_DIAS = 7;

/** Sem os que se confundem ao ditar ou ler (0 e o, 1, i e l). */
const LETRAS = 'abcdefghjkmnpqrstuvwxyz23456789';
export const TAMANHO_CODIGO = 10;
export const CODIGO_VALIDO = /^[a-hj-km-np-z2-9]{10}$/;

/**
 * O código do link, a partir de bytes aleatórios (o servidor passa os do `crypto`). Bytes que dariam vantagem a algumas
 * letras são pulados: devolve null se não sobrarem bytes bastantes, e quem chamou tenta com outros.
 */
export function codigoDeBytes(bytes: Uint8Array): string | null {
  const limite = 256 - (256 % LETRAS.length);
  let codigo = '';
  for (const b of bytes) {
    if (b >= limite) continue;
    codigo += LETRAS[b % LETRAS.length];
    if (codigo.length === TAMANHO_CODIGO) return codigo;
  }
  return null;
}

/** O link completo, para copiar e mandar. `origem`: o endereço do site, como https://playzenir.vercel.app. */
export const linkDoConvite = (origem: string, codigo: string) => `${origem.replace(/\/+$/, '')}/invite/${codigo}`;

export const SITUACOES_CONVITE = ['aguardando', 'aceito', 'vencido', 'cancelado'] as const;
export type SituacaoConvite = (typeof SITUACOES_CONVITE)[number];

export const NOME_SITUACAO: Record<SituacaoConvite, string> = {
  aguardando: 'Aguardando',
  aceito: 'Aceito',
  vencido: 'Vencido',
  cancelado: 'Cancelado',
};

type Datas = { usadoEm: Date | string | null; canceladoEm: Date | string | null; expiraEm: Date | string };

/** Em que pé está o convite. Usado vale mais que vencido: quem aceitou a tempo continua como aceito. */
export function situacaoDo(c: Datas, agora: Date): SituacaoConvite {
  if (c.usadoEm) return 'aceito';
  if (c.canceladoEm) return 'cancelado';
  return new Date(c.expiraEm).getTime() <= agora.getTime() ? 'vencido' : 'aguardando';
}

/** O que a pessoa vê quando o link não serve mais. Null: o convite está valendo. */
export function problemaNoConvite(c: Datas | null, agora: Date): string | null {
  if (!c) return 'Este convite não existe. Confira o link ou peça outro a quem mandou.';
  const s = situacaoDo(c, agora);
  if (s === 'aceito') return 'Este convite já foi usado. Se foi você, é só entrar com o seu usuário.';
  if (s === 'cancelado') return 'Este convite foi cancelado. Peça outro a quem mandou.';
  if (s === 'vencido') return 'Este convite venceu. Peça um link novo a quem mandou.';
  return null;
}

/** Quando vence um convite feito agora. */
export const vencimentoDoConvite = (agora: Date) => new Date(agora.getTime() + VALIDADE_CONVITE_DIAS * 24 * 60 * 60 * 1000);

/** Nome de quem vai receber: espaços juntados, de 2 a 60 letras. Null se não serve. */
export function nomeDoConvidado(x: unknown): string | null {
  if (typeof x !== 'string') return null;
  const nome = x.replace(/\s+/g, ' ').trim();
  return nome.length >= 2 && nome.length <= 60 ? nome : null;
}

/** O papel do convite. Sem papel, a pessoa entra como jogador, o que menos pode. */
export const papelDoConvite = (x: unknown): Papel | null => (x === undefined ? 'jogador' : ehPapel(x) ? x : null);
