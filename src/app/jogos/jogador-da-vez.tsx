'use client';

import type { Jogador } from '@/domain/placar';
import { definirJogador } from './partida';

/**
 * Diz aos jogos quem está jogando, para cada usuário ter os próprios recordes neste aparelho e as partidas no placar. Roda na
 * renderização, e não num efeito: os efeitos dos jogos, que leem o que está guardado, rodariam antes do dele.
 */
export function JogadorDaVez({ jogador }: { jogador: Jogador | null }) {
  if (typeof window !== 'undefined') definirJogador(jogador);
  return null;
}
