import { redirect } from 'next/navigation';
import { Cabecalho } from '@/components/cabecalho';
import { exigirUsuario } from '@/server/sessao';
import { ajustesDoSite } from '@/server/site';
import type { ChaveJogo } from '@/domain/catalogo';

/** A página de um jogo de uma pessoa só: o mesmo login e a mesma barra do resto do site. Desligado, volta ao início. */
export async function PaginaJogo({ jogo, children }: { jogo: ChaveJogo; children: React.ReactNode }) {
  const [usuario, site] = await Promise.all([exigirUsuario(), ajustesDoSite()]);
  if (site.desligados.includes(jogo)) redirect('/');
  return (
    <div className="pagina-jogo no-vermelho">
      <Cabecalho usuario={usuario} jogo={jogo} />
      {children}
    </div>
  );
}
