import { cidade } from './cidade';
import { furacao } from './furacao';
import { gelo } from './gelo';
import { marAberto } from './mar-aberto';
import { navio } from './navio';
import { pantanal } from './pantanal';
import { plataforma } from './plataforma';
import { represa } from './represa';
import type { Fase } from './tipos';
import { vulcao } from './vulcao';

/** Na ordem em que se joga. Para criar outra, copie um destes arquivos e acrescente aqui. */
export const FASES: Fase[] = [marAberto, cidade, plataforma, gelo, vulcao, navio, represa, pantanal, furacao];
