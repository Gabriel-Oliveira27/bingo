import { SalaNova } from '@/app/sala/sala-nova';
import { usuarioAtual } from '@/server/sessao';
import { tituloDoJogo } from '@/server/site';
import { PaginaJogo } from '../pagina-jogo';

export const generateMetadata = () => tituloDoJogo('forca');
export const dynamic = 'force-dynamic';

export default async function PaginaForca() {
  const usuario = await usuarioAtual();
  return (
    <PaginaJogo jogo="forca" rola>
      <SalaNova jogo="forca" nickSugerido={usuario?.nome.split(' ')[0] ?? ''} />
    </PaginaJogo>
  );
}
