'use client';

import { useState } from 'react';
import { MiniCartela } from '@/components/mini-cartela';
import { MostrarNomes } from '@/components/nomes';
import { disputando, NOME_PREMIO } from '@/domain/premios';
import type { EstadoEvento } from '@/server/eventos';

type Jogador = EstadoEvento['jogadores'][number];

export type Filtro = { tipo: 'todas' } | { tipo: 'atrasadas' } | { tipo: 'fechadas' } | { tipo: 'bingo' } | { tipo: 'faltam'; de: number; ate: number };

/** Com a rodada decidida, quem levou algum prêmio fica em destaque. */
const venceu = (j: Jogador) => j.acabou && j.vitorias.length > 0;

function passa(j: Jogador, f: Filtro) {
  if (f.tipo === 'atrasadas') return disputando(j) && j.semMarcar.length > 0;
  if (f.tipo === 'fechadas') return !j.presente;
  if (f.tipo === 'bingo') return j.vitorias.length > 0;
  if (f.tipo === 'faltam') return disputando(j) && j.faltam >= f.de && j.faltam <= f.ate;
  return true;
}

const NOME_FILTRO = (f: Filtro) =>
  f.tipo === 'faltam'
    ? f.ate === Infinity
      ? `Faltam ${f.de} ou mais`
      : f.de === 1
        ? 'Falta 1 número'
        : `Faltam ${f.de} números`
    : { todas: 'Todas', atrasadas: 'Para trás', fechadas: 'Celular fechado', bingo: 'Ganhou prêmio' }[f.tipo];

type Props = {
  jogadores: Jogador[];
  sorteados: ReadonlySet<number>;
  filtro: Filtro;
  aoFiltrar: (f: Filtro) => void;
  nomeDe: (j: Jogador) => string;
  mostrarNomes: boolean;
  aoMostrarNomes: (v: boolean) => void;
  aoAbrir: (id: string) => void;
};

