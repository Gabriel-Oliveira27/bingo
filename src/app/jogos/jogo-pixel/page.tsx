import type { Metadata } from 'next';
import { JOGOS } from '@/domain/catalogo';
import { PaginaJogo } from '../pagina-jogo';
import { TelaJogoPixel } from './tela-jogo-pixel';

export const metadata: Metadata = { title: JOGOS['jogo-pixel'].nome };
export const dynamic = 'force-dynamic';

export default function PaginaJogoPixel() {
  return (
    <PaginaJogo jogo="jogo-pixel">
      <TelaJogoPixel />
    </PaginaJogo>
  );
}
