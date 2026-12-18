'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Osso } from '@/components/esqueleto';
import { Icone } from '@/components/icones';
import { Segmentado } from '@/components/segmentado';
import type { Avatar } from '@/domain/avatares';
import { CATEGORIAS, chaveDoJogador, NOME_CATEGORIA, rankingDe, type Categoria, type Jogador, type PartidaJogada } from '@/domain/placar';
import { lerPartidas } from './jogos/partida';
import { ListaRanking } from '@/components/lista-ranking';

const NO_CARTAO = 4;

/**
 * O ranking do início: quem mais ganha, no geral ou por grupo de jogos, com os quatro primeiros. O completo, com os
 * recordes de cada jogo, fica na página do ranking. Por enquanto as partidas são as jogadas neste aparelho.
 */
export function CartaoRanking({ eu, avatares }: { eu: Jogador; avatares: Record<number, Avatar> }) {
  const [partidas, setPartidas] = useState<PartidaJogada[] | null>(null);
  const [categoria, setCategoria] = useState<Categoria>('geral');
  useEffect(() => setPartidas(lerPartidas()), []);

  const linhas = partidas ? rankingDe(partidas, categoria) : [];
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
        {partidas === null ? (
          // As partidas ficam no aparelho: até ler, o formato das linhas.
          <div aria-hidden className="grid">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-3 border-b-2 border-azul-claro px-1 py-1.5 last:border-b-0">
                <Osso className="size-[30px] flex-none rounded-full" />
                <Osso className="h-4 flex-1" />
                <Osso className="h-4 w-10" />
              </div>
            ))}
          </div>
        ) : linhas.length === 0 ? (
          <div className="entrar-tela grid justify-items-center gap-1.5 px-4 py-5 text-center">
            <Icone nome="trofeu" className="size-9 text-azul-borda" />
            <p className="font-extrabold text-azul">Ninguém jogou ainda</p>
            <p className="text-sm text-tinta/75">
              {categoria === 'geral' ? 'Jogue uma partida e o seu nome entra aqui.' : 'Jogue uma partida destes jogos e o seu nome entra aqui.'}
            </p>
          </div>
        ) : (
          <ListaRanking linhas={linhas} avatares={avatares} minha={chaveDoJogador(eu)} limite={NO_CARTAO} compacto className="em-sequencia" />
        )}
      </div>
    </section>
  );
}
