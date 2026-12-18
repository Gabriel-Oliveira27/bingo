import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Cabecalho } from '@/components/cabecalho';
import { carregarPaginaEvento } from '@/server/pagina-evento';
import { resumoParaConfigurar } from '@/server/eventos';
import { Configurador } from './configurador';

export const metadata: Metadata = { title: 'Configurar jogo' };
export const dynamic = 'force-dynamic';

export default async function PaginaConfigurar({ params }: { params: Promise<{ slug: string }> }) {
  const { usuario, evento, site } = await carregarPaginaEvento(params);
  const { config, cartelas, bolas } = await resumoParaConfigurar(evento);
  return (
    <>
      <Cabecalho site={site} usuario={usuario} evento={evento} atual="configurar" />
      <Suspense>
        <Configurador
          slug={evento.slug}
          inicial={config}
          cartelas={cartelas}
          bolas={bolas}
          rodada={evento.rodada}
          distribuindo={evento.inscricoesAbertas}
          encerrado={evento.encerrado}
        />
      </Suspense>
    </>
  );
}
