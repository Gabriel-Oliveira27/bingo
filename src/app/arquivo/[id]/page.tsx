import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Cabecalho } from '@/components/cabecalho';
import { grupoValido } from '@/domain/registros';
import { eventoDoArquivo, rodadaDoArquivo } from '@/server/arquivo';
import { lerRegistros } from '@/server/registros';
import { exigirUsuario } from '@/server/sessao';
import { ajustesDoSite } from '@/server/site';
import { type Busca, TelaRodada } from './tela-rodada';

export const metadata: Metadata = { title: 'Arquivo' };
export const dynamic = 'force-dynamic';

const POR_PAGINA = 100;
const inteiro = (v: string | undefined) => (v && /^\d{1,6}$/.test(v) ? Number(v) : null);

/** Um evento no arquivo, uma rodada por vez. */
export default async function PaginaRodada({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Busca> }) {
  const usuario = await exigirUsuario('organizador');
  const [evento, site] = await Promise.all([eventoDoArquivo((await params).id, usuario), ajustesDoSite()]);
  if (!evento) notFound();
  const busca = await searchParams;
  const guardada = await rodadaDoArquivo(evento, inteiro(busca.rodada) ?? evento.rodada);
  if (!guardada) notFound();

  const codigo = guardada.partida.cartelas.find((c) => c.codigo === inteiro(busca.cartela))?.codigo ?? null;
  const grupo = grupoValido(busca.grupo);
  const pagina = Math.max(1, inteiro(busca.pagina) ?? 1);
  const { linhas, total } = await lerRegistros(evento.id, { rodada: guardada.rodada, grupo, cartela: codigo ?? undefined }, pagina, POR_PAGINA);

  const { id, nome, rodada, criadoEm, excluidoEm, encerrado } = evento;
  return (
    <>
      <Cabecalho site={site} usuario={usuario} atual="arquivo" />
      <TelaRodada
        {...guardada}
        {...{ codigo, grupo, linhas, total, pagina }}
        evento={{ id, nome, rodada, criadoEm, excluidoEm, encerrado }}
        paginas={Math.max(1, Math.ceil(total / POR_PAGINA))}
      />
    </>
  );
}
