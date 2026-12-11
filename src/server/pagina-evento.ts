import 'server-only';
import { notFound } from 'next/navigation';
import { buscarEvento } from './eventos';
import { exigirUsuario } from './sessao';

/** Para as páginas de um evento: exige login e carrega o evento (404 se não existir). */
export async function carregarPaginaEvento(params: Promise<{ slug: string }>) {
  const usuario = await exigirUsuario();
  const evento = await buscarEvento((await params).slug);
  if (!evento) notFound();
  return { usuario, evento };
}
