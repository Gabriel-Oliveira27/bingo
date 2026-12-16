import type { Metadata } from 'next';
import { JOGOS } from '@/domain/catalogo';
import { PaginaJogo } from '../pagina-jogo';
import { TelaPaciencia } from './tela-paciencia';

export const metadata: Metadata = { title: JOGOS.paciencia.nome };
export const dynamic = 'force-dynamic';

export default function PaginaPaciencia() {
  return (
    <PaginaJogo jogo="paciencia">
      <TelaPaciencia />
    </PaginaJogo>
  );
}
