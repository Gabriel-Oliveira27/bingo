import type { Metadata } from 'next';
import { JOGOS } from '@/domain/catalogo';
import { PaginaJogo } from '../pagina-jogo';
import { TelaSpider } from './tela-spider';

export const metadata: Metadata = { title: JOGOS.spider.nome };
export const dynamic = 'force-dynamic';

export default function PaginaSpider() {
  return (
    <PaginaJogo jogo="spider">
      <TelaSpider />
    </PaginaJogo>
  );
}
