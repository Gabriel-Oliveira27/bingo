import type { Metadata } from 'next';
import { Icone } from '@/components/icones';
import { RodapeZenir } from '@/components/marca';
import { exigirUsuario } from '@/server/sessao';
import { avataresDeTodos } from '@/server/usuarios';
import { TelaRanking } from './tela-ranking';

export const metadata: Metadata = { title: 'Ranking' };
export const dynamic = 'force-dynamic';

/** Os recordes de cada jogo e as partidas de cada um. Por enquanto, só as jogadas neste aparelho. */
export default async function PaginaRanking() {
  const usuario = await exigirUsuario();
  const avatares = await avataresDeTodos();
  return (
    <>
      <main className="conteudo pagina entrar-tela">
        <h1 className="flex items-center gap-3 text-3xl font-extrabold text-azul">
          <Icone nome="trofeu" className="size-8" />
          Ranking
        </h1>
        <TelaRanking eu={{ id: usuario.id, nome: usuario.nome }} avatares={avatares} />
        <RodapeZenir />
      </main>
    </>
  );
}
