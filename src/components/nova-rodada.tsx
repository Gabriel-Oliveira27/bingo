'use client';

import { useEffect, useRef, useState } from 'react';
import { listar, NOME_PREMIO } from '@/domain/premios';
import type { EstadoEvento } from '@/server/eventos';
import { BotaoSegurar } from './botao-segurar';
import { Icone } from './icones';

type Props = {
  dados: Pick<EstadoEvento, 'evento' | 'bolas' | 'premios' | 'noPapel'>;
  /** Começa a rodada seguinte à que está na tela. Retorna a mensagem de erro, ou null. */
  aoConfirmar: (rodada: number) => Promise<string | null>;
  aoFechar: () => void;
};

/**
 * A confirmação da nova rodada, igual no telão e na central: diz o que acaba, o que ainda não saiu e o que continua, e só
 * recomeça segurando o botão.
 */
export function NovaRodada({ dados, aoConfirmar, aoFechar }: Props) {
  const { evento, bolas } = dados;
  // A rodada de quando abriu: é dela que a pessoa está se despedindo, mesmo que outra tela já tenha trocado.
  const [rodada] = useState(evento.rodada);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const janela = useRef<HTMLDialogElement>(null);
  const fechar = useRef(aoFechar);
  fechar.current = aoFechar;

  useEffect(() => {
    const antes = document.activeElement as HTMLElement | null;
    janela.current?.showModal();
    return () => antes?.focus?.({ preventScroll: true });
  }, []);
  // Outra tela já começou a rodada: não há mais o que confirmar.
  useEffect(() => {
    if (evento.rodada !== rodada && !enviando) fechar.current();
  }, [evento.rodada, rodada, enviando]);

  const impressa = evento.modo === 'impressa';
  const saiu = (p: (typeof evento.regras.premios)[number]) =>
    impressa ? dados.noPapel.some((x) => x.premio === p) : dados.premios.some((x) => x.premio === p && x.bola !== null);
  const semDono = evento.regras.premios.filter((p) => !saiu(p)).map((p) => NOME_PREMIO[p]);
  const empatados = impressa ? [] : dados.premios.filter((p) => p.bola !== null && !p.ganhador).map((p) => NOME_PREMIO[p.premio]);

  async function confirmar() {
    setEnviando(true);
    const e = await aoConfirmar(rodada);
    setEnviando(false);
    if (e) setErro(e);
    else fechar.current();
  }

  return (
    <dialog
      ref={janela}
      role="alertdialog"
      aria-labelledby="titulo-nova-rodada"
      aria-describedby="texto-nova-rodada"
      className="no-claro m-auto w-[min(36rem,calc(100vw-2rem))] rounded-[24px] bg-white p-0 text-tinta shadow-[0_30px_80px_-20px_rgb(0_0_0/0.7)] backdrop:bg-tinta/75"
      onCancel={(e) => {
        e.preventDefault();
        if (!enviando) aoFechar();
      }}
      onClose={aoFechar}
      // As teclas aqui dentro não chegam ao telão: Espaço não sorteia por trás da pergunta.
      onKeyDown={(e) => e.stopPropagation()}
    >
      <div className="fita" />
      <div className="p-6 sm:p-8">
        <h2 id="titulo-nova-rodada" className="text-3xl leading-tight font-extrabold text-azul">
          Começar a rodada {rodada + 1}?
        </h2>
        <div id="texto-nova-rodada">
          <p className="mt-2 text-lg font-semibold">
            A rodada {rodada} termina aqui, com {bolas.length === 1 ? '1 bola sorteada' : `${bolas.length} bolas sorteadas`}. Não dá para voltar a ela.
          </p>
          {(semDono.length > 0 || empatados.length > 0) && (
            <div className="mt-4 grid gap-1.5 rounded-[14px] bg-rosa p-4 font-semibold text-vermelho-escuro">
              {empatados.length > 0 && (
                <p>
                  <b className="font-extrabold">Empate sem decidir: {listar(empatados)}.</b> Sem o desempate, ninguém leva.
                </p>
              )}
              {semDono.length > 0 && (
                <p>
                  <b className="font-extrabold">{semDono.length === 1 ? 'Ainda não saiu' : 'Ainda não saíram'}: {listar(semDono)}.</b> Nesta rodada, ninguém leva.
                </p>
              )}
            </div>
          )}
          <ul className="mt-4 grid gap-2">
            {[
              ['globo', impressa ? 'As bolas voltam todas para o globo.' : 'As bolas voltam para o globo e as marcações recomeçam do zero.'] as const,
              ...(impressa ? [] : [['cartela', 'Cada pessoa continua com a mesma cartela.'] as const]),
              ['arquivo', `Tudo da rodada ${rodada} fica guardado no Arquivo.`] as const,
            ].map(([icone, texto]) => (
              <li key={icone} className="flex items-start gap-3">
                <Icone nome={icone} className="mt-0.5 size-5 text-azul" />
                {texto}
              </li>
            ))}
          </ul>
        </div>
        {erro && (
          <p role="alert" className="mt-4 font-bold text-vermelho-escuro">
            {erro}
          </p>
        )}
        <div className="mt-6 grid gap-3 sm:grid-cols-2 sm:items-start">
          <button type="button" autoFocus disabled={enviando} className="botao botao-azul py-3.5" onClick={aoFechar}>
            Continuar na rodada {rodada}
          </button>
          <BotaoSegurar disabled={enviando} className="botao-vermelho w-full py-3.5" aoCompletar={() => void confirmar()}>
            {enviando ? 'Começando…' : `Segure para a rodada ${rodada + 1}`}
          </BotaoSegurar>
        </div>
      </div>
    </dialog>
  );
}
