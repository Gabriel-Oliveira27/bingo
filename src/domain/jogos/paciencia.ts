/**
 * Paciência (Klondike). Sete colunas, quatro bases que sobem do ás ao rei e um monte de onde se compra uma ou três
 * cartas. TypeScript puro: cada jogada devolve uma mesa nova, e desfazer é só voltar para a mesa anterior.
 */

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

/** As primeiras `fechadas` cartas da coluna estão viradas para baixo. A última carta é a da ponta. */
export type Coluna = { cartas: Carta[]; fechadas: number };
export type Compra = 1 | 3;

export type Mesa = {
  compra: Compra;
  /** A última é a de cima. */
  monte: Carta[];
  descarte: Carta[];
  /** Na ordem de NAIPES. */
  bases: Carta[][];
  colunas: Coluna[];
  jogadas: number;
};

export type Destino = { tipo: 'base'; n: number } | { tipo: 'coluna'; n: number };
type Origem = { tipo: 'descarte' } | { tipo: 'base'; n: number } | { tipo: 'coluna'; n: number; desde: number };

export function darCartas(compra: Compra, sortear: Sorteador = sorteadorSeguro): Mesa {
  const baralho = Array.from({ length: 52 }, (_, i) => i);
  for (let i = 51; i > 0; i--) {
    const j = sortear(i + 1);
    [baralho[i], baralho[j]] = [baralho[j], baralho[i]];
  }
  const colunas = Array.from({ length: 7 }, (_, n): Coluna => ({ cartas: baralho.splice(0, n + 1), fechadas: n }));
  return { compra, monte: baralho, descarte: [], bases: [[], [], [], []], colunas, jogadas: 0 };
}

/** Compra do monte; com o monte vazio, o descarte volta inteiro para ele. `null` se não há o que comprar. */
export function comprar(m: Mesa): Mesa | null {
  if (m.monte.length) {
    const tiradas = m.monte.slice(-m.compra).reverse();
    return { ...m, monte: m.monte.slice(0, -m.compra), descarte: [...m.descarte, ...tiradas], jogadas: m.jogadas + 1 };
  }
  if (!m.descarte.length) return null;
  return { ...m, monte: [...m.descarte].reverse(), descarte: [], jogadas: m.jogadas + 1 };
}

/** De onde a carta pode sair: ponta do descarte, ponta da base ou qualquer carta aberta de uma coluna. */
function origemDa(m: Mesa, carta: Carta): Origem | null {
  if (m.descarte.at(-1) === carta) return { tipo: 'descarte' };
  if (m.bases[indiceNaipe(carta)].at(-1) === carta) return { tipo: 'base', n: indiceNaipe(carta) };
  for (const [n, col] of m.colunas.entries()) {
    const desde = col.cartas.indexOf(carta);
    if (desde >= 0) return desde >= col.fechadas ? { tipo: 'coluna', n, desde } : null;
  }
  return null;
}

/** A carta e as que andam junto com ela (as que estão por cima, numa coluna). Vazio se ela não pode sair do lugar. */
export function grupoDa(m: Mesa, carta: Carta): Carta[] {
  const origem = origemDa(m, carta);
  if (!origem) return [];
  return origem.tipo === 'coluna' ? m.colunas[origem.n].cartas.slice(origem.desde) : [carta];
}

export function podeMover(m: Mesa, carta: Carta, destino: Destino) {
  const grupo = grupoDa(m, carta);
  if (!grupo.length) return false;
  if (destino.tipo === 'base')
    return grupo.length === 1 && destino.n === indiceNaipe(carta) && m.bases[destino.n].length === valorDe(carta) - 1;
  const ponta = m.colunas[destino.n].cartas.at(-1);
  if (ponta === undefined) return valorDe(carta) === 13;
  return !grupo.includes(ponta) && vermelha(ponta) !== vermelha(carta) && valorDe(ponta) === valorDe(carta) + 1;
}

/** Move a carta (e as que estão por cima dela), virando a que ficou na ponta. `null` se a regra não deixa. */
export function mover(m: Mesa, carta: Carta, destino: Destino): Mesa | null {
  if (!podeMover(m, carta, destino)) return null;
  const origem = origemDa(m, carta)!;
  const grupo = grupoDa(m, carta);
  const nova: Mesa = {
    ...m,
    descarte: [...m.descarte],
    bases: m.bases.map((b) => [...b]),
    colunas: m.colunas.map((c) => ({ ...c, cartas: [...c.cartas] })),
    jogadas: m.jogadas + 1,
  };
  if (origem.tipo === 'descarte') nova.descarte.pop();
  else if (origem.tipo === 'base') nova.bases[origem.n].pop();
  else {
    const col = nova.colunas[origem.n];
    col.cartas.splice(origem.desde);
    col.fechadas = Math.min(col.fechadas, Math.max(0, col.cartas.length - 1));
  }
  if (destino.tipo === 'base') nova.bases[destino.n].push(carta);
  else nova.colunas[destino.n].cartas.push(...grupo);
  return nova;
}

