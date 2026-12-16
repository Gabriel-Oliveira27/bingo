/**
 * O que cada ação faz, para a confirmação no telão e na central usarem as mesmas palavras. A nova rodada tem a sua
 * própria janela (`nova-rodada.tsx`).
 */
export type AcaoRodada = 'encerrar' | 'reabrir';

export const CONFIRMAR: Record<AcaoRodada, { pergunta: string; botao: string }> = {

  encerrar: { pergunta: 'O sorteio para e ninguém mais pega cartela. Dá para reabrir depois.', botao: 'Encerrar evento' },
  reabrir: { pergunta: 'O sorteio volta de onde parou.', botao: 'Reabrir evento' },
};
