import { tituloDoJogo } from '@/server/site';
import { PaginaJogo } from '../pagina-jogo';
import { TelaCasaCheia } from './tela-casa-cheia';

export const generateMetadata = () => tituloDoJogo('casa-cheia');
export const dynamic = 'force-dynamic';

export default function PaginaCasaCheia() {
  return (
    <PaginaJogo jogo="casa-cheia">
      <TelaCasaCheia />
    </PaginaJogo>
  );
}