/** Cada cartela e em que pé ela está. Os nomes ficam escondidos até alguém ligar. */
export function ListaCartelas(p: Props) {
  const { jogadores, sorteados, filtro, aoFiltrar, nomeDe, mostrarNomes } = p;
  const [busca, setBusca] = useState('');
  const termo = busca.trim().toLowerCase();
  const simples: Filtro[] = [{ tipo: 'todas' }, { tipo: 'faltam', de: 1, ate: 1 }, { tipo: 'atrasadas' }, { tipo: 'fechadas' }, { tipo: 'bingo' }];
  const mesmo = (a: Filtro, b: Filtro) => JSON.stringify(a) === JSON.stringify(b) && (a.tipo !== 'faltam' || b.tipo !== 'faltam' || a.ate === b.ate);
  const filtros = simples.some((f) => mesmo(f, filtro)) ? simples : [...simples, filtro];
  const lista = jogadores
    .map((j, i) => ({ j, posicao: i + 1 }))
    .filter(({ j }) => passa(j, filtro))
    .filter(({ j }) => !termo || String(j.codigo) === termo.replace(/^cartela\s*/, '') || (mostrarNomes && j.nome.toLowerCase().includes(termo)));

  return (
    <section aria-labelledby="t-cartelas">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <h2 id="t-cartelas" className="text-xl font-extrabold text-azul">
          Cartelas
        </h2>
        <input
          type="search"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          aria-label={mostrarNomes ? 'Procurar por nome ou número da cartela' : 'Procurar pelo número da cartela'}
          placeholder={mostrarNomes ? 'Nome ou número' : 'Número da cartela'}
          className="campo w-52 px-3 py-1.5 text-sm"
        />
        <div className="ml-auto">
          <MostrarNomes mostrar={mostrarNomes} aoMudar={p.aoMostrarNomes} />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Filtrar cartelas">
        {filtros.map((f) => {
          const ligado = mesmo(f, filtro);
          return (
            <button
              key={NOME_FILTRO(f)}
              type="button"
              aria-pressed={ligado}
              onClick={() => aoFiltrar(f)}
              className={`rounded-full px-3.5 py-1.5 text-sm font-bold ${ligado ? 'bg-azul text-white' : 'bg-azul-claro text-azul hover:bg-[#dddbf0]'}`}
            >
              {NOME_FILTRO(f)} <span className="tabular-nums">({jogadores.filter((j) => passa(j, f)).length})</span>
            </button>
          );
        })}
      </div>

      {lista.length === 0 ? (
        <p className="superficie mt-4 p-5">
          {termo ? `Nenhuma cartela encontrada para “${busca.trim()}”.` : 'Nenhuma cartela nesta situação.'}
        </p>
      ) : (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left">
            <thead className="text-sm text-tinta/80">
              <tr>
                <th className="w-10 px-2 py-2 font-semibold">#</th>
                <th className="px-2 py-2 font-semibold">{mostrarNomes ? 'Pessoa' : 'Cartela'}</th>
                <th className="px-2 py-2 font-semibold max-sm:hidden">Já marcou</th>
                <th className="px-2 py-2 font-semibold max-sm:hidden">Números</th>
                <th className="px-2 py-2 text-right font-semibold">Situação</th>
              </tr>
            </thead>
            <tbody>
              {lista.map(({ j, posicao }) => (
                <tr
                  key={j.id}
                  onClick={() => p.aoAbrir(j.id)}
                  className={`cursor-pointer border-t-2 ${venceu(j) ? 'no-vermelho border-vermelho bg-vermelho text-white' : 'border-azul-claro hover:bg-azul-claro/60'}`}
                >
                  <td className="rounded-l-[8px] px-2 py-2 text-center font-black tabular-nums">{posicao}</td>
                  <td className="px-2 py-2">
                    <button
                      type="button"
                      className={`flex items-center gap-2 text-left font-extrabold ${venceu(j) ? '' : 'text-azul'}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        p.aoAbrir(j.id);
                      }}
                    >
                      <span
                        title={j.presente ? 'Com a cartela aberta agora' : 'Celular fechado'}
                        className={`size-2.5 flex-none rounded-full ${
                          venceu(j) ? (j.presente ? 'bg-white' : 'bg-white/40') : j.presente ? 'bg-azul' : 'bg-white shadow-[inset_0_0_0_2px_var(--color-azul-borda)]'
                        }`}
                      />
                      {nomeDe(j)}
                      <span className="sr-only">{j.presente ? ', com a cartela aberta' : ', celular fechado'}</span>
                    </button>
                  </td>
                  <td className="px-2 py-2 text-sm font-semibold tabular-nums max-sm:hidden">
                    {j.acertos === 0 ? 'nada saiu ainda' : `${j.marcados.filter((n) => sorteados.has(n)).length} de ${j.acertos}`}
                    {disputando(j) && j.semMarcar.length > 0 && <b className="text-vermelho-escuro"> para trás</b>}
                  </td>
                  <td className="px-2 py-2 max-sm:hidden">
                    <span className={`inline-block rounded-[6px] p-1 ${venceu(j) ? 'bg-white' : ''}`}>
                      <MiniCartela numeros={j.numeros} sorteados={sorteados} marcados={new Set(j.marcados)} />
                    </span>
                  </td>
                  <td className="rounded-r-[8px] px-3 py-2 text-right font-extrabold">
                    {j.fora && <span className="text-azul">{j.vitorias.length ? 'Já tem o seu' : 'Já ganhou antes'}</span>}
                    {disputando(j) &&
                      (j.faltam === 1 ? (
                        <span className="text-vermelho-escuro">Falta o {j.numerosFaltando[0]}</span>
                      ) : (
                        <span className="text-azul">Faltam {j.faltam}</span>
                      ))}
                    {j.vitorias.map((v) => (
                      <span key={v.premio} className={`block text-sm ${venceu(j) ? '' : 'text-vermelho-escuro'}`}>
                        {NOME_PREMIO[v.premio]} na {v.bola}ª bola
                      </span>
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-tinta/80" aria-hidden>
        {(
          [
            ['marcado', 'saiu e marcou'],
            ['saiu', 'saiu e não marcou'],
            ['nao', 'ainda não saiu'],
          ] as const
        ).map(([s, texto]) => (
          <span key={s} className="flex items-center gap-1.5">
            <span className="mini" style={{ gridTemplateColumns: '12px' }}>
              <i data-s={s} />
            </span>
            {texto}
          </span>
        ))}
      </p>
    </section>
  );
}
