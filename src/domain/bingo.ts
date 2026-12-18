/**
 * Regras do bingo. A cartela segue o PDF: grade 5x5, uma faixa de números por coluna (B, I, N, G, O),
 * números de cada coluna em ordem crescente de cima para baixo e, no centro, o que o organizador escolheu (ver Centro).
 * Com 50 bolas as faixas são de 10 em 10, como no PDF; com 75 são de 15 em 15; com 100, de 20 em 20.
 * TypeScript puro, sem banco.
 */

import { AVATARES, type Avatar, ehAvatar, NOME_AVATAR } from './avatares';

export const LETRAS = ['B', 'I', 'N', 'G', 'O'] as const;
/** Índice do centro na grade em ordem de linha. Quando é a casa livre, guardado como 0. */
export const INDICE_LIVRE = 12;

/**
 * O que vai no centro da cartela, escolhido antes do bingo. O símbolo da Zenir, um avatar ou nada: o centro é a casa
 * livre, que já vale como marcada. 'numero': o centro é um número como os outros, que precisa sair no globo.
 * Gravado como texto: 'simbolo', 'branco', 'numero' ou 'avatar:<chave do avatar>'.
 */
export type Centro = 'simbolo' | 'branco' | 'numero' | `avatar:${Avatar}`;
export const CENTRO_PADRAO: Centro = 'simbolo';
/** O avatar que aparece primeiro ao escolher "avatar". */
export const AVATAR_DO_CENTRO: Avatar = AVATARES[0];

export const avatarDoCentro = (c: Centro): Avatar | null => (c.startsWith('avatar:') ? (c.slice(7) as Avatar) : null);
export const ehCentro = (x: unknown): x is Centro =>
  x === 'simbolo' || x === 'branco' || x === 'numero' || (typeof x === 'string' && x.startsWith('avatar:') && ehAvatar(x.slice(7)));
/** O que está gravado no evento; texto desconhecido vira o padrão. */
export const lerCentro = (x: unknown): Centro => (ehCentro(x) ? x : CENTRO_PADRAO);
/** Se o centro é a casa livre (ou um número a sortear). */
export const centroLivre = (c: Centro) => c !== 'numero';

/** Para o registro e a revisão da configuração. */
export function nomeDoCentro(c: Centro) {
  const avatar = avatarDoCentro(c);
  if (avatar) return `avatar (${NOME_AVATAR[avatar]})`;
  return { simbolo: 'símbolo da Zenir', branco: 'em branco', numero: 'número' }[c as 'simbolo' | 'branco' | 'numero'];
}
export const MIN_BOLAS = 50;
export const MAX_BOLAS = 100;

/** Total de bolas válido: entre 50 e 100, múltiplo de 5 (cada coluna tem a mesma faixa). */
export function totalValido(total: number) {
  return Number.isInteger(total) && total >= MIN_BOLAS && total <= MAX_BOLAS && total % 5 === 0;
}

export function porColuna(total: number) {
  return total / 5;
}

/** Letra da coluna de um número. */
export function letraDo(numero: number, total = MIN_BOLAS) {
  return LETRAS[Math.min(4, Math.floor((numero - 1) / porColuna(total)))];
}

export type Sorteador = (limite: number) => number;

/** Inteiro aleatório em [0, limite) com crypto, para o sorteio não ser previsível. */
export const sorteadorSeguro: Sorteador = (limite) => {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0] % limite;
};

function escolher(de: number[], quantos: number, sortear: Sorteador) {
  const restantes = [...de];
  const saida: number[] = [];
  for (let i = 0; i < quantos; i++) saida.push(restantes.splice(sortear(restantes.length), 1)[0]);
  return saida;
}

/**
 * Gera uma cartela nova. Retorna 25 números em ordem de linha: com o centro livre, 0 no centro; sem ele, a coluna N
 * tem cinco números como as outras.
 */
export function gerarCartela(total = MIN_BOLAS, sortear: Sorteador = sorteadorSeguro, livre = true): number[] {
  const faixa = porColuna(total);
  const colunas = LETRAS.map((_, c) => {
    const nums = Array.from({ length: faixa }, (_, i) => c * faixa + i + 1);
    const vazio = livre && c === 2;
    const escolhidos = escolher(nums, vazio ? 4 : 5, sortear).sort((a, b) => a - b);
    if (vazio) escolhidos.splice(2, 0, 0);
    return escolhidos;
  });
  const grade: number[] = [];
  for (let l = 0; l < 5; l++) for (let c = 0; c < 5; c++) grade.push(colunas[c][l]);
  return grade;
}

/** Chave que identifica a cartela pelos números (sem ordem): duas cartelas iguais têm a mesma assinatura. */
export function assinaturaCartela(numeros: number[]) {
  return numeros.filter(Boolean).sort((a, b) => a - b).join('-');
}

/** Sorteia um número que ainda não saiu. `null` quando todas as bolas já saíram. */
export function sortearNumero(jaSorteados: Iterable<number>, total = MIN_BOLAS, sortear: Sorteador = sorteadorSeguro) {
  const saiu = new Set(jaSorteados);
  const restantes = Array.from({ length: total }, (_, i) => i + 1).filter((n) => !saiu.has(n));
  if (!restantes.length) return null;
  return restantes[sortear(restantes.length)];
}

/**
 * Números da cartela que já saíram há tempo suficiente e o jogador ainda não marcou.
 * `liberadas` mapeia número → instante (ms) em que apareceu para os jogadores.
 */
export function semMarcar(numeros: number[], marcados: number[], liberadas: Map<number, number>, agora: number, folgaMs: number) {
  const m = new Set(marcados);
  return numeros.filter((n) => n && !m.has(n) && liberadas.has(n) && agora - liberadas.get(n)! >= folgaMs);
}
