/*
 * As regras da campanha do Jogo Pixel: três helicópteros para a operação inteira e, entre uma missão e outra, uma
 * melhoria escolhida na oficina, entre três sorteadas. As missões e as cenas estão em roteiro.ts.
 */

export type Melhoria = 'blindagem' | 'motor' | 'guincho' | 'luvas' | 'autorreparo' | 'escudo' | 'reserva';

export const MELHORIAS: Record<Melhoria, { nome: string; descricao: string; maximo: number }> = {
  blindagem: { nome: 'BLINDAGEM', descricao: 'O CASCO SOFRE 15% MENOS', maximo: 3 },
  motor: { nome: 'MOTOR NOVO', descricao: 'VOA 12% MAIS RÁPIDO', maximo: 3 },
  guincho: { nome: 'GUINCHO FORTE', descricao: 'MAIS UMA PESSOA NA CORDA', maximo: 2 },
  luvas: { nome: 'LUVAS', descricao: 'NA ÁGUA, SEGURAM O DOBRO', maximo: 2 },
  autorreparo: { nome: 'AUTORREPARO', descricao: 'O CASCO SE CONSERTA NO AR', maximo: 3 },
  escudo: { nome: 'ESCUDO', descricao: 'COMEÇA AS MISSÕES PROTEGIDO', maximo: 2 },
  reserva: { nome: 'HELICÓPTERO RESERVA', descricao: 'MAIS UMA CHANCE NA OPERAÇÃO', maximo: 2 },
};

export const VIDAS = 3;

export type Melhorias = Partial<Record<Melhoria, number>>;

/** Uma operação em andamento: guardada no aparelho para continuar depois. */
export type Operacao = {
  /** A missão da vez, a partir de 0. */
  missao: number;
  vidas: number;
  melhorias: Melhorias;
  resgatados: number;
  /** As três da oficina, depois de vencer uma missão e antes de escolher. */
  oferta?: Melhoria[];
};

export const novaOperacao = (): Operacao => ({ missao: 0, vidas: VIDAS, melhorias: {}, resgatados: 0 });

export function lerOperacao(x: unknown, missoes: number): Operacao | null {
  if (!x || typeof x !== 'object') return null;
  const o = x as Record<string, unknown>;
  const inteiro = (v: unknown, min: number, max: number) => typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;
  if (!inteiro(o.missao, 0, missoes - 1) || !inteiro(o.vidas, 1, 9) || !inteiro(o.resgatados, 0, 1e6)) return null;
  const melhorias: Melhorias = {};
  if (o.melhorias && typeof o.melhorias === 'object')
    for (const [m, n] of Object.entries(o.melhorias)) if (m in MELHORIAS && inteiro(n, 1, MELHORIAS[m as Melhoria].maximo)) melhorias[m as Melhoria] = n as number;
  const oferta = Array.isArray(o.oferta) && o.oferta.every((m) => typeof m === 'string' && m in MELHORIAS) ? (o.oferta as Melhoria[]) : undefined;
  return { missao: o.missao as number, vidas: o.vidas as number, resgatados: o.resgatados as number, melhorias, ...(oferta?.length ? { oferta } : {}) };
}

/** Três melhorias diferentes que ainda não chegaram no máximo (menos, se não houver tantas). */
export function sortearOferta(tem: Melhorias, sorte: () => number = Math.random, quantas = 3): Melhoria[] {
  const livres = (Object.keys(MELHORIAS) as Melhoria[]).filter((m) => (tem[m] ?? 0) < MELHORIAS[m].maximo);
  for (let i = livres.length - 1; i > 0; i--) {
    const j = Math.floor(sorte() * (i + 1));
    [livres[i], livres[j]] = [livres[j], livres[i]];
  }
  return livres.slice(0, quantas);
}

export function escolher(op: Operacao, m: Melhoria): Operacao {
  const n = Math.min(MELHORIAS[m].maximo, (op.melhorias[m] ?? 0) + 1);
  const resto = { ...op };
  delete resto.oferta; // a oferta acaba quando se escolhe
  return { ...resto, melhorias: { ...op.melhorias, [m]: n }, vidas: m === 'reserva' ? op.vidas + 1 : op.vidas };
}

/** O que as melhorias mudam no voo. */
export function efeitos(m: Melhorias) {
  const n = (k: Melhoria) => m[k] ?? 0;
  return {
    /** Quanto do dano chega ao casco. */
    dano: 1 - 0.15 * n('blindagem'),
    velocidade: 1 + 0.12 * n('motor'),
    corda: 4 + n('guincho'),
    /** Quanto tempo os pés na água aguentam, em vezes. */
    pegada: 1 + n('luvas'),
    /** Casco por segundo, no ar. */
    reparo: 1.2 * n('autorreparo'),
    /** Segundos de escudo no começo da missão. */
    escudo: 8 * n('escudo'),
  };
}
