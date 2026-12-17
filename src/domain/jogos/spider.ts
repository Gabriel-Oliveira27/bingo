/**
 * Paciência Spider. Dois baralhos, dez colunas. Monta-se do rei ao ás na própria coluna; a sequência inteira de um naipe
 * sai da mesa, e com oito fora a partida acaba. Com um, dois ou quatro naipes. TypeScript puro: cada jogada devolve uma
 * mesa nova.
 */

import { sorteadorSeguro, type Sorteador } from '../bingo';
import { embaralhar, indiceNaipe, todas, valorDe, type Carta } from './baralho';
import type { Coluna } from './paciencia';

/** São 104 cartas e há repetidas: cada uma é conhecida por um número de 0 a 103. O desenho vem de `cartaDe`. */
export type Ficha = number;
export const FICHAS = 104;
export const COLUNAS = 10;
export const SEQUENCIAS = 8;

export const DIFICULDADES = [1, 2, 4] as const;
export type Naipes = (typeof DIFICULDADES)[number];

/** Na ordem de NAIPES: espadas; espadas e copas; todos. */
const QUAIS: Record<Naipes, number[]> = { 1: [3], 2: [3, 0], 4: [0, 1, 2, 3] };

export function cartaDe(f: Ficha, naipes: Naipes): Carta {
  const usados = QUAIS[naipes];
  return usados[Math.floor(f / 13) % usados.length] * 13 + (f % 13);
}

export type MesaSpider = {
  naipes: Naipes;
  /** As últimas dez são as próximas a sair. */
  monte: Ficha[];
  colunas: Coluna[];
  /** As sequências que já saíram, do rei ao ás. */
  prontas: Ficha[][];
  jogadas: number;
};

export function darSpider(naipes: Naipes, sortear: Sorteador = sorteadorSeguro): MesaSpider {
  const baralho = embaralhar(todas(FICHAS), sortear);
  const colunas = Array.from({ length: COLUNAS }, (_, n): Coluna => {
    const quantas = n < 4 ? 6 : 5;
    return { cartas: baralho.splice(0, quantas), fechadas: quantas - 1 };
  });
  return { naipes, monte: baralho, colunas, prontas: [], jogadas: 0 };
}

/** `b` pode ficar em cima de `a` e andar junto com ela: um a menos e do mesmo naipe. */
function emenda(m: MesaSpider, a: Ficha, b: Ficha) {
  const [x, y] = [cartaDe(a, m.naipes), cartaDe(b, m.naipes)];
  return valorDe(x) === valorDe(y) + 1 && indiceNaipe(x) === indiceNaipe(y);
}

/** Onde começa o grupo da ponta: daí para baixo as cartas são seguidas, do mesmo naipe, e andam juntas. */
function inicioDoGrupo(m: MesaSpider, n: number) {
  const { cartas, fechadas } = m.colunas[n];
  let i = cartas.length - 1;
  while (i > fechadas && emenda(m, cartas[i - 1], cartas[i])) i--;
  return i;
}

function ondeEsta(m: MesaSpider, f: Ficha) {
  for (const [n, col] of m.colunas.entries()) {
    const i = col.cartas.indexOf(f);
    if (i >= 0) return { n, i };
  }
  return null;
}

/** A carta e as que andam com ela. Vazio se ela não pode sair do lugar. */
export function grupoDa(m: MesaSpider, f: Ficha): Ficha[] {
  const onde = ondeEsta(m, f);
  return onde && onde.i >= inicioDoGrupo(m, onde.n) ? m.colunas[onde.n].cartas.slice(onde.i) : [];
}

const valor = (m: MesaSpider, f: Ficha) => valorDe(cartaDe(f, m.naipes));

export function podeMover(m: MesaSpider, f: Ficha, para: number) {
  if (!grupoDa(m, f).length || ondeEsta(m, f)!.n === para) return false;
  const ponta = m.colunas[para].cartas.at(-1);
  return ponta === undefined || valor(m, ponta) === valor(m, f) + 1;
}

/** Se a ponta da coluna fechou do rei ao ás, a sequência sai da mesa e a carta de baixo vira. */
function recolher(m: MesaSpider, n: number) {
  const col = m.colunas[n];
  const i = inicioDoGrupo(m, n);
  if (col.cartas.length - i < 13) return;
  m.prontas.push(col.cartas.splice(col.cartas.length - 13));
  virar(col);
}
function virar(col: Coluna) {
  col.fechadas = Math.min(col.fechadas, Math.max(0, col.cartas.length - 1));
}
const copiar = (m: MesaSpider): MesaSpider => ({
  ...m,
  prontas: [...m.prontas],
  colunas: m.colunas.map((c) => ({ ...c, cartas: [...c.cartas] })),
  jogadas: m.jogadas + 1,
});

/**
 * Leva a carta, com as que andam com ela, para a coluna `para`. `null` se a regra não deixa. Sem `recolhe`, a sequência que
 * fechou fica na coluna: é a mesa que a tela mostra por um instante, antes de ela sair.
 */
export function mover(m: MesaSpider, f: Ficha, para: number, recolhe = true): MesaSpider | null {
  if (!podeMover(m, f, para)) return null;
  const { n, i } = ondeEsta(m, f)!;
  const nova = copiar(m);
  nova.colunas[para].cartas.push(...nova.colunas[n].cartas.splice(i));
  virar(nova.colunas[n]);
  if (recolhe) recolher(nova, para);
  return nova;
}

