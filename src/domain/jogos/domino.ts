/**
 * Dominó de 28 pedras, de 2 a 4 pessoas, cada uma por si ou em duplas. Sete pedras para cada; quem não tem o que jogar
 * compra até ter e, sem monte, passa. Comprar e passar acontecem sozinhos: só a escolha da pedra é de quem joga.
 * TypeScript puro: cada jogada devolve uma partida nova.
 */

import { sorteadorSeguro, type Sorteador } from '../bingo';
import { embaralhar, todas } from './baralho';

/** Uma pedra é um número de 0 a 27. Os dois lados saem de `ladosDe`, o menor primeiro. */
export type Pedra = number;
export const PEDRAS: readonly (readonly [number, number])[] = todas(7).flatMap((a) => todas(7 - a).map((b) => [a, a + b] as const));
export const ladosDe = (p: Pedra) => PEDRAS[p];
export const pedraDe = (a: number, b: number): Pedra => PEDRAS.findIndex(([x, y]) => x === Math.min(a, b) && y === Math.max(a, b));
export const carroca = (p: Pedra) => PEDRAS[p][0] === PEDRAS[p][1];
export const pontosDa = (p: Pedra) => PEDRAS[p][0] + PEDRAS[p][1];
export const somaDe = (mao: Pedra[]) => mao.reduce((s, p) => s + pontosDa(p), 0);

const NA_MAO = 7;
/** Com tantas carroças na mão de alguém, as pedras são embaralhadas de novo. */
const CARROCAS_DEMAIS = 5;

export type Ponta = 'esquerda' | 'direita';
export const PONTAS = ['esquerda', 'direita'] as const;
/** Uma pedra na mesa, com o número que ficou de cada lado. */
export type NaMesa = { pedra: Pedra; esquerda: number; direita: number };

/** O que cada um fez, para a tela contar. `n` só cresce. */
export type LanceDomino = { n: number; lugar: number } & (
  | { tipo: 'jogou'; pedra: Pedra; ponta: Ponta }
  | { tipo: 'comprou'; quantas: number }
  | { tipo: 'passou' }
);

/** Como a pessoa bateu, com o que vale: simples 1, carroça 2, lá e lô 3 (a pedra servia nas duas pontas), cruzada 4. */
export const BATIDAS = {
  simples: { nome: 'Batida simples', pontos: 1 },
  carroca: { nome: 'Batida de carroça', pontos: 2 },
  'la-e-lo': { nome: 'Lá e lô', pontos: 3 },
  cruzada: { nome: 'Cruzada', pontos: 4 },
} as const;
export type Batida = keyof typeof BATIDAS;

export type FimDomino = {
  /** Nulo: o jogo fechou e as menores mãos empataram. */
  lugar: number | null;
  /** Nulo: ninguém bateu, o jogo fechou. */
  batida: Batida | null;
  pontos: number;
  /** Quanto sobrou na mão de cada um. */
  somas: number[];
};

export type Domino = {
  maos: Pedra[][];
  monte: Pedra[];
  mesa: NaMesa[];
  /** Onde está, na mesa, a pedra que abriu a rodada. */
  saida: number;
  vez: number;
  /** A pedra obrigatória da primeira jogada: a maior carroça, quando ninguém ganhou ainda. */
  abertura: Pedra | null;
  duplas: boolean;
  lances: LanceDomino[];
  fim: FimDomino | null;
};

/** Os lances que a tela ainda precisa: uma volta inteira, com folga. */
const LANCES = 16;

/** `comeca`: quem ganhou a rodada anterior. Sem ele, abre quem tem a maior carroça, com ela. */
export function darDomino(pessoas: number, duplas: boolean, comeca: number | null, sortear: Sorteador = sorteadorSeguro): Domino {
  let maos: Pedra[][];
  let monte: Pedra[];
  do {
    monte = embaralhar(todas(PEDRAS.length), sortear);
    maos = Array.from({ length: pessoas }, () => monte.splice(0, NA_MAO));
  } while (maos.some((m) => m.filter(carroca).length >= CARROCAS_DEMAIS));
  let vez = comeca ?? 0;
  let abertura: Pedra | null = null;
  if (comeca === null) {
    // Sem nenhuma carroça nas mãos (só com monte), abre a pedra de mais pontos.
    const forca = (p: Pedra) => (carroca(p) ? 100 : 0) + pontosDa(p) + PEDRAS[p][1] / 10;
    abertura = maos.flat().reduce((a, b) => (forca(b) > forca(a) ? b : a));
    vez = maos.findIndex((m) => m.includes(abertura!));
  }
  return { maos, monte, mesa: [], saida: 0, vez, abertura, duplas, lances: [], fim: null };
}

const numeroDa = (p: Domino, ponta: Ponta) => (ponta === 'esquerda' ? p.mesa[0].esquerda : p.mesa[p.mesa.length - 1].direita);

/** Em que pontas a pedra cabe. Na mesa vazia tanto faz o lado. */
export function pontasDe(p: Domino, pedra: Pedra): Ponta[] {
  if (!p.mesa.length) return p.abertura === null || p.abertura === pedra ? ['direita'] : [];
  return PONTAS.filter((ponta) => PEDRAS[pedra].includes(numeroDa(p, ponta)));
}
const temJogada = (p: Domino, lugar: number) => p.maos[lugar].some((pedra) => pontasDe(p, pedra).length > 0);

/** Parceiro também ganha e perde junto. */
export const mesmoTime = (duplas: boolean, a: number, b: number) => a === b || (duplas && a % 2 === b % 2);

