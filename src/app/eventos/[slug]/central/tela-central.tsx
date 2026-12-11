'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Bola } from '@/components/bola';
import { MiniCartela } from '@/components/mini-cartela';
import { PainelNumeros } from '@/components/painel-numeros';
import { liberarAudio, somVitoria } from '@/components/sons';
import { useConsulta } from '@/components/use-consulta';
import { letraDo, NOME_PADRAO } from '@/domain/bingo';
import type { EstadoEvento } from '@/server/eventos';
import { Conferencia } from './conferencia';

export function TelaCentral({ slug }: { slug: string }) {
  const { dados, status, semConexao, recarregar } = useConsulta<EstadoEvento>(`/api/eventos/${slug}`, 1500);
  const [aberto, setAberto] = useState<string | null>(null);
  const vistos = useRef<Set<string> | null>(null);

  const evento = dados?.evento;
  const total = evento?.totalBolas ?? 50;
  const bolas = useMemo(() => (dados ? dados.bolas.filter((b) => b.liberadaEm <= dados.agora) : []), [dados]);
  const sorteados = useMemo(() => new Set(bolas.map((b) => b.numero)), [bolas]);
  const ultima = bolas.at(-1) ?? null;
  const jogadores = dados?.jogadores ?? [];
  const ganhadores = jogadores.filter((j) => j.ganhou);
  const selecionado = jogadores.find((j) => j.id === aberto) ?? null;
  const est = dados?.estatisticas;

  useEffect(() => {
    if (status === 401) location.href = `/entrar?volta=${encodeURIComponent(location.pathname)}`;
  }, [status]);

  // Som de vitória quando aparece um ganhador novo.
  useEffect(() => {
    if (!dados) return;
    const chave = (id: string) => `${dados.evento.rodada}:${id}`;
    const agora = dados.jogadores.filter((j) => j.ganhou);
    if (!vistos.current) {
      vistos.current = new Set(agora.map((j) => chave(j.id)));
      return;
    }
    if (agora.some((j) => !vistos.current!.has(chave(j.id)))) somVitoria();
    agora.forEach((j) => vistos.current!.add(chave(j.id)));
  }, [dados]);

  async function removerCartela(id: string) {
    try {
      const r = await fetch(`/api/eventos/${slug}/cartelas/${id}`, { method: 'DELETE' });
      if (!r.ok && r.status !== 404) {
        const corpo = await r.json().catch(() => ({}));
        return corpo.erro ?? 'Não deu para remover. Tente de novo.';
      }
      setAberto(null);
      void recarregar();
      return null;
    } catch {
      return 'Sem conexão com o servidor. A cartela não foi removida.';
    }
  }

  if (status === 404) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-16 text-center sm:px-6">
        <p className="text-2xl font-extrabold text-azul">Este evento não existe mais.</p>
        <Link href="/" className="botao botao-azul mt-6 px-6 py-3">
          Voltar ao início
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl px-4 pb-16 sm:px-6" onPointerDown={liberarAudio}>
      {semConexao && (
        <p role="status" className="mb-4 rounded-[10px] bg-vermelho px-4 py-2 font-bold text-white">
          Sem conexão com o servidor. Tentando de novo…
        </p>
      )}
      {evento?.pausa === 'revisao' && (
        <p role="status" className="mb-4 rounded-[24px] bg-azul px-4 py-3 font-bold text-white">
          O telão está em revisão. O sorteio volta quando o sorteador retomar.
        </p>
      )}

      {ganhadores.length > 0 && (
        <section
          aria-labelledby="t-bingo"
          className="no-vermelho surgir mb-6 flex flex-wrap items-center gap-x-6 gap-y-3 rounded-[24px] bg-azul px-6 py-4 text-white"
        >
          <p id="t-bingo" className="text-4xl font-black">
            BINGO!
          </p>
          <ul className="flex flex-wrap gap-2">
            {ganhadores.map((g) => (
              <li key={g.id}>
                <button
                  type="button"
                  onClick={() => setAberto(g.id)}
                  className="botao botao-branco flex-col items-start gap-0 px-4 py-2 text-left"
                >
                  <span className="text-lg font-extrabold">{g.nome}</span>
                  <span className="text-sm font-semibold text-tinta/75">na {g.ganhouNaBola}ª bola</span>
                </button>
              </li>
            ))}
          </ul>
          <p className="text-sm font-semibold">Clique no nome para conferir a cartela.</p>
        </section>
      )}

      <div className="grid gap-8 lg:grid-cols-[22rem_minmax(0,1fr)] lg:items-start">
        <div className="grid gap-6">
          <section aria-label="Última bola" className="no-vermelho flex items-center gap-5 rounded-[24px] bg-azul p-5 text-white">
            {!dados ? (
              <div className="size-28 flex-none animate-pulse rounded-full bg-white/15" />
            ) : ultima ? (
              <div key={ultima.numero} className="surgir flex-none">
                <Bola numero={ultima.numero} total={total} tamanho="7rem" />
              </div>
            ) : (
              <div className="grid size-28 flex-none place-items-center rounded-full border-4 border-white/40 p-3 text-center text-sm font-bold">
                Nenhuma bola ainda
              </div>
            )}
            <div className="min-w-0">
              <p className="text-sm text-white/85">Última bola</p>
              <p className="text-2xl font-extrabold">
                {ultima ? `${letraDo(ultima.numero, total)}-${ultima.numero}` : '–'}
              </p>
              <p className="mt-1 text-sm text-white">
                {bolas.length} de {total} bolas, rodada {evento?.rodada ?? '–'}
              </p>
              <Link href={`/eventos/${slug}/sorteio`} className="mt-2 inline-block text-sm font-bold underline underline-offset-4">
                Abrir sorteador
              </Link>
            </div>
          </section>

          <section aria-labelledby="t-painel">
            <h2 id="t-painel" className="mb-2 text-lg font-extrabold text-azul">
              Painel
            </h2>
            <PainelNumeros sorteados={sorteados} total={total} ultimo={ultima?.numero} />
          </section>

          <section aria-labelledby="t-ordem">
            <h2 id="t-ordem" className="text-lg font-extrabold text-azul">
              Ordem do sorteio
            </h2>
            {bolas.length === 0 ? (
              <p className="mt-1 text-sm text-tinta/75">A primeira bola aparece aqui assim que sair.</p>
            ) : (
              <ol className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-1.5">
                {bolas.map((b) => (
                  <li key={b.numero} className="ladrilho flex flex-col items-center py-1">
                    <span className="text-[0.7rem] font-bold text-tinta/75">{b.ordem}ª</span>
                    <span className="font-black text-azul tabular-nums">{b.numero}</span>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        <div className="grid gap-8">
          <section aria-labelledby="t-placar">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="t-placar" className="text-2xl font-extrabold text-azul">
                Placar
              </h2>
              {evento && (
                <p className="text-sm text-tinta/75">
                  Vale: {evento.padroes.map((p) => NOME_PADRAO[p].toLowerCase()).join(', ')}
                </p>
              )}
            </div>
            {jogadores.length > 0 && (
              <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-tinta/75" aria-hidden>
                <span className="flex items-center gap-1.5">
                  <span className="mini" style={{ gridTemplateColumns: '12px' }}>
                    <i data-s="marcado" />
                  </span>
                  saiu e marcou
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="mini" style={{ gridTemplateColumns: '12px' }}>
                    <i data-s="saiu" />
                  </span>
                  saiu e não marcou
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="mini" style={{ gridTemplateColumns: '12px' }}>
                    <i data-s="nao" />
                  </span>
                  ainda não saiu
                </span>
              </p>
            )}
            {!dados ? (
              <div className="mt-3 grid gap-1.5" aria-label="Carregando o placar">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="h-16 animate-pulse rounded-[10px] bg-azul-claro" />
                ))}
              </div>
            ) : jogadores.length === 0 ? (
              <p className="superficie mt-3 p-6 text-tinta/80">
                Ninguém pegou cartela ainda.{' '}
                <Link href={`/eventos/${slug}/cartelas`} className="font-bold text-vermelho-escuro underline underline-offset-4">
                  Liberar cartelas
                </Link>
              </p>
            ) : (
              <table className="mt-3 w-full border-separate border-spacing-y-1.5 text-left">
                <thead className="text-sm text-tinta/75">
                  <tr>
                    <th className="w-10 px-2 font-semibold">#</th>
                    <th className="px-2 font-semibold">Jogador</th>
                    <th className="hidden px-2 font-semibold sm:table-cell">Cartela</th>
                    <th className="px-2 text-right font-semibold">Situação</th>
                  </tr>
                </thead>
                <tbody>
                  {jogadores.map((j, i) => {
                    const marcouCertos = j.marcados.filter((n) => sorteados.has(n)).length;
                    return (
                      <tr
                        key={j.id}
                        onClick={() => setAberto(j.id)}
                        className={`cursor-pointer ${
                          j.ganhou ? 'no-vermelho bg-vermelho text-white' : j.faltam === 1 ? 'por-um hover:bg-rosa' : 'bg-rosa/60 hover:bg-rosa'
                        }`}
                      >
                        <td className={`rounded-l-[10px] px-2 py-2.5 text-center font-black ${j.ganhou ? '' : 'text-azul'}`}>{i + 1}</td>
                        <td className="px-2 py-2.5">
                          <button
                            type="button"
                            className={`text-left font-extrabold ${j.ganhou ? '' : 'text-azul'}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              setAberto(j.id);
                            }}
                          >
                            {j.nome}
                          </button>
                          <p className={`text-xs ${j.ganhou ? 'text-white' : 'text-tinta/75'}`}>
                            {j.acertos} de {j.total} já saíram
                            {j.semMarcar.length > 0 ? `, ${j.semMarcar.length} sem marcar` : marcouCertos ? ', tudo marcado' : ''}
                          </p>
                        </td>
                        <td className="hidden px-2 py-2.5 sm:table-cell">
                          <span className={`inline-block rounded-[6px] p-1 ${j.ganhou ? 'bg-white' : ''}`}>
                            <MiniCartela numeros={j.numeros} sorteados={sorteados} marcados={new Set(j.marcados)} />
                          </span>
                        </td>
                        <td className="rounded-r-[10px] px-3 py-2.5 text-right font-extrabold">
                          {j.ganhou ? (
                            <span>BINGO na {j.ganhouNaBola}ª</span>
                          ) : j.faltam === 1 ? (
                            <span className="text-vermelho-escuro">Só falta o número {j.numerosFaltando[0]}</span>
                          ) : (
                            <span className="text-azul">Faltam {j.faltam}</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </section>

          {est && jogadores.length > 0 && bolas.length > 0 && (
            <section aria-labelledby="t-raiox" className="no-vermelho rounded-[24px] bg-azul p-5 text-white sm:p-6">
              <h2 id="t-raiox" className="text-2xl font-extrabold">
                Raio-x da rodada
              </h2>
              <p className="text-sm text-white/85">
                {ganhadores.length
                  ? `Retrato do momento do primeiro BINGO, na ${est.momento}ª bola.`
                  : `Retrato de agora, depois de ${est.bolas} bolas.`}
              </p>

              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <div className="rounded-[16px] bg-white/10 p-4">
                  <h3 className="font-extrabold">{ganhadores.length ? 'Quanto faltava para cada um' : 'Quanto falta para cada um'}</h3>
                  <ul className="mt-3 grid gap-1.5">
                    {est.distribuicao.map((d) => {
                      const max = Math.max(...est.distribuicao.map((x) => x.pessoas));
                      return (
                        <li key={d.faltam} className="grid grid-cols-[5.5rem_1fr_2rem] items-center gap-2 text-sm">
                          <span className="font-bold">
                            {d.faltam === 0
                              ? 'Ganharam'
                              : ganhadores.length
                                ? d.faltam === 1
                                  ? 'Faltava 1'
                                  : `Faltavam ${d.faltam}`
                                : d.faltam === 1
                                  ? 'Falta 1'
                                  : `Faltam ${d.faltam}`}
                          </span>
                          <span className="h-4 rounded-[4px] bg-white/15">
                            <span
                              className={`block h-full rounded-[4px] ${d.faltam === 0 ? 'bg-ouro' : d.faltam === 1 ? 'bg-vermelho' : 'bg-white/70'}`}
                              style={{ width: `${(d.pessoas / max) * 100}%` }}
                            />
                          </span>
                          <span className="text-right font-black">{d.pessoas}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <div className="rounded-[16px] bg-white/10 p-4">
                  <h3 className="font-extrabold">{ganhadores.length ? 'Na trave' : 'A um número'}</h3>
                  {est.naTrave.length === 0 ? (
                    <p className="mt-2 text-sm text-white/85">
                      {ganhadores.length ? 'Ninguém ficou a um número.' : 'Ninguém está a um número ainda.'}
                    </p>
                  ) : (
                    <ul className="mt-2 grid gap-1 text-sm">
                      {est.naTrave.slice(0, 6).map((t, i) => (
                        <li key={`${t.nome}-${i}`}>
                          <b>{t.nome}</b> {ganhadores.length ? 'precisava' : 'precisa'} do <b className="text-ouro">{t.numero}</b>
                        </li>
                      ))}
                      {est.naTrave.length > 6 && (
                        <li className="text-white/85">
                          e mais {est.naTrave.length - 6} {est.naTrave.length - 6 === 1 ? 'pessoa' : 'pessoas'}
                        </li>
                      )}
                    </ul>
                  )}
                </div>

                <div className="rounded-[16px] bg-white/10 p-4">
                  <h3 className="font-extrabold">Bolas por letra</h3>
                  <div className="mt-3 flex items-end gap-2">
                    {est.porLetra.map((l) => {
                      const max = Math.max(1, ...est.porLetra.map((x) => x.bolas));
                      return (
                        <div key={l.letra} className="flex flex-1 flex-col items-center gap-1">
                          <span className="text-sm font-black">{l.bolas}</span>
                          <span className="w-full rounded-t-[5px] bg-vermelho" style={{ height: `${Math.max(4, (l.bolas / max) * 72)}px` }} />
                          <span className="grid w-full place-items-center rounded-[6px] bg-white py-1 text-sm font-black text-azul">{l.letra}</span>
                        </div>
                      );
                    })}
                  </div>
                  {est.maiorSeca && est.maiorSeca.bolas > 0 && (
                    <p className="mt-3 text-sm">
                      Maior seca: o <b>{est.maiorSeca.letra}</b> passou {est.maiorSeca.bolas} bolas seguidas sem sair.
                    </p>
                  )}
                </div>

                <div className="grid content-start gap-3 rounded-[16px] bg-white/10 p-4">
                  <div>
                    <h3 className="font-extrabold">Bola de ouro</h3>
                    <p className="text-sm">
                      {est.bolaDeOuro ? (
                        <>
                          O <b className="text-ouro">{est.bolaDeOuro.numero}</b> é o número mais esperado: completa ou deixa a um
                          número a cartela de {est.bolaDeOuro.pessoas} {est.bolaDeOuro.pessoas === 1 ? 'pessoa' : 'pessoas'}.
                        </>
                      ) : (
                        'Ninguém está perto o bastante ainda.'
                      )}
                    </p>
                  </div>
                  <div>
                    <h3 className="font-extrabold">Atenção do salão</h3>
                    <p className="text-sm">
                      {est.atencao === null
                        ? 'Sem números sorteados nas cartelas ainda.'
                        : `Em média, ${Math.round(est.atencao * 100)}% dos números que saíram foram marcados no celular.`}
                    </p>
                  </div>
                </div>
              </div>
            </section>
          )}
        </div>
      </div>

      {selecionado && (
        <Conferencia
          jogador={selecionado}
          bolas={bolas}
          total={total}
          posicao={jogadores.indexOf(selecionado) + 1}
          aoFechar={() => setAberto(null)}
          aoRemover={() => removerCartela(selecionado.id)}
        />
      )}
    </main>
  );
}
