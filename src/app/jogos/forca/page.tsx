import type { Metadata } from 'next';
import { SalaNova } from '@/app/sala/sala-nova';
import { JOGOS } from '@/domain/catalogo';
import { usuarioAtual } from '@/server/sessao';
import { PaginaJogo } from '../pagina-jogo';

export const metadata: Metadata = { title: JOGOS.forca.nome };
export const dynamic = 'force-dynamic';

export default async function PaginaForca() {
  const usuario = await usuarioAtual();
  return (
    <PaginaJogo jogo="forca" rola>
      <SalaNova jogo="forca" nickSugerido={usuario?.nome.split(' ')[0] ?? ''} />
    </PaginaJogo>
  );
}