type Solto<T> = T extends unknown ? Omit<T, 'n'> : never;
const anotar = (p: Domino, lance: Solto<LanceDomino>) => {
  p.lances = [...p.lances, { n: (p.lances.at(-1)?.n ?? 0) + 1, ...lance } as LanceDomino].slice(-LANCES);
};

/** Joga a pedra numa ponta. Devolve a partida nova, já na vez de quem tem o que jogar, ou por que não deu. */
export function jogarPedra(antes: Domino, lugar: number, pedra: unknown, ponta: unknown): Domino | string {
  if (antes.fim) return 'A rodada já terminou.';
  if (antes.vez !== lugar) return 'Ainda não é a sua vez.';
  if (typeof pedra !== 'number' || !antes.maos[lugar].includes(pedra)) return 'Essa pedra não está na sua mão.';
  const cabe = pontasDe(antes, pedra);
  if (!cabe.length) return antes.mesa.length ? 'Essa pedra não encaixa em nenhuma ponta.' : 'A rodada abre com a maior carroça.';
  const onde = cabe.find((x) => x === ponta) ?? (antes.mesa.length && cabe.length > 1 ? null : cabe[0]);
  if (!onde) return 'Escolha em que ponta a pedra vai.';

  const p: Domino = { ...antes, maos: antes.maos.map((m) => [...m]), monte: [...antes.monte], mesa: [...antes.mesa], abertura: null };
  p.maos[lugar] = p.maos[lugar].filter((x) => x !== pedra);
  const [a, b] = PEDRAS[pedra];
  if (!p.mesa.length) p.mesa.push({ pedra, esquerda: a, direita: b });
  else if (onde === 'direita') {
    const encosta = numeroDa(p, 'direita');
    p.mesa.push({ pedra, esquerda: encosta, direita: a === encosta ? b : a });
  } else {
    const encosta = numeroDa(p, 'esquerda');
    p.mesa.unshift({ pedra, esquerda: a === encosta ? b : a, direita: encosta });
    p.saida++;
  }
  anotar(p, { tipo: 'jogou', lugar, pedra, ponta: onde });

  if (!p.maos[lugar].length) {
    const servia = cabe.length > 1;
    const batida: Batida = carroca(pedra) ? (servia ? 'cruzada' : 'carroca') : servia ? 'la-e-lo' : 'simples';
    p.fim = { lugar, batida, pontos: BATIDAS[batida].pontos, somas: p.maos.map(somaDe) };
    return p;
  }
  return passarAVez(p, lugar);
}

/** Acha o próximo que tem o que jogar, comprando e passando pelos outros. Se ninguém tem, o jogo fechou. */
function passarAVez(p: Domino, de: number): Domino {
  for (let i = 1; i <= p.maos.length; i++) {
    const lugar = (de + i) % p.maos.length;
    let quantas = 0;
    while (p.monte.length && !temJogada(p, lugar)) {
      p.maos[lugar].push(p.monte.pop()!);
      quantas++;
    }
    if (quantas) anotar(p, { tipo: 'comprou', lugar, quantas });
    if (temJogada(p, lugar)) {
      p.vez = lugar;
      return p;
    }
    anotar(p, { tipo: 'passou', lugar });
  }
  const somas = p.maos.map(somaDe);
  // Em duplas vale a soma dos dois. A menor leva; empatada, ninguém leva.
  const times = p.duplas ? [somas[0] + somas[2], somas[1] + somas[3]] : somas;
  const menor = Math.min(...times);
  const quem = times.flatMap((s, i) => (s === menor ? [i] : []));
  p.fim = { lugar: quem.length === 1 ? quem[0] : null, batida: null, pontos: quem.length === 1 ? 1 : 0, somas };
  return p;
}

/** A jogada do computador: livra-se das carroças e das pedras pesadas sem ficar sem números na mão. */
export function escolherPedra(p: Domino, lugar: number): { pedra: Pedra; ponta: Ponta } {
  const mao = p.maos[lugar];
  const opcoes = mao.flatMap((pedra) =>
    pontasDe(p, pedra).map((ponta) => {
      const [a, b] = PEDRAS[pedra];
      const abre = p.mesa.length ? (a === numeroDa(p, ponta) ? b : a) : b;
      const outra = p.mesa.length ? numeroDa(p, ponta === 'direita' ? 'esquerda' : 'direita') : a;
      const seguem = mao.filter((x) => x !== pedra && (PEDRAS[x].includes(abre) || PEDRAS[x].includes(outra))).length;
      return { pedra, ponta, nota: pontosDa(pedra) + (carroca(pedra) ? 5 : 0) + seguem * 3 };
    }),
  );
  return opcoes.reduce((melhor, o) => (o.nota > melhor.nota ? o : melhor));
}

/** O que um lugar pode ver. Sem lugar, é quem só assiste. No fim da rodada todas as mãos aparecem. */
export function verDomino(p: Domino, lugar: number | null) {
  const minha = lugar === null ? null : p.maos[lugar];
  return {
    mao: minha,
    /** Em que pontas cada pedra minha cabe agora. Vazio quando não é a minha vez. */
    cabem: minha && !p.fim && p.vez === lugar ? minha.map((pedra) => ({ pedra, pontas: pontasDe(p, pedra) })).filter((x) => x.pontas.length) : [],
    quantas: p.maos.map((m) => m.length),
    monte: p.monte.length,
    mesa: p.mesa,
    saida: p.saida,
    abertura: p.abertura !== null,
    lances: p.lances,
    fim: p.fim && { ...p.fim, maos: p.maos },
  };
}
export type VisaoDomino = ReturnType<typeof verDomino>;
