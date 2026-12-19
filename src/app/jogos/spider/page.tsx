import { tituloDoJogo } from '@/server/site';
import { PaginaJogo } from '../pagina-jogo';
import { TelaSpider } from './tela-spider';

export const generateMetadata = () => tituloDoJogo('spider');
export const dynamic = 'force-dynamic';

export default function PaginaSpider() {
  return (
    <PaginaJogo jogo="spider">
      <TelaSpider />
    </PaginaJogo>
  );
}
