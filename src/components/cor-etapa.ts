import type { Etapa } from '@/domain/jogo';

/** A bolinha ao lado do nome da etapa de um evento. */
export const COR_ETAPA: Record<Etapa, string> = {
  'nao-iniciado': 'bg-azul-borda',
  distribuindo: 'bg-ouro',
  pronto: 'bg-azul',
  sorteando: 'bg-vermelho',
  encerrado: 'bg-azul-borda/50',
};