/** Com uma coluna vazia o monte não sai, a não ser que nem haja cartas para encher todas. */
export const faltaEncher = (m: MesaSpider) =>
  m.monte.length > 0 && m.colunas.some((c) => !c.cartas.length) && m.colunas.reduce((s, c) => s + c.cartas.length, 0) >= COLUNAS;

/** Uma carta aberta em cada coluna. `null` se o monte acabou ou se há coluna vazia. `recolhe`: como em `mover`. */
export function distribuir(m: MesaSpider, recolhe = true): MesaSpider | null {
  if (!m.monte.length || faltaEncher(m)) return null;
  const nova = copiar(m);
  nova.monte = m.monte.slice(0, -COLUNAS);
  m.monte
    .slice(-COLUNAS)
    .reverse()
    .forEach((f, n) => nova.colunas[n].cartas.push(f));
  if (recolhe) for (let n = 0; n < COLUNAS; n++) recolher(nova, n);
  return nova;
}

/** Para onde a carta vai com um toque só: continuar o mesmo naipe, depois outra coluna, e por fim uma vazia. */
export function melhorDestino(m: MesaSpider, f: Ficha): number | null {
  const onde = ondeEsta(m, f);
  if (!onde) return null;
  const pode = m.colunas.map((_, n) => n).filter((n) => podeMover(m, f, n));
  const nota = (n: number) => {
    const ponta = m.colunas[n].cartas.at(-1);
    if (ponta === undefined) return onde.i === 0 ? -1 : 0;
    return emenda(m, ponta, f) ? 100 + m.colunas[n].cartas.length - inicioDoGrupo(m, n) : 1;
  };
  const [melhor] = pode.map((n) => ({ n, nota: nota(n) })).sort((a, b) => b.nota - a.nota);
  // Uma coluna inteira trocando de vaga vazia não muda nada.
  return melhor && melhor.nota >= 0 ? melhor.n : null;
}

export type DicaSpider = { tipo: 'mover'; carta: Ficha; para: number } | { tipo: 'distribuir' };

/**
 * A jogada que mais adianta, ou `null` se não há mais nenhuma. Juntar cartas do mesmo naipe vale mais; depois, virar uma
 * carta ou esvaziar uma coluna; depois o monte. Só ficar trocando cartas de lugar é a última opção.
 */
export function dica(m: MesaSpider): DicaSpider | null {
  type Opcao = { nota: number; dica: DicaSpider };
  const opcoes: Opcao[] = [];
  const vazia = m.colunas.findIndex((c) => !c.cartas.length);
  for (const [n, { cartas, fechadas }] of m.colunas.entries()) {
    if (!cartas.length) continue;
    const inicio = inicioDoGrupo(m, n);
    const descobre = inicio === fechadas && fechadas > 0;
    for (const [para, destino] of m.colunas.entries()) {
      const ponta = destino.cartas.at(-1);
      if (ponta === undefined) continue;
      for (let i = inicio; i < cartas.length; i++) {
        if (!podeMover(m, cartas[i], para)) continue;
        const junta = emenda(m, ponta, cartas[i]);
        const la = junta ? destino.cartas.length - inicioDoGrupo(m, para) : 0;
        // Quebrar um grupo só adianta se do outro lado a fila fica maior.
        if (i > inicio && la <= i - inicio) continue;
        const nota = (junta ? 60 + la : 0) + (i === inicio ? (descobre ? 30 : inicio === 0 ? 20 : 2) : 0);
        opcoes.push({ nota, dica: { tipo: 'mover', carta: cartas[i], para } });
      }
    }
    if (vazia >= 0 && inicio > 0) opcoes.push({ nota: descobre ? 25 : 12, dica: { tipo: 'mover', carta: cartas[inicio], para: vazia } });
    // Sobraram só colunas de um grupo: divide uma para encher as vazias e poder usar o monte.
    else if (vazia >= 0 && cartas.length > 1 && m.monte.length) opcoes.push({ nota: 1, dica: { tipo: 'mover', carta: cartas.at(-1)!, para: vazia } });
  }
  if (distribuir(m)) opcoes.push({ nota: 10, dica: { tipo: 'distribuir' } });
  return opcoes.sort((a, b) => b.nota - a.nota)[0]?.dica ?? null;
}

export const ganhou = (m: MesaSpider) => m.prontas.length === SEQUENCIAS;

/** Uma mesa que veio guardada no navegador está inteira? */
export function mesaValida(x: unknown): x is MesaSpider {
  const m = x as MesaSpider;
  try {
    const fichas = [...m.monte, ...m.prontas.flat(), ...m.colunas.flatMap((c) => c.cartas)];
    return (
      DIFICULDADES.includes(m.naipes) &&
      m.monte.length % COLUNAS === 0 &&
      m.colunas.length === COLUNAS &&
      m.colunas.every((c) => Number.isInteger(c.fechadas) && c.fechadas >= 0 && c.fechadas <= Math.max(0, c.cartas.length - 1)) &&
      m.prontas.every((s) => s.length === 13 && s.every((f, i) => i === 0 || emenda(m, s[i - 1], f))) &&
      Number.isInteger(m.jogadas) &&
      fichas.length === FICHAS &&
      new Set(fichas).size === FICHAS &&
      fichas.every((f) => Number.isInteger(f) && f >= 0 && f < FICHAS)
    );
  } catch {
    return false;
  }
}
