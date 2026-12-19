import { SalaNova } from '@/app/sala/sala-nova';
import { usuarioAtual } from '@/server/sessao';
import { tituloDoJogo } from '@/server/site';
import { PaginaJogo } from '../pagina-jogo';

export const generateMetadata = () => tituloDoJogo('pife');
export const dynamic = 'force-dynamic';

export default async function PaginaPife() {
  const usuario = await usuarioAtual();
  return (
    <PaginaJogo jogo="pife" rola>
      <SalaNova jogo="pife" nickSugerido={usuario?.nome.split(' ')[0] ?? ''} />
    </PaginaJogo>
  );
}
