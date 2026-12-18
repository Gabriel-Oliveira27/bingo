import type { Metadata } from 'next';
import { exigirUsuario } from '@/server/sessao';
import { ajustesDoSite } from '@/server/site';
import { AjustesDoSite } from '../ajustes-do-site';
import { TelaInicial } from './tela-inicial';

export const metadata: Metadata = { title: 'Tela inicial • Administração' };
export const dynamic = 'force-dynamic';

export default async function PaginaTelaInicial() {
  await exigirUsuario('admin');
  const site = await ajustesDoSite();
  return (
    <>
      <div className="entrar-tela mt-6 grid grid-cols-[minmax(0,1fr)] items-start gap-x-12 gap-y-10 xl:grid-cols-[minmax(0,1fr)_minmax(18rem,22rem)]">
          <TelaInicial site={site} />
          <aside className="xl:sticky xl:top-6">
            <AjustesDoSite site={site} />
          </aside>
      </div>
    </>
  );
}
