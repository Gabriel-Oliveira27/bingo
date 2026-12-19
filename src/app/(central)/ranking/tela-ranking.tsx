'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Avatar } from '@/components/avatar';
import { Icone } from '@/components/icones';
import { useNomes } from '@/components/nomes-dos-jogos';
import { Segmentado } from '@/components/segmentado';
import type { Avatar as ChaveAvatar } from '@/domain/avatares';
import { JOGOS, type ChaveJogo } from '@/domain/catalogo';
import { dia } from '@/domain/horario';
import {
  CATEGORIAS,
  chaveDoJogador,
  NOME_CATEGORIA,
  rankingDe,
  type Categoria,
  medidaDe,
  NOME_MEDIDA,
  placarDe,
  quadrosDe,
  type Jogador,
  type Medida,
  type PartidaJogada,
  type Resumo,
} from '@/domain/placar';
import { relogio, usePlacarEmDia } from '@/app/jogos/partida';
import { ListaRanking } from '@/components/lista-ranking';

/** A marca de cada placar: "1:15", "3.400" ou "7". */
function marca(medida: Medida, valor: number | null) {
  if (valor === null) return '—';
  if (medida === 'tempo') return relogio(Math.round(valor));
  return valor.toLocaleString('pt-BR');
}

function nomeDaPartida(p: PartidaJogada, nomeDe: (jogo: ChaveJogo) => string) {
  return p.nomeModo ? `${nomeDe(p.jogo)} · ${p.nomeModo}` : nomeDe(p.jogo);
}

/** O que a partida deixou: o tempo, os pontos ou só se ganhou. */
function resumoDa(p: PartidaJogada) {
  const medida = medidaDe(p.jogo, p.modo);
  if (medida === 'pontos' && p.pontos !== null) return `${p.pontos.toLocaleString('pt-BR')} pontos`;
  if (medida === 'tempo' && p.segundos !== null) return relogio(Math.round(p.segundos));
  return p.pontos !== null ? `${p.pontos} ${p.pontos === 1 ? 'ponto' : 'pontos'}` : '';
}

/** De quanto em quanto tempo a tela lê o placar de novo, para mostrar o que os outros jogaram. */
const RELER_MS = 30_000;

type Props = {
  eu: Jogador;
  avatares: Record<number, ChaveAvatar>;
  /** O placar de todos, somado pelo banco (ver src/server/placar.ts). */
  resumos: Resumo[];
  /** As últimas partidas de quem está olhando. */
  minhas: PartidaJogada[];
};

