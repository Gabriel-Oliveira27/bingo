/**
 * Campo minado. Ganha quem abre todas as casas que não têm mina.
 * TypeScript puro: cada jogada devolve um campo novo.
 */

import { sorteadorSeguro, type Sorteador } from '../bingo';

export const NIVEIS = ['facil', 'medio', 'dificil'] as const;
export type Nivel = (typeof NIVEIS)[number];
export const NOME_NIVEL: Record<Nivel, string> = { facil: 'Fácil', medio: 'Médio', dificil: 'Difícil' };

export type Formato = { colunas: number; linhas: number; minas: number };

/** Os tamanhos clássicos e, para o celular em pé, campos mais estreitos com quase a mesma proporção de minas. */
export const FORMATOS: Record<Nivel, { deitado: Formato; emPe: Formato }> = {
  facil: { deitado: { colunas: 9, linhas: 9, minas: 10 }, emPe: { colunas: 9, linhas: 9, minas: 10 } },
  medio: { deitado: { colunas: 16, linhas: 16, minas: 40 }, emPe: { colunas: 11, linhas: 18, minas: 31 } },
  dificil: { deitado: { colunas: 30, linhas: 16, minas: 99 }, emPe: { colunas: 13, linhas: 24, minas: 64 } },
};

export type Casa = 'fechada' | 'bandeira' | 'aberta';
export type Situacao = 'novo' | 'jogando' | 'ganhou' | 'perdeu';

export type Campo = Formato & {
  /** Onde estão as minas. Vazio até a primeira casa ser aberta, para a primeira nunca explodir. */
  temMina: boolean[];
  /** Quantas minas em volta de cada casa. */
  emVolta: number[];
  casas: Casa[];
  situacao: Situacao;
  /** A casa que explodiu, quando perdeu. */
  explodiu: number | null;
};

export function novoCampo({ colunas, linhas, minas }: Formato): Campo {
  const casas = Array.from({ length: colunas * linhas }, (): Casa => 'fechada');
  return { colunas, linhas, minas, temMina: [], emVolta: [], casas, situacao: 'novo', explodiu: null };
}

/** As casas encostadas em `i`, incluindo as diagonais. */
export function vizinhas({ colunas, linhas }: Formato, i: number) {
  const c = i % colunas;
  const l = Math.floor(i / colunas);
  const saida: number[] = [];
  for (let dl = -1; dl <= 1; dl++)
    for (let dc = -1; dc <= 1; dc++) {
      const x = c + dc;
      const y = l + dl;
      if ((dl || dc) && x >= 0 && x < colunas && y >= 0 && y < linhas) saida.push(y * colunas + x);
    }
  return saida;
}

/** Esconde as minas longe da primeira casa e das vizinhas dela: a primeira jogada sempre abre um espaço. */
function esconder(campo: Campo, primeira: number, sortear: Sorteador): Campo {
  const livres = new Set([primeira, ...vizinhas(campo, primeira)]);
  const vagas = campo.casas.map((_, i) => i).filter((i) => !livres.has(i));
  const temMina = campo.casas.map(() => false);
  for (let n = 0; n < campo.minas; n++) temMina[vagas.splice(sortear(vagas.length), 1)[0]] = true;
  const emVolta = campo.casas.map((_, i) => vizinhas(campo, i).filter((v) => temMina[v]).length);
  return { ...campo, temMina, emVolta, situacao: 'jogando' };
}

export const acabou = (c: Campo) => c.situacao === 'ganhou' || c.situacao === 'perdeu';

/** Abre várias casas de uma vez, espalhando a partir das que não têm mina em volta. */
function limpar(campo: Campo, alvos: number[]): Campo {
  const explodiu = alvos.find((i) => campo.temMina[i]);
  const casas = [...campo.casas];
  if (explodiu !== undefined) {
    casas[explodiu] = 'aberta';
    return { ...campo, casas, situacao: 'perdeu', explodiu };
  }
  const fila = [...alvos];
  while (fila.length) {
    const i = fila.pop()!;
    if (casas[i] !== 'fechada') continue;
    casas[i] = 'aberta';
    if (campo.emVolta[i] === 0) fila.push(...vizinhas(campo, i));
  }
  const ganhou = casas.every((c, i) => c === 'aberta' || campo.temMina[i]);
  return { ...campo, casas, situacao: ganhou ? 'ganhou' : 'jogando' };
}

/** Abre uma casa. Casa com bandeira não abre, para um toque errado não explodir nada. */
export function abrir(campo: Campo, i: number, sortear: Sorteador = sorteadorSeguro): Campo {
  if (acabou(campo) || campo.casas[i] !== 'fechada') return campo;
  return limpar(campo.situacao === 'novo' ? esconder(campo, i, sortear) : campo, [i]);
}

/** Num número com todas as bandeiras em volta já postas, abre o resto da volta de uma vez. */
export function abrirEmVolta(campo: Campo, i: number): Campo {
  if (acabou(campo) || campo.casas[i] !== 'aberta' || !campo.emVolta[i]) return campo;
  const volta = vizinhas(campo, i);
  if (volta.filter((v) => campo.casas[v] === 'bandeira').length !== campo.emVolta[i]) return campo;
  const alvos = volta.filter((v) => campo.casas[v] === 'fechada');
  return alvos.length ? limpar(campo, alvos) : campo;
}

export function alternarBandeira(campo: Campo, i: number): Campo {
  if (acabou(campo) || campo.casas[i] === 'aberta') return campo;
  const casas = [...campo.casas];
  casas[i] = casas[i] === 'bandeira' ? 'fechada' : 'bandeira';
  return { ...campo, casas };
}

/** Até onde a partida foi: casas abertas, do total sem mina, e minas marcadas no lugar certo. */
export function progresso(campo: Campo) {
  const abertas = campo.casas.filter((c, i) => c === 'aberta' && !campo.temMina[i]).length;
  const achadas = campo.casas.filter((c, i) => c === 'bandeira' && campo.temMina[i]).length;
  return { abertas, total: campo.casas.length - campo.minas, achadas };
}

/** Minas que ainda faltam marcar. Fica negativo com bandeiras demais, como no original. */
export function faltamMarcar(campo: Campo) {
  return campo.minas - campo.casas.filter((c) => c === 'bandeira').length;
}
