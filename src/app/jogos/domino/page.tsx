import type { Metadata } from 'next';
import { SalaNova } from '@/app/sala/sala-nova';
import { JOGOS } from '@/domain/catalogo';
import { usuarioAtual } from '@/server/sessao';
import { PaginaJogo } from '../pagina-jogo';

export const metadata: Metadata = { title: JOGOS.domino.nome };
export const dynamic = 'force-dynamic';

export default async function PaginaDomino() {
  const usuario = await usuarioAtual();
  return (
    <PaginaJogo jogo="domino" rola>
      <SalaNova jogo="domino" nickSugerido={usuario?.nome.split(' ')[0] ?? ''} />
    </PaginaJogo>
  );
}
