'use client';

import { Bola } from '@/components/bola';
import { disputando, nomesDosPremios, premiosEmJogo } from '@/domain/premios';
import type { EstadoEvento } from '@/server/eventos';
import type { Filtro } from './lista-cartelas';

const MAX_LINHAS = 8;

/** Cartelas por distância do próximo prêmio delas, em faixas: as mais próximas uma a uma, e o resto junto numa faixa final. */
export function faixasDeDistancia(jogadores: EstadoEvento['jogadores']) {
  const conta = new Map<number, number>();
  for (const j of jogadores) if (disputando(j)) conta.set(j.faltam, (conta.get(j.faltam) ?? 0) + 1);
  const ordem = [...conta].sort((a, b) => a[0] - b[0]);
  const inteiras = ordem.length > MAX_LINHAS ? ordem.slice(0, MAX_LINHAS - 1) : ordem;
  const faixas = inteiras.map(([n, cartelas]) => ({ de: n, ate: n, cartelas }));
  const resto = ordem.slice(inteiras.length);
  if (resto.length) faixas.push({ de: resto[0][0], ate: Infinity, cartelas: resto.reduce((s, [, n]) => s + n, 0) });
  return faixas;
}

type Props = { dados: EstadoEvento; restantes: number; filtro: Filtro; aoFiltrar: (f: Filtro) => void };

export function QuantoFalta({ dados, restantes, filtro, aoFiltrar }: Props) {
  const faixas = faixasDeDistancia(dados.jogadores);
  const maior = Math.max(1, ...faixas.map((f) => f.cartelas));
  const { fecham } = dados;
  const chance = restantes > 0 ? Math.round((fecham.length / restantes) * 100) : 0;
  const total = dados.evento.totalBolas;
  // Com mais de um prêmio, conta até o mais próximo dos que ainda podem sair.
  const varios = dados.premios.length > 1;
  const emJogo = premiosEmJogo(dados.premios);
  const meta = varios ? 'do próximo prêmio' : 'do BINGO';

  return (
    <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <section aria-labelledby="t-falta">
        <h2 id="t-falta" className="text-xl font-extrabold text-azul">
          Quanto falta para o {varios ? 'próximo prêmio' : 'BINGO'}
        </h2>
        <p className="text-sm text-tinta/80">
          {varios && emJogo.length > 0 && `Em jogo: ${nomesDosPremios(emJogo)}. `}
          {faixas.length > 0 && 'Cartelas por quantidade de números que faltam. Clique para ver quais são.'}
        </p>
        {faixas.length === 0 ? (
          <p className="mt-4 font-semibold">
            {emJogo.length ? 'Todo mundo já ganhou um prêmio.' : varios ? 'Todos os prêmios já saíram.' : 'O prêmio já saiu.'}
          </p>
        ) : (
          <ul className="mt-3 grid gap-0.5">
            {faixas.map((f) => {
              const nome = f.ate === Infinity ? `${f.de} ou mais` : f.de === 1 ? '1 número' : `${f.de} números`;
              const ligado = filtro.tipo === 'faltam' && filtro.de === f.de && filtro.ate === f.ate;
              return (
                <li key={f.de}>
                  <button
                    type="button"
                    aria-pressed={ligado}
                    title={`${f.cartelas === 1 ? '1 cartela' : `${f.cartelas} cartelas`} a ${nome} ${meta}`}
                    onClick={() => aoFiltrar(ligado ? { tipo: 'todas' } : { tipo: 'faltam', de: f.de, ate: f.ate })}
                    className={`grid w-full grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-3 rounded-[8px] px-2 py-1.5 text-left text-sm font-bold ${
                      ligado ? 'bg-azul-claro' : 'hover:bg-azul-claro/60'
                    }`}
                  >
                    <span>{nome}</span>
                    <span className="flex items-center gap-2.5">
                      <span
                        className={`h-4.5 min-w-1 rounded-r-[4px] transition-[width] duration-500 ${f.de === 1 ? 'bg-vermelho' : 'bg-azul'}`}
                        style={{ width: `${(f.cartelas / maior) * 88}%` }}
                      />
                      <span className="font-extrabold tabular-nums">{f.cartelas}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="t-proxima" className="superficie self-start p-6">
        <h2 id="t-proxima" className="text-xl font-extrabold text-azul">
          Na próxima bola
        </h2>
        {restantes === 0 ? (
          <p className="mt-2">Todas as bolas já saíram.</p>
        ) : emJogo.length === 0 ? (
          <p className="mt-2">Não há mais prêmio em jogo nesta rodada.</p>
        ) : fecham.length === 0 ? (
          <p className="mt-2">Nenhuma cartela fecha com a próxima bola.</p>
        ) : (
          <>
            <p className="mt-1.5 flex items-baseline gap-2.5">
              <span className="text-4xl font-black text-azul">{chance < 1 ? 'menos de 1' : chance}%</span>
              <span className="font-semibold">de chance de sair {varios ? 'um prêmio' : 'um BINGO'}</span>
            </p>
            <p className="mt-3 text-sm text-tinta/80">
              {fecham.length === 1 ? 'Só um número fecha alguma cartela:' : `${fecham.length} números fecham alguma cartela:`}
            </p>
            <ul className="mt-2.5 flex flex-wrap gap-x-3 gap-y-2.5">
              {fecham.slice(0, 12).map((n) => (
                <li key={n.numero} className="grid justify-items-center gap-1 text-xs font-bold">
                  <Bola numero={n.numero} total={total} pequena tamanho="2.9rem" />
                  {n.cartelas === 1 ? '1 cartela' : `${n.cartelas} cartelas`}
                </li>
              ))}
            </ul>
            {fecham.length > 12 && <p className="mt-2 text-sm">e mais {fecham.length - 12}.</p>}
          </>
        )}
      </section>
    </div>
  );
}
