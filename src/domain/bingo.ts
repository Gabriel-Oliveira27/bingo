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

/* ─────────────── Formas de ganhar ─────────────── */

export const PADROES = ['linha', 'coluna', 'diagonal', 'cantos', 'cheia'] as const;
export type Padrao = (typeof PADROES)[number];

export const NOME_PADRAO: Record<Padrao, string> = {
  linha: 'Linha',
  coluna: 'Coluna',
  diagonal: 'Diagonal',
  cantos: 'Quatro cantos',
  cheia: 'Cartela cheia',
};

const idx = (l: number, c: number) => l * 5 + c;

/** Grupos de índices da grade que completam cada padrão. */
export const GRUPOS: Record<Padrao, number[][]> = {
  linha: [0, 1, 2, 3, 4].map((l) => [0, 1, 2, 3, 4].map((c) => idx(l, c))),
  coluna: [0, 1, 2, 3, 4].map((c) => [0, 1, 2, 3, 4].map((l) => idx(l, c))),
  diagonal: [
    [0, 6, 12, 18, 24],
    [4, 8, 12, 16, 20],
  ],
  cantos: [[0, 4, 20, 24]],
  cheia: [Array.from({ length: 25 }, (_, i) => i)],
};

export function padroesValidos(lista: unknown): Padrao[] {
  if (!Array.isArray(lista)) return [];
  return PADROES.filter((p) => lista.includes(p));
}

export type ProgressoCartela = {
  /** Números da cartela que já saíram. */
  acertos: number;
  /** Números da cartela (24). */
  total: number;
  /** Quantos faltam para ganhar no padrão mais adiantado. */
  faltam: number;
  numerosFaltando: number[];
  ganhou: boolean;
  /** Ordem da bola em que completou; ordena os ganhadores. */
  ganhouNaBola: number | null;
  /** Padrão que completou (ou o mais adiantado, se ainda não ganhou). */
  padrao: Padrao;
  /** Índices da grade do grupo mais adiantado (para destacar na conferência). */
  grupo: number[];
};

/**
 * Avalia a cartela contra os números sorteados (mapa número → ordem em que saiu). A vitória é decidida pelo sorteio,
 * não pelas marcações do jogador: quem esquecer de marcar ganha do mesmo jeito.
 */
export function avaliarCartela(numeros: number[], ordemSorteio: Map<number, number>, padroes: Padrao[]): ProgressoCartela {
  const reais = numeros.filter(Boolean);
  const acertos = reais.filter((n) => ordemSorteio.has(n)).length;
  const usar = padroes.length ? padroes : (['cheia'] as Padrao[]);

  let melhor: { faltando: number[]; bola: number | null; padrao: Padrao; grupo: number[] } | null = null;
  for (const padrao of usar) {
    for (const grupo of GRUPOS[padrao]) {
      const nums = grupo.map((i) => numeros[i]).filter(Boolean);
      const faltando = nums.filter((n) => !ordemSorteio.has(n));
      const bola = faltando.length ? null : Math.max(...nums.map((n) => ordemSorteio.get(n)!));
      const ehMelhor =
        !melhor ||
        faltando.length < melhor.faltando.length ||
        (faltando.length === 0 && melhor.faltando.length === 0 && (bola ?? Infinity) < (melhor.bola ?? Infinity));
      if (ehMelhor) melhor = { faltando, bola, padrao, grupo };
    }
  }

  return {
    acertos,
    total: reais.length,
    faltam: melhor!.faltando.length,
    numerosFaltando: [...melhor!.faltando].sort((a, b) => a - b),
    ganhou: melhor!.faltando.length === 0,
    ganhouNaBola: melhor!.bola,
    padrao: melhor!.padrao,
    grupo: melhor!.grupo,
  };
}

type Classificavel = Pick<ProgressoCartela, 'ganhou' | 'ganhouNaBola' | 'faltam' | 'acertos'>;

/** Ordem do placar: ganhadores primeiro (quem completou antes), depois quem falta menos, depois mais acertos. */
export function compararPlacar(a: Classificavel, b: Classificavel) {
  if (a.ganhou !== b.ganhou) return a.ganhou ? -1 : 1;
  if (a.ganhou && b.ganhou) return (a.ganhouNaBola ?? 0) - (b.ganhouNaBola ?? 0);
  if (a.faltam !== b.faltam) return a.faltam - b.faltam;
  return b.acertos - a.acertos;
}

/**
 * Números da cartela que já saíram há tempo suficiente e o jogador ainda não marcou.
 * `liberadas` mapeia número → instante (ms) em que apareceu para os jogadores.
 */
export function semMarcar(numeros: number[], marcados: number[], liberadas: Map<number, number>, agora: number, folgaMs: number) {
  const m = new Set(marcados);
  return numeros.filter((n) => n && !m.has(n) && liberadas.has(n) && agora - liberadas.get(n)! >= folgaMs);
}
