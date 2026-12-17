/** O baralho francês, para todos os jogos de cartas. TypeScript puro. */

import { sorteadorSeguro, type Sorteador } from '../bingo';

/** Uma carta é um número de 0 a 51: 13 de cada naipe, do ás ao rei. */
export type Carta = number;
export const NAIPES = ['copas', 'ouros', 'paus', 'espadas'] as const;
export type Naipe = (typeof NAIPES)[number];

export const indiceNaipe = (c: Carta) => Math.floor(c / 13);
export const naipeDe = (c: Carta): Naipe => NAIPES[indiceNaipe(c)];
/** 1 (ás) a 13 (rei). */
export const valorDe = (c: Carta) => (c % 13) + 1;
export const vermelha = (c: Carta) => c < 26;

const FIGURAS: Record<number, string> = { 1: 'A', 11: 'J', 12: 'Q', 13: 'K' };
export const letraDaCarta = (c: Carta) => FIGURAS[valorDe(c)] ?? String(valorDe(c));
const POR_EXTENSO: Record<number, string> = { 1: 'Ás', 11: 'Valete', 12: 'Dama', 13: 'Rei' };
export const nomeDaCarta = (c: Carta) => `${POR_EXTENSO[valorDe(c)] ?? valorDe(c)} de ${naipeDe(c)}`;

/** Os mesmos itens fora de ordem. Todas as ordens têm a mesma chance. */
export function embaralhar<T>(itens: readonly T[], sortear: Sorteador = sorteadorSeguro): T[] {
  const monte = [...itens];
  for (let i = monte.length - 1; i > 0; i--) {
    const j = sortear(i + 1);
    [monte[i], monte[j]] = [monte[j], monte[i]];
  }
  return monte;
}

/** 0, 1, 2… até `quantas` − 1: as cartas (ou pedras) de um jogo novo. */
export const todas = (quantas: number) => Array.from({ length: quantas }, (_, i) => i);
