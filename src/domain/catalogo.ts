import type { NomeIcone } from '@/components/icones';

/**
 * Os jogos da central. A chave é o endereço: /jogos/:chave. `aoVivo`: joga-se com mais gente, numa sala (/sala/:codigo). O
 * bingo fica à parte, em /bingo.
 */
export const JOGOS = {
  domino: { nome: 'Dominó', icone: 'domino', aoVivo: true },
  pife: { nome: 'Pife', icone: 'leque', aoVivo: true },
  forca: { nome: 'Forca', icone: 'forca', aoVivo: true },
  'jogo-pixel': { nome: 'Jogo Pixel', icone: 'helicoptero', aoVivo: false },
  'campo-minado': { nome: 'Campo minado', icone: 'bandeira', aoVivo: false },
  paciencia: { nome: 'Paciência', icone: 'baralho', aoVivo: false },
  spider: { nome: 'Paciência Spider', icone: 'aranha', aoVivo: false },
  'casa-cheia': { nome: 'Casa cheia', icone: 'poltrona', aoVivo: false },
} as const satisfies Record<string, { nome: string; icone: NomeIcone; aoVivo: boolean }>;

export type ChaveJogo = keyof typeof JOGOS;
export const CHAVES_JOGOS = Object.keys(JOGOS) as ChaveJogo[];
export const ehJogo = (x: unknown): x is ChaveJogo => CHAVES_JOGOS.some((c) => c === x);
