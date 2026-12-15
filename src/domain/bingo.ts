/**
 * Regras do Bingo de Natal Zenir. A cartela segue o PDF: grade 5x5, uma faixa de números por coluna (B, I, N, G, O),
 * números de cada coluna em ordem crescente de cima para baixo e o centro livre com o símbolo da Zenir.
 * Com 50 bolas as faixas são de 10 em 10, como no PDF; com 75 são de 15 em 15; com 100, de 20 em 20.
 * TypeScript puro, sem banco.
 */

export const LETRAS = ['B', 'I', 'N', 'G', 'O'] as const;
/** Índice do centro na grade em ordem de linha. Guardado como 0. */
export const INDICE_LIVRE = 12;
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

/** Gera uma cartela nova. Retorna 25 números em ordem de linha, com 0 no centro. */
export function gerarCartela(total = MIN_BOLAS, sortear: Sorteador = sorteadorSeguro): number[] {
  const faixa = porColuna(total);
  const colunas = LETRAS.map((_, c) => {
    const nums = Array.from({ length: faixa }, (_, i) => c * faixa + i + 1);
    const escolhidos = escolher(nums, c === 2 ? 4 : 5, sortear).sort((a, b) => a - b);
    if (c === 2) escolhidos.splice(2, 0, 0);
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
