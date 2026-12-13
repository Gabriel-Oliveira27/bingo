/** O que cada ação de rodada faz, para a confirmação no telão e na central usarem as mesmas palavras. */
export type AcaoRodada = 'nova-rodada' | 'encerrar' | 'reabrir';

export const CONFIRMAR: Record<AcaoRodada, { pergunta: string; botao: string }> = {
  'nova-rodada': {
    pergunta: 'As bolas voltam para o globo e as marcações recomeçam. As cartelas continuam as mesmas.',
    botao: 'Começar nova rodada',
  },
  encerrar: { pergunta: 'O sorteio para e ninguém mais pega cartela. Dá para reabrir depois.', botao: 'Encerrar evento' },
  reabrir: { pergunta: 'O sorteio volta de onde parou.', botao: 'Reabrir evento' },
};
