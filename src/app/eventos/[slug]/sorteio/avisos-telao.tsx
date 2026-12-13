'use client';

import { useEffect } from 'react';
import { Bola } from '@/components/bola';
import { Cartela } from '@/components/cartela';
import { Confete } from '@/components/enfeites';
import { Icone } from '@/components/icones';
import { PainelNumeros } from '@/components/painel-numeros';
import { letraDo, NOME_PADRAO, type Padrao } from '@/domain/bingo';
import type { EstadoEvento } from '@/server/eventos';

type BolaSorteada = EstadoEvento['bolas'][number];
type Jogador = EstadoEvento['jogadores'][number];

type PropsAviso = { quantos: number; esperando: boolean; aoRevisar: () => void; aoSeguir: () => void };

/** Aviso de canto: há gente com números sorteados sem marcar. Não mostra nomes, porque o telão é público. */
export function AvisoRevisao({ quantos, esperando, aoRevisar, aoSeguir }: PropsAviso) {
  return (
    <div
      role="alert"
      className="no-claro surgir flex max-w-[min(34rem,92vw)] items-center gap-4 rounded-[20px] bg-white p-3 pr-4 text-tinta shadow-[0_18px_50px_-12px_rgb(0_0_0/0.65)]"
    >
      <span className="relative grid size-14 flex-none place-items-center rounded-[14px] bg-azul text-white">
        <Icone nome="pessoas" className="size-7" />
        <span className="absolute -top-2 -right-2 grid min-w-7 place-items-center rounded-full bg-vermelho px-1.5 py-0.5 text-sm font-black">
          {quantos}
        </span>
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-lg leading-tight font-extrabold text-azul">{quantos} pessoas ficaram para trás</p>
        <p className="text-sm">
          Têm números que já saíram e ainda não marcaram.{esperando && ' O automático está esperando.'}
        </p>
        <div className="mt-2.5 flex gap-2">
          <button type="button" className="botao botao-vermelho px-4 py-2 text-sm" onClick={aoRevisar}>
            Fazer revisão
          </button>
          <button type="button" className="botao botao-claro px-4 py-2 text-sm" onClick={aoSeguir}>
            Seguir
          </button>
        </div>
      </div>
    </div>
  );
}

type PropsRevisao = {
  impressa: boolean;
  bolas: BolaSorteada[];
  total: number;
  atrasados: number;
  padroes: Padrao[];
  aoContinuar: () => void;
  /** Só com cartelas impressas: a conferência confirmou o BINGO. */
  aoBingo: () => void;
};

/**
 * Tela de revisão: todos os números que saíram, bem grandes. Com cartelas no celular, é a pausa para todo mundo
 * conferir a sua; com cartelas impressas, é onde se confere no olho a cartela de quem gritou BINGO.
 */
