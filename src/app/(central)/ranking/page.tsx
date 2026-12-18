import type { Metadata } from 'next';
import { Icone } from '@/components/icones';
import { RodapeZenir } from '@/components/marca';
import { resumosDoPlacar, ultimasPartidas } from '@/server/placar';
import { exigirUsuario } from '@/server/sessao';
import { avataresDeTodos } from '@/server/usuarios';
import { TelaRanking } from './tela-ranking';

export const metadata: Metadata = { title: 'Ranking' };
export const dynamic = 'force-dynamic';

/** Os recordes de cada jogo, de todos os usuários, e as últimas partidas de quem está olhando. */
export default async function PaginaRanking() {
  const usuario = await exigirUsuario();
  const eu = { id: usuario.id, nome: usuario.nome };
  const [avatares, resumos, minhas] = await Promise.all([avataresDeTodos(), resumosDoPlacar(), ultimasPartidas(eu, 12)]);
  return (
    <>
      <main className="conteudo pagina entrar-tela">
        <h1 className="flex items-center gap-3 text-3xl font-extrabold text-azul">
          <Icone nome="trofeu" className="size-8" />
          Ranking
        </h1>
        <TelaRanking eu={eu} avatares={avatares} resumos={resumos} minhas={minhas} />
        <RodapeZenir />
      </main>
    </>
  );
}
