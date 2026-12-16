import type { Metadata } from 'next';
import { JOGOS } from '@/domain/catalogo';
import { PaginaJogo } from '../pagina-jogo';
import { TelaCampoMinado } from './tela-campo-minado';

export const metadata: Metadata = { title: JOGOS['campo-minado'].nome };
export const dynamic = 'force-dynamic';

export default function PaginaCampoMinado() {
  return (
    <PaginaJogo jogo="campo-minado">
      <TelaCampoMinado />
    </PaginaJogo>
  );
}
