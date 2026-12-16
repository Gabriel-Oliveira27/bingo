/**
 * O desempate no telão: duas ou mais pessoas fecharam o mesmo prêmio na mesma bola e uma brincadeira mostra quem leva.
 * Quem decide é o servidor, com um sorteio de verdade na hora do clique; a brincadeira encena esse resultado. TypeScript
 * puro, sem banco.
 */

export const JOGOS = ['corrida', 'roleta', 'lista', 'pote'] as const;
export type Jogo = (typeof JOGOS)[number];

export const NOME_JOGO: Record<Jogo, string> = {
  corrida: 'Corrida de bolinhas',
  roleta: 'Roleta',
  lista: 'Lista de nomes',
  pote: 'Pote de bolinhas',
};
export const EXPLICA_JOGO: Record<Jogo, string> = {
  corrida: 'Caem juntas pelos obstáculos. Leva quem chegar embaixo primeiro.',
  roleta: 'Uma pizza com os nomes gira até parar em um.',
  lista: 'Os nomes descem depressa e vão parando até sobrar um.',
  pote: 'Cada nome numa bolinha. O pote chacoalha e sai uma.',
};
/** Para o meio de uma frase: "ganhou na roleta". */
export const COMO_GANHOU: Record<Jogo, string> = {
  corrida: 'na corrida de bolinhas',
  roleta: 'na roleta',
  lista: 'na lista de nomes',
  pote: 'no pote de bolinhas',
};

export const jogoValido = (j: unknown): Jogo | null => JOGOS.find((x) => x === j) ?? null;

/** Antes de soltar as bolinhas da corrida: 3, 2, 1. */
export const CONTAGEM_MS = 3000;
/** O mais demorada que a corrida pode ser, da largada à primeira bolinha embaixo. */
export const CORRIDA_MAX_MS = 4000;
/** Do clique até dar para saber quem levou, no pior caso. */
export const DURACAO_MS: Record<Jogo, number> = {
  corrida: CONTAGEM_MS + CORRIDA_MAX_MS,
  roleta: 5600,
  lista: 5200,
  pote: 7200,
};
/** Quanto tempo o nome de quem levou fica na tela antes da festa do prêmio. */
export const MOSTRA_MS = 1800;
/** Os celulares e a central só ficam sabendo depois que o telão mostrou, com uma folga para a rede. */
export const reveladoDepoisDe = (jogo: Jogo) => DURACAO_MS[jogo] + 600;

/** Quantas pessoas cabem num desempate escrito à mão (cartelas impressas). */
export const MAX_NO_PAPEL = 12;

export type Participante = { id: string; nome: string };

/** Números de 0 a 1, sempre os mesmos para a mesma semente: dois telões abertos mostram a mesma corrida. */
export function aleatorioCom(semente: number) {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function embaralhar<T>(lista: readonly T[], aleatorio: () => number): T[] {
  const r = [...lista];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(aleatorio() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

/**
 * Nomes que cabem numa bolinha: só o primeiro, e mais um pedaço de quem tem xará ("Ana S.", "Ana P."). Se ainda assim
 * ficarem iguais, vai um número.
 */
export function nomesCurtos(nomes: string[]): string[] {
  const partes = nomes.map((n) => n.trim().split(/\s+/));
  const igual = (a: string, b: string) => a.toLocaleLowerCase('pt-BR') === b.toLocaleLowerCase('pt-BR');
  const repete = (lista: string[], i: number) => lista.some((x, j) => j !== i && igual(x, lista[i]));
  const primeiros = partes.map((p) => p[0]);
  const comInicial = partes.map((p, i) => (repete(primeiros, i) && p.length > 1 ? `${p[0]} ${Array.from(p.at(-1)!)[0]}.` : p[0]));
  return comInicial.map((n, i) => (repete(comInicial, i) ? `${n} ${comInicial.slice(0, i + 1).filter((x) => igual(x, n)).length}` : n));
}
