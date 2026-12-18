import { exigirUsuario } from '@/server/sessao';
import { TopoAdmin } from './abas';

/** O título e as abas da administração ficam aqui: na troca de aba, só o conteúdo passa pelo esqueleto. */
export default async function LayoutAdmin({ children }: { children: React.ReactNode }) {
  await exigirUsuario('admin');
  return (
    <main className="conteudo respiro">
      <TopoAdmin />
      {children}
    </main>
  );
}
