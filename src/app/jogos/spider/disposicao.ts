import { COLUNAS, type Ficha, type MesaSpider } from '@/domain/jogos/spider';
import { PROPORCAO, type Area, type Lugar } from '../mesa-de-cartas';

/** Onde cada carta fica na tela, em pixels a partir do canto da mesa. Só contas, sem React. */

export type Medidas = {
  altura: number;
  /** Largura da carta. Também é o `--c` do CSS. */
  c: number;
  /** Onde começa a coluna `n` (0 a 9), da esquerda para a direita. */
  x: (n: number) => number;
  yColunas: number;
};

/** A maior carta que cabe: dez lado a lado, quase coladas no celular, e uma coluna comprida sem passar do fim da mesa. */
export function medir(largura: number, altura: number): Medidas {
  const c = Math.max(22, Math.floor(Math.min(largura / 10.3, altura / 4.7, 136)));
  const vao = Math.min(c * 0.3, (largura - COLUNAS * c) / (COLUNAS - 1));
  const margem = (largura - COLUNAS * c - (COLUNAS - 1) * vao) / 2;
  return { altura, c, x: (n) => margem + n * (c + vao), yColunas: Math.round(c * PROPORCAO + Math.max(8, c * 0.2)) };
}

/** Distância entre as cartas de uma coluna, apertando quando ela não cabe na altura. */
function passos(m: MesaSpider, n: number, d: Medidas) {
  const { cartas, fechadas } = m.colunas[n];
  const fechada = d.c * 0.14;
  const aberta = d.c * 0.46;
  const total = fechadas * fechada + Math.max(0, cartas.length - 1 - fechadas) * aberta;
  const cabe = d.altura - d.yColunas - d.c * PROPORCAO - 4;
  const aperto = total > cabe ? Math.max(0.3, cabe / total) : 1;
  return { fechada: fechada * aperto, aberta: aberta * aperto };
}

/** Quanto cada pilha de dez do monte, e cada sequência pronta, aparece ao lado da outra. */
const DEGRAU = 0.24;

export function dispor(m: MesaSpider, d: Medidas): Map<Ficha, Lugar> {
  const onde = new Map<Ficha, Lugar>();
  // O monte fica à direita: cada pilha é uma distribuição que falta.
  m.monte.forEach((f, i) => {
    const pilha = Math.floor(i / COLUNAS);
    const atras = Math.ceil(m.monte.length / COLUNAS) - 1 - pilha;
    onde.set(f, { x: d.x(COLUNAS - 1) - atras * d.c * DEGRAU, y: 0, z: i, aberta: false });
  });
  // As sequências prontas, à esquerda, com o rei por cima.
  m.prontas.forEach((sequencia, n) => sequencia.forEach((f, i) => onde.set(f, { x: d.x(0) + n * d.c * DEGRAU * 1.6, y: 0, z: n * 13 + 12 - i, aberta: true })));
  m.colunas.forEach(({ cartas, fechadas }, n) => {
    const p = passos(m, n, d);
    let y = d.yColunas;
    cartas.forEach((f, i) => {
      onde.set(f, { x: d.x(n), y, z: i, aberta: i >= fechadas });
      y += i < fechadas ? p.fechada : p.aberta;
    });
  });
  return onde;
}

/** Soltar uma carta vale na ponta da coluna e no espaço embaixo dela. */
export function areaDa(coluna: number, m: MesaSpider, onde: Map<Ficha, Lugar>, d: Medidas): Area<number> {
  const ponta = m.colunas[coluna].cartas.at(-1);
  return { destino: coluna, x: d.x(coluna), y: ponta === undefined ? d.yColunas : onde.get(ponta)!.y, largura: d.c, altura: d.c * PROPORCAO * 1.6, ponta };
}
