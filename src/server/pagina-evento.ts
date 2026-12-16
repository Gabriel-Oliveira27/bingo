import 'server-only';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { buscarEvento, registrarAcesso } from './eventos';
import { exigirUsuario } from './sessao';
import { ajustesDoSite } from './site';

/** Para as páginas de um evento: exige quem organiza e carrega o evento (404 se não existir) e os ajustes do site. */
export async function carregarPaginaEvento(params: Promise<{ slug: string }>) {
  const usuario = await exigirUsuario('organizador');
  const [evento, site] = await Promise.all([buscarEvento((await params).slug), ajustesDoSite()]);
  if (!evento) notFound();
  // O Next adianta páginas só por o link aparecer na tela; isso não é alguém abrindo o evento.
  if (!(await headers()).has('next-router-prefetch')) await registrarAcesso(evento);
  return { usuario, evento, site };
}
