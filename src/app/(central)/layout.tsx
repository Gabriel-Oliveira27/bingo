import { Cabecalho } from '@/components/cabecalho';
import { usuarioAtual } from '@/server/sessao';
import { ajustesDoSite } from '@/server/site';

/**
 * As telas da central (início, ranking, perfil, administração, arquivo e a do convidado) dividem a barra do topo. Ela fica
 * aqui, e não em cada página: quando a tela troca, a barra não se redesenha (a pílula da tela de agora desliza), e só o
 * conteúdo passa pelo esqueleto (o loading.tsx de cada tela) e entra. Quem pode ver cada tela continua sendo a página.
 */
export default async function LayoutCentral({ children }: { children: React.ReactNode }) {
  const [usuario, site] = await Promise.all([usuarioAtual(), ajustesDoSite()]);
  return (
    <>
      <Cabecalho site={site} usuario={usuario?.trocarSenha ? null : usuario} />
      {children}
    </>
  );
}
