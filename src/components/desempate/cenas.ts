import { type Jogo, nomesCurtos } from '@/domain/desempate';
import type { Cena, Elenco } from './cena';
import { corrida } from './corrida';
import { lista } from './lista';
import { pote } from './pote';
import { roleta } from './roleta';

const MONTAR: Record<Jogo, (e: Elenco) => Cena> = { corrida, roleta, lista, pote };

/** A brincadeira pronta para desenhar, com os nomes encurtados para caber. */
export const montarCena = (jogo: Jogo, nomes: string[], ganhador: number, semente: number) =>
  MONTAR[jogo]({ nomes: nomesCurtos(nomes), ganhador, semente });
