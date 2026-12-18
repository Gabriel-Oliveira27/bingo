import type { Metadata } from 'next';
import { exigirUsuario } from '@/server/sessao';
import { listarUsuarios } from '@/server/usuarios';
import { Usuarios } from './usuarios';

export const metadata: Metadata = { title: 'Administração' };
export const dynamic = 'force-dynamic';

export default async function PaginaAdmin() {
  const usuario = await exigirUsuario('admin');
  const usuarios = await listarUsuarios();
  return (
    <>
      <div className="entrar-tela mt-6 max-w-5xl">
          <Usuarios usuarios={usuarios} euId={usuario.id} agora={new Date().toISOString()} />
      </div>
    </>
  );
}
