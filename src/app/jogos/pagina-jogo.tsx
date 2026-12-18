import { redirect } from 'next/navigation';
import { Cabecalho } from '@/components/cabecalho';
import { usuarioOuConvidado } from '@/server/sessao';
import { ajustesDoSite } from '@/server/site';
import type { ChaveJogo } from '@/domain/catalogo';
import { jogosDoConvidado } from '@/domain/site';
import { JogadorDaVez } from './jogador-da-vez';

/**
 * A página de um jogo, com a mesma barra do resto do site. Desligado, volta ao início. Sem usuário, só abrem os jogos
 * liberados para convidados; os outros pedem para entrar. `rola`: uma página comum, e não um palco do tamanho da janela.
 */
export async function PaginaJogo({ jogo, rola = false, children }: { jogo: ChaveJogo; rola?: boolean; children: React.ReactNode }) {
  const [usuario, site] = await Promise.all([usuarioOuConvidado(), ajustesDoSite()]);
  if (!usuario && !jogosDoConvidado(site).includes(jogo)) redirect(`/entrar?volta=${encodeURIComponent(`/jogos/${jogo}`)}`);
  if (site.desligados.includes(jogo)) redirect('/');
  return (
    <div className="pagina-jogo no-vermelho" data-rola={rola}>
      <Cabecalho site={site} usuario={usuario} jogo={jogo} />
      <JogadorDaVez jogador={usuario ? { id: usuario.id, nome: usuario.nome } : null} />
      {children}
    </div>
  );
}
