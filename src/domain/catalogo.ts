import type { NomeIcone } from '@/components/icones';

/** Os jogos de uma pessoa só. A chave é o endereço: /jogos/:chave. O bingo fica à parte, em /bingo. */
export const JOGOS = {
  'jogo-pixel': { nome: 'Jogo Pixel', icone: 'helicoptero' },
  'campo-minado': { nome: 'Campo minado', icone: 'bandeira' },
  paciencia: { nome: 'Paciência', icone: 'baralho' },
  'casa-cheia': { nome: 'Casa cheia', icone: 'poltrona' },
} as const satisfies Record<string, { nome: string; icone: NomeIcone }>;

export type ChaveJogo = keyof typeof JOGOS;
export const CHAVES_JOGOS = Object.keys(JOGOS) as ChaveJogo[];
export const ehJogo = (x: unknown): x is ChaveJogo => CHAVES_JOGOS.some((c) => c === x);
