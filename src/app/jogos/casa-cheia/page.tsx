import type { Metadata } from 'next';
import { JOGOS } from '@/domain/catalogo';
import { PaginaJogo } from '../pagina-jogo';
import { TelaCasaCheia } from './tela-casa-cheia';

export const metadata: Metadata = { title: JOGOS['casa-cheia'].nome };
export const dynamic = 'force-dynamic';

export default function PaginaCasaCheia() {
  return (
    <PaginaJogo jogo="casa-cheia">
      <TelaCasaCheia />
    </PaginaJogo>
  );
}
