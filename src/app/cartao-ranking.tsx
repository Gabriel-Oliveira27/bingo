'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Icone } from '@/components/icones';
import { Segmentado } from '@/components/segmentado';
import type { Avatar } from '@/domain/avatares';
import { CATEGORIAS, chaveDoJogador, NOME_CATEGORIA, type Categoria, type Jogador, type LinhaRanking } from '@/domain/placar';
import { usePlacarEmDia } from './jogos/partida';
import { ListaRanking } from '@/components/lista-ranking';

type Props = {
  eu: Jogador;
  avatares: Record<number, Avatar>;
  /** Os primeiros de cada grupo, de todos os usuários (o início já manda cortado). */
  rankings: Record<Categoria, LinhaRanking[]>;
};

/**
 * O ranking do início: quem mais ganha, no geral ou por grupo de jogos, com os primeiros. O completo, com os recordes de
 * cada jogo, fica na página do ranking.
 */
export function CartaoRanking({ eu, avatares, rankings }: Props) {
  const [categoria, setCategoria] = useState<Categoria>('geral');
  usePlacarEmDia(eu);

  const linhas = rankings[categoria];
  return (
    <section aria-labelledby="t-ranking-inicio" className="ranking-cartao">
      <div className="flex items-center gap-3">
        <span className="grid size-9 flex-none place-items-center rounded-full bg-ouro text-tinta">
          <Icone nome="trofeu" className="size-5" />
        </span>
        <h2 id="t-ranking-inicio" className="flex-1 text-xl font-extrabold text-azul">
          Ranking
        </h2>
        <Link href="/ranking" className="flex items-center gap-1 text-sm font-bold text-vermelho hover:underline">
          Ver completo
          <Icone nome="direita" className="size-4" />
        </Link>
      </div>
      <Segmentado
        rotulo="Grupos de jogos"
        cheio
        className="mt-2.5"
        opcoes={CATEGORIAS.map((c) => ({ id: c, rotulo: NOME_CATEGORIA[c] }))}
        valor={categoria}
        onEscolher={(c) => setCategoria(c as Categoria)}
      />
      {/* A chave troca com o grupo: a lista nova entra linha a linha. */}
      <div key={categoria} role="tabpanel" className="mt-1 lg:min-h-[11rem]">
        {linhas.length === 0 ? (
          <div className="entrar-tela grid justify-items-center gap-1.5 px-4 py-5 text-center">
            <Icone nome="trofeu" className="size-9 text-azul-borda" />
            <p className="font-extrabold text-azul">Ninguém jogou ainda</p>
            <p className="text-sm text-tinta/75">
              {categoria === 'geral' ? 'Jogue uma partida e o seu nome entra aqui.' : 'Jogue uma partida destes jogos e o seu nome entra aqui.'}
            </p>
          </div>
        ) : (
          <ListaRanking linhas={linhas} avatares={avatares} minha={chaveDoJogador(eu)} compacto className="em-sequencia" />
        )}
      </div>
    </section>
  );
}
