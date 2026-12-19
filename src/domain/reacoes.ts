/**
 * O que dá para mandar para a mesa numa sala ao vivo: uma carinha (o desenho fica em src/components/reacoes.tsx) ou uma
 * palavra. Aparece em cima de quem mandou, para todo mundo, por uns segundos.
 */

export const CARAS = {
  festa: 'Festa',
  rindo: 'Rindo',
  amei: 'Amei',
  surpresa: 'Surpresa',
  triste: 'Triste',
  chorando: 'Chorando',
} as const;

export const PALAVRAS = {
  boa: 'Boa!',
  uau: 'Uau!',
  nossa: 'Nossa!',
  eita: 'Eita!',
  ufa: 'Ufa!',
  vixe: 'Vixe!',
  aff: 'Aff!',
  'que-pena': 'Que pena!',
} as const;

export type Cara = keyof typeof CARAS;
export type Palavra = keyof typeof PALAVRAS;
export type ChaveReacao = Cara | Palavra;

export const ehCara = (x: unknown): x is Cara => typeof x === 'string' && Object.hasOwn(CARAS, x);
export const ehPalavra = (x: unknown): x is Palavra => typeof x === 'string' && Object.hasOwn(PALAVRAS, x);
export const ehReacao = (x: unknown): x is ChaveReacao => ehCara(x) || ehPalavra(x);

/** O nome da reação para o leitor de tela, ou a própria palavra. */
export const nomeDaReacao = (r: ChaveReacao) => (ehCara(r) ? CARAS[r] : PALAVRAS[r]);
