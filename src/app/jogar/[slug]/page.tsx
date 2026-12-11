import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { buscarEvento } from '@/server/eventos';
import { TelaJogador } from './tela-jogador';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const evento = await buscarEvento((await params).slug);
  return { title: evento ? evento.nome : 'Bingo' };
}

export default async function PaginaJogar({ params }: { params: Promise<{ slug: string }> }) {
  const evento = await buscarEvento((await params).slug);
  if (!evento) notFound();
  return <TelaJogador slug={evento.slug} />;
}
