'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Bola } from '@/components/bola';
import { Cartela } from '@/components/cartela';
import { Icone } from '@/components/icones';
import { type Centro, letraDo } from '@/domain/bingo';
import { disputando, NOME_PREMIO, nomesDosPremios } from '@/domain/premios';
import type { EstadoEvento } from '@/server/eventos';

type Jogador = EstadoEvento['jogadores'][number];

type Props = {
  jogador: Jogador;
  /** Como a pessoa aparece na central: o nome, ou só o número da cartela. */
  nome: string;
  bolas: { numero: number; ordem: number }[];
  total: number;
  centro: Centro;
  posicao: number;
  aoFechar: () => void;
  /** Remove a cartela; devolve a mensagem de erro, ou null. */
  aoRemover: () => Promise<string | null>;
  /** Só durante a revisão: marca pela pessoa os números que já saíram. Devolve a mensagem de erro, ou null. */
  aoMarcar?: () => Promise<string | null>;
};

/**
 * Conferência de uma cartela: o carimbo mostra o que a pessoa marcou no celular, o contorno vermelho mostra o que saiu
 * e ela não marcou, o número pequeno é a ordem da bola e a borda dourada é o que fechou o maior prêmio que ela levou.
 */
export function Conferencia({ jogador: j, nome, bolas, total, centro, posicao, aoFechar, aoRemover, aoMarcar }: Props) {
  const ordens = useMemo(() => new Map(bolas.map((b) => [b.numero, b.ordem])), [bolas]);
  const naCartela = useMemo(() => new Set(j.numeros.filter((n) => n && ordens.has(n))), [j.numeros, ordens]);
  const marcados = useMemo(() => new Set(j.marcados.filter((n) => naCartela.has(n))), [j.marcados, naCartela]);
  // O prêmio maior que ela levou: é o que aparece contornado.
  const maior = j.vitorias.at(-1);
  const destaque = useMemo(() => new Set(maior?.grupo), [maior]);
  const bolaDe = (ordem: number) => bolas.find((b) => b.ordem === ordem);
  const decisiva = maior ? bolaDe(maior.bola) : null;
  const decisivas = new Set(j.vitorias.map((v) => bolaDe(v.bola)?.numero));
  const [removendo, setRemovendo] = useState<'nao' | 'perguntando' | 'indo'>('nao');
  const [erro, setErro] = useState<string | null>(null);
  const [marcando, setMarcando] = useState(false);
  const [erroAoMarcar, setErroAoMarcar] = useState<string | null>(null);
  const fechar = useRef(aoFechar);
  fechar.current = aoFechar;
  const botaoFechar = useRef<HTMLButtonElement>(null);

  // Foco no "Fechar" ao abrir, Esc fecha, e o foco volta para quem abriu.
  useEffect(() => {
    const antes = document.activeElement as HTMLElement | null;
    botaoFechar.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && fechar.current();
    window.addEventListener('keydown', esc);
    return () => {
      window.removeEventListener('keydown', esc);
      antes?.focus?.();
    };
  }, []);

  const fatos: [string, string][] = j.vitorias.map((v) => {
    const bola = bolaDe(v.bola);
    return [NOME_PREMIO[v.premio], `Fechou na ${v.bola}ª bola${bola ? `, com o ${letraDo(bola.numero, total)}-${bola.numero}` : ''}`];
  });
  if (j.fora) fatos.push(['Próximos prêmios', 'Não disputa: cada pessoa leva um só']);
  if (disputando(j))
    fatos.push(
      [j.vitorias.length ? 'Próximo prêmio' : 'Mais perto de', NOME_PREMIO[j.alvo]],
      ['Falta', j.faltam === 1 ? `1 número: o ${j.numerosFaltando[0]}` : `${j.faltam} números: ${j.numerosFaltando.join(', ')}`],
    );
  fatos.push(['Posição no placar', `${posicao}º`]);
  fatos.push([
    'Marcou no celular',
    `${marcados.size} de ${naCartela.size} números que saíram${naCartela.size > 0 && marcados.size === naCartela.size ? ', sem esquecer nenhum' : ''}`,
  ]);

  async function remover() {
    setRemovendo('indo');
    const e = await aoRemover();
    if (e) {
      setErro(e);
      setRemovendo('perguntando');
    }
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-tinta/50 p-4 sm:p-8" onClick={aoFechar}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-conferencia"
        className="surgir mx-auto grid max-w-5xl gap-8 rounded-[24px] bg-white p-5 sm:p-8 md:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div>
          <Cartela
            numeros={j.numeros}
            centro={centro}
            marcados={marcados}
            sorteados={naCartela}
            ordens={ordens}
            destaque={maior ? destaque : undefined}
          />
          <p className="mt-3 text-sm text-tinta/75">
            Carimbo: marcou no celular. Contorno vermelho: saiu e não marcou. O número pequeno é a ordem da bola.
            {maior && ` A borda dourada marca ${nomesDosPremios([maior.premio])}.`}
          </p>
        </div>

        <div className="min-w-0">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p
                className={`inline-block rounded-full px-3 py-1 text-sm font-extrabold ${
                  maior ? 'bg-vermelho text-white' : 'bg-azul-claro text-azul'
                }`}
              >
                {maior
                  ? `Ganhou prêmio${disputando(j) ? ', e continua jogando' : ''}`
                  : j.acabou
                    ? 'Não ganhou nesta rodada'
                    : j.fora
                      ? 'Já ganhou em outra rodada'
                      : 'Ainda jogando'}
              </p>
              <h2 id="titulo-conferencia" className="mt-2 text-3xl font-extrabold text-azul">
                {nome}
              </h2>
            </div>
            <button ref={botaoFechar} type="button" className="botao botao-rosa px-3 py-2 text-sm" onClick={aoFechar}>
              Fechar
            </button>
          </div>

          <dl className="mt-5 divide-y-2 divide-azul-claro border-y-2 border-azul-claro">
            {fatos.map(([rotulo, valor]) => (
              <div key={rotulo} className="grid gap-1 py-3 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-4">
                <dt className="text-sm font-semibold text-tinta/75">{rotulo}</dt>
                <dd className="leading-snug font-bold text-azul">{valor}</dd>
              </div>
            ))}
          </dl>

          {aoMarcar && marcados.size < naCartela.size && (
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={marcando}
                className="botao botao-azul px-4 py-2.5 text-sm"
                onClick={async () => {
                  setMarcando(true);
                  setErroAoMarcar(await aoMarcar());
                  setMarcando(false);
                }}
              >
                <Icone nome="check" className="size-4.5" />
                {marcando ? 'Marcando…' : `Marcar por ela ${naCartela.size - marcados.size === 1 ? 'o número que falta' : `os ${naCartela.size - marcados.size} que faltam`}`}
              </button>
              {erroAoMarcar && (
                <p role="alert" className="text-sm font-semibold text-vermelho-escuro">
                  {erroAoMarcar}
                </p>
              )}
            </div>
          )}

          <h3 className="mt-7 text-lg font-extrabold text-azul">O sorteio, bola a bola</h3>
          <p className="text-sm text-tinta/75">Em vermelho, os números desta cartela.</p>
          <ol className="mt-3 flex flex-wrap gap-1.5">
            {bolas.map((b) => {
              const dela = naCartela.has(b.numero);
              const eDecisiva = decisivas.has(b.numero);
              return (
                <li
                  key={b.numero}
                  title={`${b.ordem}ª bola`}
                  className={`grid h-9 min-w-9 place-items-center rounded-[10px] px-1 text-sm font-black tabular-nums ${
                    dela ? 'bg-vermelho text-white' : 'bg-rosa text-azul/75'
                  } ${eDecisiva ? 'outline-[3px] outline-offset-1 outline-ouro outline-solid' : ''}`}
                >
                  <span className="sr-only">{b.ordem}ª bola: </span>
                  {b.numero}
                </li>
              );
            })}
          </ol>
          {decisiva && maior && (
            <div className="mt-5 flex items-center gap-3">
              <Bola numero={decisiva.numero} total={total} tamanho="3.4rem" />
              <p className="text-sm">
                A <b>{decisiva.ordem}ª bola</b> fechou {nomesDosPremios([maior.premio])}.
              </p>
            </div>
          )}

          <div className="mt-8">
            {removendo === 'nao' ? (
              <button
                type="button"
                className="text-sm font-bold text-vermelho-escuro underline-offset-4 hover:underline"
                onClick={() => setRemovendo('perguntando')}
              >
                Remover esta cartela
              </button>
            ) : (
              <div className="superficie p-4" role="group" aria-label="Confirmar remoção">
                <p className="text-sm font-semibold">
                  Esta cartela sai do placar e o celular da pessoa volta para a tela de pegar cartela.
                </p>
                {erro && (
                  <p role="alert" className="mt-2 text-sm font-semibold text-vermelho-escuro">
                    {erro}
                  </p>
                )}
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    autoFocus
                    disabled={removendo === 'indo'}
                    className="botao botao-vermelho px-4 py-2 text-sm"
                    onClick={remover}
                  >
                    {removendo === 'indo' ? 'Removendo…' : 'Remover cartela'}
                  </button>
                  <button type="button" className="botao botao-rosa px-4 py-2 text-sm" onClick={() => setRemovendo('nao')}>
                    Cancelar
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