export function Revisao({ impressa, bolas, total, atrasados, padroes, aoContinuar, aoBingo }: PropsRevisao) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-revisao"
      className="fixed inset-0 z-30 overflow-y-auto bg-azul text-white"
    >
      <div className="fita" />
      <div className="mx-auto grid min-h-[calc(100dvh-10px)] max-w-[130rem] content-center items-center gap-x-14 gap-y-8 px-[4vw] py-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <PainelNumeros sorteados={new Set(bolas.map((b) => b.numero))} total={total} ultimo={bolas.at(-1)?.numero} tom="azul" />
        <div>
          <h2 id="titulo-revisao" className="text-[clamp(2.2rem,4.5vw,5rem)] leading-none font-extrabold">
            {impressa ? 'Conferência' : 'Revisão'}
          </h2>
          <p className="mt-4 text-[clamp(1.1rem,1.6vw,1.9rem)] font-semibold">
            {impressa
              ? `Compare a cartela com os números acesos. Vale ${padroes.map((p) => NOME_PADRAO[p].toLowerCase()).join(', ')}.`
              : atrasados === 0
                ? 'Todo mundo está com a cartela em dia.'
                : `Confira sua cartela. ${atrasados === 1 ? '1 pessoa ainda tem' : `${atrasados} pessoas ainda têm`} números para marcar.`}
          </p>
          <h3 className="mt-8 text-[clamp(1rem,1.2vw,1.4rem)] font-bold text-white/85">
            {bolas.length === 1 ? 'Saiu 1 bola' : `Saíram ${bolas.length} bolas, nesta ordem`}
          </h3>
          <ol className="mt-3 flex flex-wrap gap-2">
            {bolas.map((b) => (
              <li key={b.numero}>
                <Bola numero={b.numero} total={total} pequena tamanho="clamp(2.4rem,4.6vh,4rem)" />
              </li>
            ))}
          </ol>
          <div className="mt-8 flex flex-wrap gap-3">
            {impressa ? (
              <>
                <button type="button" className="botao botao-vermelho px-7 py-3.5 text-lg" onClick={aoBingo}>
                  Valeu, é BINGO!
                </button>
                <button type="button" className="botao botao-vidro px-7 py-3.5 text-lg" onClick={aoContinuar}>
                  Não valeu, continuar
                </button>
              </>
            ) : (
              <button type="button" autoFocus className="botao botao-vermelho px-8 py-4 text-xl" onClick={aoContinuar}>
                Voltar ao sorteio
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function listaNomes(nomes: string[]) {
  if (nomes.length <= 1) return nomes.join('');
  return `${nomes.slice(0, -1).join(', ')} e ${nomes.at(-1)}`;
}

type PropsBingo = {
  /** Vazio com cartelas impressas: o sistema não sabe de quem é. */
  vencedores: Jogador[];
  bolas: BolaSorteada[];
  total: number;
  aoVoltar: () => void;
  aoNovaRodada: () => void;
};

/** A festa do BINGO: nome de quem ganhou e a cartela, por cima de tudo. */
export function FestaBingo({ vencedores, bolas, total, aoVoltar, aoNovaRodada }: PropsBingo) {
  const primeiro = vencedores[0];
  const decisiva = primeiro?.ganhouNaBola ? bolas.find((b) => b.ordem === primeiro.ganhouNaBola) : null;
  const saiu = new Set(bolas.map((b) => b.numero));

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') aoVoltar();
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [aoVoltar]);

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="titulo-bingo"
      className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-vermelho p-6"
    >
      <Confete quantidade={160} />
      <div
        className={`bingo-pulo relative grid items-center gap-10 ${primeiro ? 'lg:grid-cols-[minmax(0,auto)_minmax(0,24rem)]' : 'text-center'}`}
      >
        <div className={primeiro ? 'text-center lg:text-left' : ''}>
          <p id="titulo-bingo" className="text-[clamp(5rem,16vw,15rem)] leading-[0.85] font-black">
            BINGO!
          </p>
          {primeiro && (
            <p className="mt-6 text-[clamp(1.6rem,4vw,3.8rem)] leading-tight font-black">
              {listaNomes(vencedores.map((v) => v.nome))}
            </p>
          )}
          <p className="mt-4 text-[clamp(1.1rem,1.8vw,2rem)] font-bold">
            {decisiva
              ? `Fechou com a ${decisiva.ordem}ª bola, o ${letraDo(decisiva.numero, total)}-${decisiva.numero}.`
              : `Depois de ${bolas.length === 1 ? '1 bola' : `${bolas.length} bolas`}.`}
          </p>
          <div className={`mt-10 flex flex-wrap justify-center gap-3 ${primeiro ? 'lg:justify-start' : ''}`}>
            <button type="button" autoFocus className="botao botao-branco px-6 py-3" onClick={aoVoltar}>
              Continuar o sorteio
            </button>
            <button type="button" className="botao bg-vermelho-escuro px-6 py-3 text-white hover:bg-tinta" onClick={aoNovaRodada}>
              <Icone nome="novaRodada" />
              Nova rodada
            </button>
          </div>
        </div>
        {primeiro && (
          <div className="mx-auto w-[min(80vw,24rem,52vh)] -rotate-2 rounded-[24px] bg-white p-3 shadow-[0_30px_60px_-20px_rgb(0_0_0/0.6)]">
            <Cartela
              numeros={primeiro.numeros}
              marcados={new Set(primeiro.numeros.filter((n) => saiu.has(n)))}
              destaque={new Set(primeiro.grupo)}
            />
          </div>
        )}
      </div>
    </div>
  );
}
