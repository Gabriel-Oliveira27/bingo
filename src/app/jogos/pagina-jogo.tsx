import { redirect } from 'next/navigation';
import { Cabecalho } from '@/components/cabecalho';
import { usuarioOuConvidado } from '@/server/sessao';
import { ajustesDoSite } from '@/server/site';
import type { ChaveJogo } from '@/domain/catalogo';
import { jogosDoConvidado } from '@/domain/site';

/**
 * A página de um jogo de uma pessoa só, com a mesma barra do resto do site. Desligado, volta ao início. Sem usuário, só
 * abrem os jogos liberados para convidados; os outros pedem para entrar.
 */
export async function PaginaJogo({ jogo, children }: { jogo: ChaveJogo; children: React.ReactNode }) {
  const [usuario, site] = await Promise.all([usuarioOuConvidado(), ajustesDoSite()]);
  if (!usuario && !jogosDoConvidado(site).includes(jogo)) redirect(`/entrar?volta=${encodeURIComponent(`/jogos/${jogo}`)}`);
  if (site.desligados.includes(jogo)) redirect('/');
  return (
    <div className="pagina-jogo no-vermelho">
      <Cabecalho site={site} usuario={usuario} jogo={jogo} />
      {children}
    </div>
  );
}
