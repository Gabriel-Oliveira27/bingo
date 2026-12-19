'use client';

import { useEffect, useId, useState } from 'react';
import { Dialogo } from '@/components/dialogo';
import { Confete } from '@/components/enfeites';
import { Icone } from '@/components/icones';
import { PlacaZenir } from '@/components/marca';
import { TituloJogo } from '@/components/nomes-dos-jogos';
import { Titulo, type NomeTitulo } from '@/components/titulo';
import type { ChaveJogo } from '@/domain/catalogo';

type Props = {
  jogo: ChaveJogo & NomeTitulo;
  placar: { rotulo: string; valor: string }[];
  /** Escolhas e botões do alto, à direita. */
  acoes: React.ReactNode;
  /** O botão vermelho de começar outra partida. No celular em pé fica ao lado do título, só com a primeira palavra. */
  novo: { rotulo: [string, string]; aoClicar: () => void };
  /** A linha de baixo: como se joga ou o resultado. */
  rodape: React.ReactNode;
  children: React.ReactNode;
};

/**
 * O que os jogos de uma pessoa só têm em comum: título, placar, ações, o palco e uma linha de ajuda. Em pé ou com altura de
 * sobra, um embaixo do outro; em tela baixa (celular deitado, zoom alto), o palco fica com a altura toda e o resto vai
 * para uma coluna ao lado. Ver .moldura em jogos.css.
 */
export function Moldura({ jogo, placar, acoes, novo, rodape, children }: Props) {
  return (
    <main className="conteudo moldura">
      <div className="moldura-topo">
        <h1>
          <TituloJogo jogo={jogo} altura="clamp(1.750rem, 1.250rem + 1.600vw, 3.250rem)" />
        </h1>
        <dl className="moldura-placar">
          {placar.map((p) => (
            <div key={p.rotulo}>
              <dt className="text-sm leading-tight font-semibold text-white/80">{p.rotulo}</dt>
              <dd className="text-xl leading-tight font-black tabular-nums">{p.valor}</dd>
            </div>
          ))}
        </dl>
        <div className="moldura-acoes">{acoes}</div>
        <button type="button" className="moldura-novo botao botao-vermelho px-4 py-2.5" onClick={novo.aoClicar}>
          <Icone nome="novaRodada" className="size-4.5" />
          <span>
            {novo.rotulo[0]}
            <span className="moldura-novo-resto"> {novo.rotulo[1]}</span>
          </span>
        </button>
      </div>
      <div className="moldura-palco">{children}</div>
      <div className="moldura-rodape">{rodape}</div>
    </main>
  );
}

type PropsEscolha<T extends string> = {
  rotulo: string;
  opcoes: readonly { valor: T; nome: string }[];
  valor: T;
  aoMudar: (v: T) => void;
  /** Sobre o branco, em vez do azul. */
  claro?: boolean;
  className?: string;
};

/** Escolha entre poucas opções, lado a lado. */
export function Escolha<T extends string>({ rotulo, opcoes, valor, aoMudar, claro = false, className = '' }: PropsEscolha<T>) {
  const nome = useId();
  // Antes de o React assumir a página, o navegador já marcaria a opção tocada, mas o jogo não ficaria sabendo.
  const [pronta, setPronta] = useState(false);
  useEffect(() => setPronta(true), []);
  return (
    <fieldset className={`trilho ${claro ? 'trilho-claro' : ''} ${className}`} disabled={!pronta}>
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

type PropsFim = {
  /** Sem `titulo`, é vitória: "você ganhou!" na letra do logotipo. */
  titulo?: string;
  /** Uma frase com o que aconteceu. */
  children: React.ReactNode;
  /** A pontuação e os outros números da partida. O primeiro é o principal. */
  numeros: { rotulo: string; valor: string }[];
  recorde: boolean;
  /** Desligue quando o jogo já tem a sua própria festa. */
  confete?: boolean;
  acoes: React.ReactNode;
  /** O que se vê ao fechar ("Ver o campo"). Sem ele, quem fecha é um dos botões de `acoes`. */
  fechar?: string;
  aoFechar: () => void;
};

/** Fim da partida: o resultado e a pontuação por cima do palco. Esc ou um clique fora também fecham. */
export function FimDeJogo({ titulo, children, numeros, recorde, confete = true, acoes, fechar, aoFechar }: PropsFim) {
  const idTitulo = useId();
  const [principal, ...outros] = numeros;
  return (
    <Dialogo
      titulo={idTitulo}
      aoFechar={aoFechar}
      escuro={!!titulo}
      className="max-w-md text-center"
      atras={!titulo && confete && <Confete quantidade={90} />}
    >
      <h2 id={idTitulo} className="text-[2.2rem] leading-none font-black text-vermelho sm:text-[2.6rem]">
        {titulo ?? <Titulo nome="ganhou" altura="3.400rem" className="mx-auto" />}
      </h2>
      <p className="mt-3 text-lg leading-snug font-semibold text-balance">{children}</p>
      <dl className="mt-5 grid gap-2">
        <div className="flex flex-col rounded-[16px] bg-azul-claro px-4 py-3 text-azul">
          <dt className="text-sm font-bold">{principal.rotulo}</dt>
          <dd className="text-5xl leading-tight font-black tabular-nums">{principal.valor}</dd>
          {recorde && <dd className="mx-auto mt-1.5 mb-1 w-fit rounded-[6px] bg-ouro px-3 py-1 text-sm font-extrabold text-tinta">Novo recorde neste aparelho</dd>}
        </div>
        <div className="grid auto-cols-[minmax(min-content,1fr)] grid-flow-col gap-2">
          {outros.map((n) => (
            <div key={n.rotulo} className="flex flex-col justify-between rounded-[16px] bg-azul-claro px-1 py-2.5 text-azul sm:px-2">
              <dt className="text-xs leading-tight font-bold">{n.rotulo}</dt>
              <dd className="text-base leading-tight font-black tabular-nums sm:text-xl">{n.valor}</dd>
            </div>
          ))}
        </div>
      </dl>
      <div className="mt-6 flex flex-wrap justify-center gap-2">{acoes}</div>
      {fechar && (
        <button type="button" className="mt-4 px-3 py-1 text-sm font-bold text-azul underline-offset-4 hover:underline" onClick={aoFechar}>
          {fechar}
        </button>
      )}
      <p className="mt-4 border-t-2 border-azul-claro pt-3">
        <PlacaZenir className="p-0! text-base" />
      </p>
    </Dialogo>
  );
}
