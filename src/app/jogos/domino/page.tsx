import { SalaNova } from '@/app/sala/sala-nova';
import { usuarioAtual } from '@/server/sessao';
import { tituloDoJogo } from '@/server/site';
import { PaginaJogo } from '../pagina-jogo';

export const generateMetadata = () => tituloDoJogo('domino');
export const dynamic = 'force-dynamic';

export default async function PaginaDomino() {
  const usuario = await usuarioAtual();
  return (
    <PaginaJogo jogo="domino" rola>
      <SalaNova jogo="domino" nickSugerido={usuario?.nome.split(' ')[0] ?? ''} />
    </PaginaJogo>
  );
}
