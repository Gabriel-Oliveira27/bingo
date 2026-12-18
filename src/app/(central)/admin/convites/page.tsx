import type { Metadata } from 'next';
import { listarConvites } from '@/server/convites';
import { exigirUsuario } from '@/server/sessao';
import { Convites } from './convites';

export const metadata: Metadata = { title: 'Convites • Administração' };
export const dynamic = 'force-dynamic';

export default async function PaginaConvites() {
  await exigirUsuario('admin');
  const convites = await listarConvites();
  return (
    <>
      <div className="entrar-tela">
        <Convites convites={convites} agora={new Date().toISOString()} />
      </div>
    </>
  );
}
