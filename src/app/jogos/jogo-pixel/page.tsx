import { tituloDoJogo } from '@/server/site';
import { PaginaJogo } from '../pagina-jogo';
import { TelaJogoPixel } from './tela-jogo-pixel';

export const generateMetadata = () => tituloDoJogo('jogo-pixel');
export const dynamic = 'force-dynamic';

export default function PaginaJogoPixel() {
  return (
    <PaginaJogo jogo="jogo-pixel">
      <TelaJogoPixel />
    </PaginaJogo>
  );
}
