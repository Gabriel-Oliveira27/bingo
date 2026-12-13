/**
 * Casa cheia: um 2048 com os produtos da loja. Dois iguais que se encontram viram o próximo, até a casa ficar pronta.
 * TypeScript puro: cada jogada devolve uma casa nova.
 */

import { sorteadorSeguro, type Sorteador } from '../bingo';

export const LADO = 4;

/** Do menor ao maior. O nível de uma peça é a posição aqui, contando de 1. */
export const PRODUTOS = [
  'Ventilador',
  'Liquidificador',
  'Micro-ondas',
  'TV',
  'Fogão',
  'Lavadora',
  'Geladeira',
  'Sofá',
  'Cama',
  'Casa cheia',
  'Loja',
] as const;
/** Chegar nele é ganhar. Dá para continuar: duas casas viram uma loja, e a loja não junta com mais nada. */
export const NIVEL_CASA = 10;
const NIVEL_MAXIMO = PRODUTOS.length;

/** `lugar`: 0 a 15, em ordem de linha. `id` acompanha a peça entre jogadas, para ela deslizar na tela. */
export type Peca = { id: number; nivel: number; lugar: number; nova?: 'sorteada' | 'junta' };

export type Casa = {
  pecas: Peca[];
  /** As que acabaram de se juntar, já no lugar onde se encontraram: a tela desliza e depois some com elas. */
  juntadas: Peca[];
  pontos: number;
  jogadas: number;
  proximoId: number;
};

export const DIRECOES = ['esquerda', 'direita', 'cima', 'baixo'] as const;
export type Direcao = (typeof DIRECOES)[number];

/** Põe uma peça num lugar livre: quase sempre um ventilador, às vezes um liquidificador. */
function sortearPeca(casa: Casa, sortear: Sorteador): Casa {
  const ocupados = new Set(casa.pecas.map((p) => p.lugar));
  const livres = Array.from({ length: LADO * LADO }, (_, i) => i).filter((i) => !ocupados.has(i));
  if (!livres.length) return casa;
  const peca: Peca = { id: casa.proximoId, lugar: livres[sortear(livres.length)], nivel: sortear(10) === 0 ? 2 : 1, nova: 'sorteada' };
  return { ...casa, pecas: [...casa.pecas, peca], proximoId: casa.proximoId + 1 };
}

export function novaCasa(sortear: Sorteador = sorteadorSeguro): Casa {
  const vazia: Casa = { pecas: [], juntadas: [], pontos: 0, jogadas: 0, proximoId: 1 };
  return sortearPeca(sortearPeca(vazia, sortear), sortear);
}

/** Os lugares de uma fileira, começando pela parede para onde as peças vão. */
function fileira(direcao: Direcao, n: number) {
  return Array.from({ length: LADO }, (_, i) => {
    const k = direcao === 'direita' || direcao === 'baixo' ? LADO - 1 - i : i;
    return direcao === 'esquerda' || direcao === 'direita' ? n * LADO + k : k * LADO + n;
  });
}

/** Empurra tudo para um lado. `null` se nada sai do lugar. Cada peça só se junta uma vez por jogada. */
export function empurrar(casa: Casa, direcao: Direcao, sortear: Sorteador = sorteadorSeguro): Casa | null {
  const porLugar = new Map(casa.pecas.map((p) => [p.lugar, p]));
  const pecas: Peca[] = [];
  const juntadas: Peca[] = [];
  let { pontos, proximoId } = casa;
  let mexeu = false;
  for (let n = 0; n < LADO; n++) {
    const lugares = fileira(direcao, n);
    let vaga = 0;
    let ultima: Peca | null = null;
    for (const lugar of lugares) {
      const p = porLugar.get(lugar);
      if (!p) continue;
      if (ultima && ultima.nivel === p.nivel && !ultima.nova && p.nivel < NIVEL_MAXIMO) {
        pecas.pop();
        juntadas.push(ultima, { id: p.id, nivel: p.nivel, lugar: ultima.lugar });
        ultima = { id: proximoId++, nivel: p.nivel + 1, lugar: ultima.lugar, nova: 'junta' };
        pontos += 2 ** ultima.nivel;
        mexeu = true;
      } else {
        ultima = { id: p.id, nivel: p.nivel, lugar: lugares[vaga++] };
        if (ultima.lugar !== lugar) mexeu = true;
      }
      pecas.push(ultima);
    }
  }
  if (!mexeu) return null;
  return sortearPeca({ pecas, juntadas, pontos, jogadas: casa.jogadas + 1, proximoId }, sortear);
}

export function temJogada(casa: Casa) {
  if (casa.pecas.length < LADO * LADO) return true;
  const nivel = new Map(casa.pecas.map((p) => [p.lugar, p.nivel]));
  return casa.pecas.some(({ lugar, nivel: n }) => {
    if (n === NIVEL_MAXIMO) return false;
    const naPonta = lugar % LADO === LADO - 1;
    return (!naPonta && nivel.get(lugar + 1) === n) || nivel.get(lugar + LADO) === n;
  });
}

export const maiorNivel = (casa: Casa) => Math.max(0, ...casa.pecas.map((p) => p.nivel));

/** Uma casa que veio guardada no navegador está inteira? */
export function casaValida(x: unknown): x is Casa {
  const c = x as Casa;
  const inteiro = (n: number, de: number, ate: number) => Number.isInteger(n) && n >= de && n <= ate;
  try {
    return (
      c.pecas.length > 0 &&
      Array.isArray(c.juntadas) &&
      [c.pontos, c.jogadas, c.proximoId].every((n) => inteiro(n, 0, Number.MAX_SAFE_INTEGER)) &&
      c.pecas.every((p) => inteiro(p.nivel, 1, NIVEL_MAXIMO) && inteiro(p.lugar, 0, LADO * LADO - 1) && inteiro(p.id, 1, c.proximoId - 1)) &&
      new Set(c.pecas.map((p) => p.lugar)).size === c.pecas.length &&
      new Set(c.pecas.map((p) => p.id)).size === c.pecas.length
    );
  } catch {
    return false;
  }
}
