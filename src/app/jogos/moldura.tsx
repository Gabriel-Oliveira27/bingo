'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Confete } from '@/components/enfeites';
import { Icone } from '@/components/icones';
import { Titulo } from '@/components/titulo';
import type { ChaveJogo } from './catalogo';

type Props = {
  jogo: ChaveJogo;
  placar: { rotulo: string; valor: string }[];
  /** Escolhas e botões do alto, à direita. */
  acoes: React.ReactNode;
  /** O botão vermelho de começar outra partida. No celular fica ao lado do título, só com a primeira palavra. */
  novo: { rotulo: [string, string]; aoClicar: () => void };
  /** A linha de baixo: como se joga ou o resultado. */
  rodape: React.ReactNode;
  children: React.ReactNode;
};

/** O que os três jogos têm em comum: título, placar, ações, o palco no meio e uma linha de ajuda embaixo. */
export function Moldura({ jogo, placar, acoes, novo, rodape, children }: Props) {
  return (
    <main className="conteudo flex min-h-0 flex-1 flex-col pt-4 pb-4 sm:pt-6">
      <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
        <h1>
          <Titulo nome={jogo} altura="clamp(2rem, 1.500rem + 1.600vw, 3.250rem)" />
        </h1>
        <dl className="flex gap-x-5 gap-y-1 max-sm:order-2 sm:gap-x-6">
          {placar.map((p) => (
            <div key={p.rotulo}>
              <dt className="text-sm font-semibold text-white/80">{p.rotulo}</dt>
              <dd className="text-xl leading-tight font-black tabular-nums">{p.valor}</dd>
            </div>
          ))}
        </dl>
        <div className="ml-auto flex items-center justify-end gap-2 max-sm:order-3">{acoes}</div>
        <button type="button" className="botao botao-vermelho px-4 py-2.5 max-sm:order-1 max-sm:ml-auto sm:-ml-6" onClick={novo.aoClicar}>
          <Icone nome="novaRodada" className="size-4.5" />
          <span>
            {novo.rotulo[0]}
            <span className="max-sm:sr-only"> {novo.rotulo[1]}</span>
          </span>
        </button>
      </div>
      <div className="relative mt-4 flex min-h-0 flex-1 flex-col">{children}</div>
      <div className="mt-3 flex min-h-11 flex-wrap items-center justify-center gap-x-5 gap-y-2 text-center text-sm font-medium text-white/85">
        {rodape}
      </div>
    </main>
  );
}

type PropsEscolha<T extends string> = {
  rotulo: string;
  opcoes: readonly { valor: T; nome: string }[];
  valor: T;
  aoMudar: (v: T) => void;
  className?: string;
};

/** Escolha entre poucas opções, lado a lado. */
export function Escolha<T extends string>({ rotulo, opcoes, valor, aoMudar, className = '' }: PropsEscolha<T>) {
  const nome = useId();
  // Antes de o React assumir a página, o navegador já marcaria a opção tocada, mas o jogo não ficaria sabendo.
  const [pronta, setPronta] = useState(false);
  useEffect(() => setPronta(true), []);
  return (
    <fieldset className={`trilho ${className}`} disabled={!pronta}>
      <legend className="sr-only">{rotulo}</legend>
      {opcoes.map((o) => (
        <label key={o.valor}>
          <input type="radio" name={nome} value={o.valor} checked={o.valor === valor} onChange={() => aoMudar(o.valor)} className="sr-only" />
          {o.nome}
        </label>
      ))}
    </fieldset>
  );
}

type PropsVitoria = {
  /** Uma frase com o resultado. */
  children: React.ReactNode;
  recorde: boolean;
  /** Desligue quando o jogo já tem a sua própria festa. */
  confete?: boolean;
  acoes: React.ReactNode;
  aoFechar: () => void;
};

/** Ganhou: confete e o resultado por cima do palco. Esc fecha e deixa ver como ficou. */
export function Vitoria({ children, recorde, confete = true, acoes, aoFechar }: PropsVitoria) {
  const titulo = useId();
  const painel = useRef<HTMLDivElement>(null);
  const fechar = useRef(aoFechar);
  useEffect(() => {
    fechar.current = aoFechar;
  });
  useEffect(() => {
    painel.current?.focus({ preventScroll: true });
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && fechar.current();
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, []);
  return (
    <div className="fixed inset-0 z-40 grid place-items-center p-5">
      {confete && <Confete quantidade={90} />}
      <div
        ref={painel}
        role="dialog"
        aria-labelledby={titulo}
        tabIndex={-1}
        // O foco vai para o painel só para o leitor de tela: sem anel.
        style={{ outline: 'none' }}
        className="no-claro surgir relative w-full max-w-md rounded-[24px] bg-white p-7 text-center text-tinta shadow-[0_30px_80px_-20px_rgb(0_0_0/0.6)]"
      >
        <h2 id={titulo} className="text-vermelho">
          <Titulo nome="ganhou" altura="3.400rem" className="mx-auto" />
        </h2>
        <p className="mt-3 text-lg font-semibold">{children}</p>
        {recorde && <p className="mx-auto mt-3 w-fit rounded-[6px] bg-ouro px-3 py-1 font-extrabold text-tinta">Novo recorde neste aparelho</p>}
        <div className="mt-6 flex flex-wrap justify-center gap-2">{acoes}</div>
      </div>
    </div>
  );
}
