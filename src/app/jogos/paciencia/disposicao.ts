import type { Carta } from '@/domain/jogos/baralho';
import type { Destino, Mesa } from '@/domain/jogos/paciencia';
import { PROPORCAO, type Area, type Lugar } from '../mesa-de-cartas';

/** Onde cada carta fica na tela, em pixels a partir do canto da mesa. Só contas, sem React. */

export type Medidas = {
  largura: number;
  altura: number;
  /** Largura da carta. Também é o `--c` do CSS: tudo na carta escala com ela. */
  c: number;
  /** Onde começa a pilha `n` (0 a 6), da esquerda para a direita. */
  x: (n: number) => number;
  yColunas: number;
};

/** A maior carta que cabe: sete lado a lado, e uma coluna comprida sem passar do fim da mesa. */
export function medir(largura: number, altura: number): Medidas {
  const c = Math.max(24, Math.floor(Math.min(largura / 7.7, altura / 5.3, 156)));
  const vao = Math.min(c * 0.42, (largura - 7 * c) / 6);
  const margem = (largura - 7 * c - 6 * vao) / 2;
  return { largura, altura, c, x: (n) => margem + n * (c + vao), yColunas: Math.round(c * PROPORCAO + Math.max(12, c * 0.22)) };
}

/** Distância entre as cartas de uma coluna, apertando quando ela não cabe na altura. */
function passos(m: Mesa, n: number, d: Medidas) {
  const { cartas, fechadas } = m.colunas[n];
  const fechada = d.c * 0.17;
  const aberta = d.c * 0.44;
  const total = fechadas * fechada + Math.max(0, cartas.length - 1 - fechadas) * aberta;
  const cabe = d.altura - d.yColunas - d.c * PROPORCAO - 4;
  const aperto = total > cabe ? Math.max(0.35, cabe / total) : 1;
  return { fechada: fechada * aperto, aberta: aberta * aperto };
}

export function dispor(m: Mesa, d: Medidas): Map<Carta, Lugar> {
  const onde = new Map<Carta, Lugar>();
  // O monte ganha altura conforme a quantidade de cartas.
  m.monte.forEach((carta, i) => {
    const pilha = Math.floor(i / 5);
    onde.set(carta, { x: d.x(0) - pilha, y: -pilha, z: i, aberta: false });
  });
  const leque = m.descarte.length - Math.min(3, m.descarte.length);
  m.descarte.forEach((carta, i) => onde.set(carta, { x: d.x(1) + Math.max(0, i - leque) * d.c * 0.4, y: 0, z: i, aberta: true }));
  m.bases.forEach((base, n) => base.forEach((carta, i) => onde.set(carta, { x: d.x(3 + n), y: 0, z: i, aberta: true })));
  m.colunas.forEach(({ cartas, fechadas }, n) => {
    const p = passos(m, n, d);
    let y = d.yColunas;
    cartas.forEach((carta, i) => {
      onde.set(carta, { x: d.x(n), y, z: i, aberta: i >= fechadas });
      y += i < fechadas ? p.fechada : p.aberta;
    });
  });
  return onde;
}

/** Onde soltar uma carta vale para cada destino: a ponta da coluna (e o espaço embaixo dela) ou a base. */
export function areaDe(destino: Destino, m: Mesa, onde: Map<Carta, Lugar>, d: Medidas): Area<Destino> {
  const altura = d.c * PROPORCAO;
  if (destino.tipo === 'base') return { destino, x: d.x(3 + destino.n), y: 0, largura: d.c, altura };
  const ponta = m.colunas[destino.n].cartas.at(-1);
  const y = ponta === undefined ? d.yColunas : onde.get(ponta)!.y;
  return { destino, x: d.x(destino.n), y, largura: d.c, altura: altura * 1.5, ponta };
}
