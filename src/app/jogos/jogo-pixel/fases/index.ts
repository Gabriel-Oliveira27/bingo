import { cidade } from './cidade';
import { gelo } from './gelo';
import { marAberto } from './mar-aberto';
import { navio } from './navio';
import { plataforma } from './plataforma';
import type { Fase } from './tipos';
import { vulcao } from './vulcao';

/** Na ordem em que se joga. Para criar outra, copie um destes arquivos e acrescente aqui. */
export const FASES: Fase[] = [marAberto, cidade, plataforma, gelo, vulcao, navio];
