import 'server-only';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { buscarEvento, registrarAcesso } from './eventos';
import { exigirUsuario } from './sessao';

/** Para as páginas de um evento: exige quem organiza e carrega o evento (404 se não existir). */
export async function carregarPaginaEvento(params: Promise<{ slug: string }>) {
  const usuario = await exigirUsuario('organizador');
  const evento = await buscarEvento((await params).slug);
  if (!evento) notFound();
  // O Next adianta páginas só por o link aparecer na tela; isso não é alguém abrindo o evento.
  if (!(await headers()).has('next-router-prefetch')) await registrarAcesso(evento);
  return { usuario, evento };
}
