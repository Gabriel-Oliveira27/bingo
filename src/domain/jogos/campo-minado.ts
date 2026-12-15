/**
 * Campo minado de Natal: enfeites de vidro escondidos na neve. Ganha quem limpa toda a neve que não tem enfeite.
 * TypeScript puro: cada jogada devolve um campo novo.
 */

import { sorteadorSeguro, type Sorteador } from '../bingo';

export const NIVEIS = ['facil', 'medio', 'dificil'] as const;
export type Nivel = (typeof NIVEIS)[number];
export const NOME_NIVEL: Record<Nivel, string> = { facil: 'Fácil', medio: 'Médio', dificil: 'Difícil' };

export type Formato = { colunas: number; linhas: number; enfeites: number };

/** Os tamanhos clássicos e, para o celular em pé, campos mais estreitos com quase a mesma proporção de enfeites. */
export const FORMATOS: Record<Nivel, { deitado: Formato; emPe: Formato }> = {
  facil: { deitado: { colunas: 9, linhas: 9, enfeites: 10 }, emPe: { colunas: 9, linhas: 9, enfeites: 10 } },
  medio: { deitado: { colunas: 16, linhas: 16, enfeites: 40 }, emPe: { colunas: 11, linhas: 18, enfeites: 31 } },
  dificil: { deitado: { colunas: 30, linhas: 16, enfeites: 99 }, emPe: { colunas: 13, linhas: 24, enfeites: 64 } },
};

export type Casa = 'neve' | 'bandeira' | 'aberta';
export type Situacao = 'novo' | 'jogando' | 'ganhou' | 'perdeu';

export type Campo = Formato & {
  /** Onde estão os enfeites. Vazio até a primeira casa ser aberta, para a primeira nunca quebrar nada. */
  comEnfeite: boolean[];
  /** Quantos enfeites em volta de cada casa. */
  emVolta: number[];
  casas: Casa[];
  situacao: Situacao;
  /** A casa que quebrou o enfeite, quando perdeu. */
  quebrou: number | null;
};

export function novoCampo({ colunas, linhas, enfeites }: Formato): Campo {
  const casas = Array.from({ length: colunas * linhas }, (): Casa => 'neve');
  return { colunas, linhas, enfeites, comEnfeite: [], emVolta: [], casas, situacao: 'novo', quebrou: null };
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

/** Esconde os enfeites longe da primeira casa e das vizinhas dela: a primeira jogada sempre abre um espaço. */
function esconder(campo: Campo, primeira: number, sortear: Sorteador): Campo {
  const livres = new Set([primeira, ...vizinhas(campo, primeira)]);
  const vagas = campo.casas.map((_, i) => i).filter((i) => !livres.has(i));
  const comEnfeite = campo.casas.map(() => false);
  for (let n = 0; n < campo.enfeites; n++) comEnfeite[vagas.splice(sortear(vagas.length), 1)[0]] = true;
  const emVolta = campo.casas.map((_, i) => vizinhas(campo, i).filter((v) => comEnfeite[v]).length);
  return { ...campo, comEnfeite, emVolta, situacao: 'jogando' };
}

export const acabou = (c: Campo) => c.situacao === 'ganhou' || c.situacao === 'perdeu';

/** Abre várias casas de uma vez, espalhando a partir das que não têm enfeite em volta. */
function limpar(campo: Campo, alvos: number[]): Campo {
  const quebrou = alvos.find((i) => campo.comEnfeite[i]);
  const casas = [...campo.casas];
  if (quebrou !== undefined) {
    casas[quebrou] = 'aberta';
    return { ...campo, casas, situacao: 'perdeu', quebrou };
  }
  const fila = [...alvos];
  while (fila.length) {
    const i = fila.pop()!;
    if (casas[i] !== 'neve') continue;
    casas[i] = 'aberta';
    if (campo.emVolta[i] === 0) fila.push(...vizinhas(campo, i));
  }
  const ganhou = casas.every((c, i) => c === 'aberta' || campo.comEnfeite[i]);
  return { ...campo, casas, situacao: ganhou ? 'ganhou' : 'jogando' };
}

/** Abre uma casa. Casa com bandeira não abre, para um toque errado não quebrar nada. */
export function abrir(campo: Campo, i: number, sortear: Sorteador = sorteadorSeguro): Campo {
  if (acabou(campo) || campo.casas[i] !== 'neve') return campo;
  return limpar(campo.situacao === 'novo' ? esconder(campo, i, sortear) : campo, [i]);
}

/** Num número com todas as bandeiras em volta já postas, abre o resto da volta de uma vez. */
export function abrirEmVolta(campo: Campo, i: number): Campo {
  if (acabou(campo) || campo.casas[i] !== 'aberta' || !campo.emVolta[i]) return campo;
  const volta = vizinhas(campo, i);
  if (volta.filter((v) => campo.casas[v] === 'bandeira').length !== campo.emVolta[i]) return campo;
  const alvos = volta.filter((v) => campo.casas[v] === 'neve');
  return alvos.length ? limpar(campo, alvos) : campo;
}

export function alternarBandeira(campo: Campo, i: number): Campo {
  if (acabou(campo) || campo.casas[i] === 'aberta') return campo;
  const casas = [...campo.casas];
  casas[i] = casas[i] === 'bandeira' ? 'neve' : 'bandeira';
  return { ...campo, casas };
}

/** Até onde a partida foi: casas limpas, do total sem enfeite, e enfeites marcados no lugar certo. */
export function progresso(campo: Campo) {
  const limpas = campo.casas.filter((c, i) => c === 'aberta' && !campo.comEnfeite[i]).length;
  const achados = campo.casas.filter((c, i) => c === 'bandeira' && campo.comEnfeite[i]).length;
  return { limpas, total: campo.casas.length - campo.enfeites, achados };
}

/** Enfeites que ainda faltam marcar. Fica negativo com bandeiras demais, como no original. */
export function faltamMarcar(campo: Campo) {
  return campo.enfeites - campo.casas.filter((c) => c === 'bandeira').length;
}
