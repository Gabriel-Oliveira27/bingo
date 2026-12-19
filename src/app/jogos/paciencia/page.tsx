import { tituloDoJogo } from '@/server/site';
import { PaginaJogo } from '../pagina-jogo';
import { TelaPaciencia } from './tela-paciencia';

export const generateMetadata = () => tituloDoJogo('paciencia');
export const dynamic = 'force-dynamic';

export default function PaginaPaciencia() {
  return (
    <PaginaJogo jogo="paciencia">
      <TelaPaciencia />
    </PaginaJogo>
  );
}
