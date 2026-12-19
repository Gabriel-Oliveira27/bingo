import type { NomeIcone } from '@/components/icones';

/**
 * Os jogos da central. A chave é o endereço: /jogos/:chave. `aoVivo`: joga-se com mais gente, numa sala (/sala/:codigo). O
 * bingo fica à parte, em /bingo. O nome e o resumo são os de sempre: quem administra pode trocar os dois em
 * Administrar › Jogos (ver `nomeDe` e `resumoDe`, em site.ts).
 */
export const JOGOS = {
  domino: { nome: 'Dominó', icone: 'domino', aoVivo: true, resumo: 'De 2 a 4, sozinho ou em dupla. Chame a turma pelo link: é só pôr um nick.' },
  pife: { nome: 'Pife', icone: 'leque', aoVivo: true, resumo: 'Nove cartas, trincas e sequências: quem fechar primeiro bate. De 2 a 10 pessoas.' },
  forca: { nome: 'Forca', icone: 'forca', aoVivo: true, resumo: 'Uma palavra, um boneco e a turma inteira dizendo letra. De 2 a 10 pessoas.' },
  zas: { nome: 'Zás', icone: 'zas', aoVivo: true, resumo: 'Cor com cor, número com número, com bloqueio, inverte, +2 e +4. De 2 a 4 pessoas.' },
  'jogo-pixel': {
    nome: 'Jogo Pixel',
    icone: 'helicoptero',
    aoVivo: false,
    resumo: 'Resgate de helicóptero no meio da tempestade, em seis fases. Por Weslle Lacerda.',
  },
  'campo-minado': { nome: 'Campo minado', icone: 'bandeira', aoVivo: false, resumo: 'Abra o campo sem tocar nas minas.' },
  paciencia: { nome: 'Paciência', icone: 'baralho', aoVivo: false, resumo: 'O baralho de sempre, com o rei na poltrona.' },
  spider: { nome: 'Paciência Spider', icone: 'aranha', aoVivo: false, resumo: 'Dois baralhos e dez colunas, do rei ao ás. Com 1, 2 ou 4 naipes.' },
  'casa-cheia': { nome: 'Casa cheia', icone: 'poltrona', aoVivo: false, resumo: 'Junte produtos iguais até mobiliar a casa.' },
} as const satisfies Record<string, { nome: string; icone: NomeIcone; aoVivo: boolean; resumo: string }>;

export type ChaveJogo = keyof typeof JOGOS;
export const CHAVES_JOGOS = Object.keys(JOGOS) as ChaveJogo[];
export const ehJogo = (x: unknown): x is ChaveJogo => CHAVES_JOGOS.some((c) => c === x);