/** Para onde a carta vai com um toque só: a base primeiro, depois uma coluna com cartas e por fim uma coluna vazia. */
export function melhorDestino(m: Mesa, carta: Carta): Destino | null {
  const origem = origemDa(m, carta);
  if (!origem) return null;
  const base: Destino = { tipo: 'base', n: indiceNaipe(carta) };
  if (origem.tipo !== 'base' && podeMover(m, carta, base)) return base;
  const colunas = m.colunas
    .map((c, n) => ({ n, vazia: !c.cartas.length }))
    .filter(({ n }) => podeMover(m, carta, { tipo: 'coluna', n }))
    // Um rei que já abre a coluna não ganha nada em trocar de coluna vazia.
    .filter((c) => !(c.vazia && origem.tipo === 'coluna' && origem.desde === 0));
  const escolhida = colunas.find((c) => !c.vazia) ?? colunas[0];
  return escolhida ? { tipo: 'coluna', n: escolhida.n } : null;
}

export type Dica = { tipo: 'mover'; carta: Carta; destino: Destino } | { tipo: 'comprar' };

/** A carta da ponta do descarte tem para onde ir? */
function serveDoDescarte(m: Mesa): Dica | null {
  const carta = m.descarte.at(-1);
  const destino = carta === undefined ? null : melhorDestino(m, carta);
  return destino ? { tipo: 'mover', carta: carta!, destino } : null;
}

/** Uma jogada que faz o jogo andar, ou `null` se não há mais nenhuma. */
export function dica(m: Mesa): Dica | null {
  for (const col of m.colunas) {
    const carta = col.cartas.at(-1);
    if (carta === undefined) continue;
    const destino: Destino = { tipo: 'base', n: indiceNaipe(carta) };
    if (podeMover(m, carta, destino)) return { tipo: 'mover', carta, destino };
  }
  // Mudar um grupo inteiro de coluna só adianta se virar uma carta ou abrir espaço para um rei que espera.
  const reiEsperando =
    [...m.monte, ...m.descarte].some((c) => valorDe(c) === 13) ||
    m.colunas.some((c) => c.fechadas > 0 && valorDe(c.cartas[c.fechadas]) === 13);
  for (const col of m.colunas) {
    if (!col.cartas.length || (col.fechadas === 0 && !reiEsperando)) continue;
    const carta = col.cartas[col.fechadas];
    const destino = melhorDestino(m, carta);
    if (destino) return { tipo: 'mover', carta, destino };
  }
  // Tirar só um pedaço do grupo vale quando libera uma carta para a base.
  for (const [n, col] of m.colunas.entries())
    for (let i = col.fechadas + 1; i < col.cartas.length; i++) {
      const liberada = col.cartas[i - 1];
      if (m.bases[indiceNaipe(liberada)].length !== valorDe(liberada) - 1) continue;
      const destino = melhorDestino(m, col.cartas[i]);
      if (destino && destino.n !== n) return { tipo: 'mover', carta: col.cartas[i], destino };
    }
  const doDescarte = serveDoDescarte(m);
  if (doDescarte) return doDescarte;
  // Passa o monte inteiro de mentira, até dar a volta: vale comprar se alguma carta que vai aparecer serve.
  let adiante: Mesa | null = m;
  for (let vez = 0; vez < 60 && adiante; vez++) {
    adiante = comprar(adiante);
    if (adiante && serveDoDescarte(adiante)) return { tipo: 'comprar' };
  }
  return null;
}

export const ganhou = (m: Mesa) => m.bases.every((b) => b.length === 13);

/** Com tudo virado para cima não há mais o que decidir: dá para terminar sozinho. */
export function podeTerminar(m: Mesa) {
  if (ganhou(m) || m.colunas.some((c) => c.fechadas > 0)) return false;
  return m.compra === 1 || m.monte.length + m.descarte.length === 0;
}

/** O próximo passo de quem está terminando sozinho: uma carta para a base ou, se nenhuma serve, comprar. */
export function passoFinal(m: Mesa): Mesa | null {
  for (const carta of [m.descarte.at(-1), ...m.colunas.map((c) => c.cartas.at(-1))]) {
    if (carta === undefined) continue;
    const nova = mover(m, carta, { tipo: 'base', n: indiceNaipe(carta) });
    if (nova) return nova;
  }
  return comprar(m);
}

/** Uma mesa que veio guardada no navegador está inteira? (52 cartas, uma de cada.) */
export function mesaValida(x: unknown): x is Mesa {
  const m = x as Mesa;
  try {
    const todas = [...m.monte, ...m.descarte, ...m.bases.flat(), ...m.colunas.flatMap((c) => c.cartas)];
    return (
      (m.compra === 1 || m.compra === 3) &&
      m.bases.length === 4 &&
      m.colunas.length === 7 &&
      m.colunas.every((c) => Number.isInteger(c.fechadas) && c.fechadas >= 0 && c.fechadas <= Math.max(0, c.cartas.length - 1)) &&
      m.bases.every((b, n) => b.every((c, i) => c === n * 13 + i)) &&
      Number.isInteger(m.jogadas) &&
      todas.length === 52 &&
      new Set(todas).size === 52 &&
      todas.every((c) => Number.isInteger(c) && c >= 0 && c < 52)
    );
  } catch {
    return false;
  }
}
