import type { Metadata } from 'next';
import { exigirUsuario } from '@/server/sessao';
import { ajustesDoSite } from '@/server/site';
import { Jogos } from './jogos';

export const metadata: Metadata = { title: 'Jogos • Administração' };
export const dynamic = 'force-dynamic';

export default async function PaginaJogos() {
  await exigirUsuario('admin');
  return (
    <div className="entrar-tela mt-6">
      <Jogos site={await ajustesDoSite()} />
    </div>
  );
}
