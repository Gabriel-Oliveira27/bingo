import { tituloDoJogo } from '@/server/site';
import { PaginaJogo } from '../pagina-jogo';
import { TelaCampoMinado } from './tela-campo-minado';

export const generateMetadata = () => tituloDoJogo('campo-minado');
export const dynamic = 'force-dynamic';

export default function PaginaCampoMinado() {
  return (
    <PaginaJogo jogo="campo-minado">
      <TelaCampoMinado />
    </PaginaJogo>
  );
}
