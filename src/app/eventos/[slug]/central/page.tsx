import type { Metadata } from 'next';
import { Cabecalho } from '@/components/cabecalho';
import { podeAuditar } from '@/domain/papeis';
import { carregarPaginaEvento } from '@/server/pagina-evento';
import { TelaCentral } from './tela-central';

export const metadata: Metadata = { title: 'Central' };
export const dynamic = 'force-dynamic';

export default async function PaginaCentral({ params }: { params: Promise<{ slug: string }> }) {
  const { usuario, evento, site } = await carregarPaginaEvento(params);
  return (
    <>
      <Cabecalho site={site} usuario={usuario} evento={evento} atual="central" />
      <TelaCentral slug={evento.slug} auditar={podeAuditar(usuario, evento.criadoPor)} />
    </>
  );
}
