import { SalaNova } from '@/app/sala/sala-nova';
import { usuarioAtual } from '@/server/sessao';
import { tituloDoJogo } from '@/server/site';
import { PaginaJogo } from '../pagina-jogo';

export const generateMetadata = () => tituloDoJogo('zas');
export const dynamic = 'force-dynamic';

export default async function PaginaZas() {
  const usuario = await usuarioAtual();
  return (
    <PaginaJogo jogo="zas" rola>
      <SalaNova jogo="zas" nickSugerido={usuario?.nome.split(' ')[0] ?? ''} />
    </PaginaJogo>
  );
}