/** O ranking de todos: quem mais ganha, um placar para cada jogo e modo com a melhor marca de cada pessoa, e as minhas partidas. */
export function TelaRanking({ eu, avatares, resumos, minhas }: Props) {
  const nomeDe = useNomes();
  const [jogo, setJogo] = useState<ChaveJogo | null>(null);
  const [categoria, setCategoria] = useState<Categoria>('geral');
  usePlacarEmDia(eu, RELER_MS);

  const quadros = quadrosDe(resumos);
  const jogos = [...new Set(quadros.map((q) => q.jogo))];
  const aberto = jogo && jogos.includes(jogo) ? jogo : (jogos[0] ?? null);
  const minhaChave = chaveDoJogador(eu);
  const meus = resumos.filter((r) => chaveDoJogador(r.jogador) === minhaChave);
  const ranking = rankingDe(resumos, categoria);

  return (
    <div className="mt-2 grid gap-10">
      {resumos.length === 0 ? (
        <div className="rounded-[24px] border-2 border-dashed border-azul-claro p-6">
          <p className="text-lg font-extrabold text-azul">Nenhuma partida ainda</p>
          <p className="mt-1">Jogue uma partida e ela aparece aqui.</p>
          <Link href="/" className="botao botao-vermelho mt-4">
            <Icone nome="controle" />
            Escolher um jogo
          </Link>
        </div>
      ) : (
        <>
          <section aria-labelledby="t-quem-ganha">
            <h2 id="t-quem-ganha" className="text-xl font-extrabold text-azul">
              Quem mais ganha
            </h2>
            <Segmentado
              rotulo="Grupos de jogos"
              className="mt-3"
              opcoes={CATEGORIAS.map((c) => ({ id: c, rotulo: NOME_CATEGORIA[c] }))}
              valor={categoria}
              onEscolher={(c) => setCategoria(c as Categoria)}
            />
            <div key={categoria} role="tabpanel" className="mt-3 max-w-2xl">
              {ranking.length === 0 ? (
                <p className="py-4">Ninguém jogou os jogos deste grupo ainda.</p>
              ) : (
                <ListaRanking linhas={ranking} avatares={avatares} minha={minhaChave} className="em-sequencia" />
              )}
            </div>
          </section>

          <section aria-labelledby="t-minhas">
            <h2 id="t-minhas" className="text-xl font-extrabold text-azul">
              Minhas partidas
            </h2>
            <dl className="mt-3 flex flex-wrap gap-3">
              {[
                ['Partidas', meus.reduce((s, r) => s + r.partidas, 0)],
                ['Vitórias', meus.reduce((s, r) => s + r.vitorias, 0)],
                ['Jogos diferentes', new Set(meus.map((r) => r.jogo)).size],
              ].map(([rotulo, valor]) => (
                <div key={rotulo} className="min-w-32 rounded-[14px] bg-azul-claro px-4 py-3">
                  <dt className="text-sm font-semibold">{rotulo}</dt>
                  <dd className="text-2xl font-black text-azul tabular-nums">{valor}</dd>
                </div>
              ))}
            </dl>
            {minhas.length === 0 ? (
              <p className="mt-3">Você ainda não jogou.</p>
            ) : (
              <ol className="mt-4 divide-y-2 divide-azul-claro border-y-2 border-azul-claro">
                {minhas.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5">
                    <Icone nome={JOGOS[p.jogo].icone} className="size-5 text-azul" />
                    <span className="min-w-40 flex-1 font-bold">{nomeDaPartida(p, nomeDe)}</span>
                    <span className={`rounded-[6px] px-2 py-0.5 text-xs font-extrabold ${p.venceu ? 'bg-azul text-white' : 'bg-azul-claro'}`}>
                      {p.venceu ? 'Ganhou' : 'Não ganhou'}
                    </span>
                    <span className="w-24 text-right font-bold tabular-nums">{resumoDa(p)}</span>
                    <span className="w-24 text-right text-sm text-tinta/75">{dia(new Date(p.em))}</span>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section aria-labelledby="t-recordes">
            <h2 id="t-recordes" className="text-xl font-extrabold text-azul">
              Recordes por jogo
            </h2>
            <Segmentado
              rotulo="Jogos"
              className="mt-3"
              opcoes={jogos.map((j) => ({
                id: j,
                rotulo: (
                  <>
                    <Icone nome={JOGOS[j].icone} className="size-4" />
                    {nomeDe(j)}
                  </>
                ),
              }))}
              valor={aberto ?? ''}
              onEscolher={(j) => setJogo(j as ChaveJogo)}
            />
            <div key={aberto} role="tabpanel" className="em-sequencia mt-5 grid gap-8 xl:grid-cols-2">
              {quadros
                .filter((q) => q.jogo === aberto)
                .map((q) => {
                  const linhas = placarDe(resumos, q.jogo, q.modo);
                  return (
                    <div key={q.modo} className="min-w-0">
                      <h3 className="text-lg font-extrabold">
                        {q.nomeModo || nomeDe(q.jogo)}
                        <span className="ml-2 text-sm font-bold text-tinta/70">{NOME_MEDIDA[q.medida]}</span>
                      </h3>
                      <table className="mt-2 w-full text-left text-sm">
                        <thead className="border-b-2 border-azul-claro text-tinta/80">
                          <tr>
                            <th scope="col" className="w-10 py-2 pr-2">
                              #
                            </th>
                            <th scope="col" className="py-2 pr-2">
                              Quem
                            </th>
                            <th scope="col" className="py-2 pr-2 text-right">
                              {q.medida === 'vitorias' ? 'Vitórias' : 'Melhor'}
                            </th>
                            <th scope="col" className="py-2 pr-2 text-right max-sm:hidden">
                              Partidas
                            </th>
                            <th scope="col" className="py-2 text-right max-sm:hidden">
                              Quando
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-azul-claro">
                          {linhas.map((l, i) => {
                            const souEu = l.chave === minhaChave;
                            return (
                              <tr key={l.chave} className={souEu ? 'bg-azul-claro font-bold' : ''}>
                                <td className="py-2 pr-2 font-black text-azul tabular-nums">{l.melhor === null ? '' : i + 1}</td>
                                <td className="py-2 pr-2">
                                  <Avatar
                                    avatar={l.jogador.id !== null ? (avatares[l.jogador.id] ?? null) : null}
                                    nome={l.jogador.nome}
                                    tamanho={26}
                                    className="mr-2 inline-block align-middle"
                                  />
                                  {l.jogador.nome}
                                  {souEu && <span className="ml-1.5 text-xs text-azul">(você)</span>}
                                  {l.jogador.id === null && <span className="ml-1.5 text-xs text-tinta/60">sem usuário</span>}
                                </td>
                                <td className="py-2 pr-2 text-right font-extrabold tabular-nums">{marca(q.medida, l.melhor)}</td>
                                <td className="py-2 pr-2 text-right tabular-nums max-sm:hidden">
                                  {l.partidas}
                                  {q.medida !== 'vitorias' && l.vitorias > 0 && l.vitorias < l.partidas && (
                                    <span className="text-tinta/60"> ({l.vitorias} ganhas)</span>
                                  )}
                                </td>
                                <td className="py-2 text-right text-tinta/75 max-sm:hidden">{dia(new Date(l.em))}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  );
                })}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
