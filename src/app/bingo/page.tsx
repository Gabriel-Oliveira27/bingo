import type { Metadata } from 'next';
import { Cabecalho } from '@/components/cabecalho';
import { listarEventos } from '@/server/eventos';
import { exigirUsuario } from '@/server/sessao';
import { ajustesDoSite } from '@/server/site';
import { TelaBingo } from './tela-bingo';

export const metadata: Metadata = { title: 'Bingo' };
export const dynamic = 'force-dynamic';

export default async function PaginaBingo() {
  const usuario = await exigirUsuario('organizador');
  const [eventos, site] = await Promise.all([listarEventos(), ajustesDoSite()]);

  return (
    <>
      <Cabecalho site={site} usuario={usuario} jogo="bingo" />
      <TelaBingo
        eventos={eventos.map((e) => ({
          slug: e.slug,
          nome: e.nome,
          rodada: e.rodada,
          modo: e.modo,
          etapa: e.etapa,
          fechado: e.fechado,
          totalBolas: e.totalBolas,
          cartelas: e.cartelas,
          bolas: e.bolas,
        }))}
      />
    </>
  );
}
