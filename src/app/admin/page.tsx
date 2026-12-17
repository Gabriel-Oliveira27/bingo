import type { Metadata } from 'next';
import { Cabecalho } from '@/components/cabecalho';
import { exigirUsuario } from '@/server/sessao';
import { ajustesDoSite } from '@/server/site';
import { listarUsuarios } from '@/server/usuarios';
import { AjustesDoSite } from './ajustes-do-site';
import { Usuarios } from './usuarios';

export const metadata: Metadata = { title: 'Administração' };
export const dynamic = 'force-dynamic';

export default async function PaginaAdmin() {
  const usuario = await exigirUsuario('admin');
  const [site, usuarios] = await Promise.all([ajustesDoSite(), listarUsuarios()]);
  return (
    <>
      <Cabecalho site={site} usuario={usuario} administrando />
      <main className="conteudo respiro">
        <h1 className="text-2xl font-extrabold text-azul">Administração</h1>
        <div className="mt-6 grid grid-cols-[minmax(0,1fr)] items-start gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,26rem)]">
          <Usuarios usuarios={usuarios} euId={usuario.id} agora={new Date().toISOString()} />
          <AjustesDoSite site={site} />
        </div>
      </main>
    </>
  );
}
