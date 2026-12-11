import type { Metadata } from 'next';
import { carregarPaginaEvento } from '@/server/pagina-evento';
import { TelaSorteio } from './tela-sorteio';

export const metadata: Metadata = { title: 'Sorteador' };
export const dynamic = 'force-dynamic';

export default async function PaginaSorteio({ params }: { params: Promise<{ slug: string }> }) {
  const { evento } = await carregarPaginaEvento(params);
  return <TelaSorteio slug={evento.slug} nome={evento.nome} />;
}
