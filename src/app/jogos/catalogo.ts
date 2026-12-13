import type { NomeIcone } from '@/components/icones';

/** Os jogos de passar o tempo. A chave é o endereço (/jogos/:chave) e também o título em src/components/titulo.tsx. */
export const JOGOS = {
  'campo-minado': { nome: 'Campo minado', icone: 'bandeira' },
  paciencia: { nome: 'Paciência', icone: 'baralho' },
  'casa-cheia': { nome: 'Casa cheia', icone: 'inicio' },
} as const satisfies Record<string, { nome: string; icone: NomeIcone }>;

export type ChaveJogo = keyof typeof JOGOS;
export const CHAVES_JOGOS = Object.keys(JOGOS) as ChaveJogo[];
