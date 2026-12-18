'use client';

import { startTransition, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { TRANSICAO_DESLIZE, useDeslize } from './use-deslize';

/** Duração do deslize do destaque (ms). */
const DESLIZE = 420;
/** Quanto a escolha espera para chegar à tela (ms): o destaque já andou quase todo quando o conteúdo troca. */
const ESPERA = 140;

export type OpcaoSegmentada = { id: string; rotulo: ReactNode };

type Props = {
  opcoes: readonly OpcaoSegmentada[];
  valor: string;
  onEscolher: (id: string) => void;
  rotulo: string;
  /** "tab": abas da tela; "radio": escolher um valor. */
  papel?: 'tab' | 'radio';
  /** Os botões dividem a largura toda em partes iguais. */
  cheio?: boolean;
  className?: string;
};

/**
 * Botões lado a lado com um destaque azul que desliza até o escolhido (vindo do seletor da escala da Central Z). O
 * destaque anda na hora do clique e a escolha só chega à tela depois, numa transição do React: trocar o conteúdo no mesmo
 * quadro travava o deslize e ele parecia pular. O destaque é posto direto no DOM (useDeslize).
 */
export function Segmentado({ opcoes, valor, onEscolher, rotulo, papel = 'tab', cheio = false, className = '' }: Props) {
  const { caixa, marca } = useDeslize<HTMLDivElement>('[data-escolhido="true"]');
  const relogios = useRef<number[]>([]);
  const limpar = useRef<number | undefined>(undefined);
  const aoEscolher = useRef(onEscolher);
  useLayoutEffect(() => {
    aoEscolher.current = onEscolher;
  });
  // A escolha feita e ainda não chegada à tela (vale enquanto o `valor` for o mesmo de quando se clicou).
  const [pedido, setPedido] = useState<{ id: string; de: string } | null>(null);
  const mostrado = pedido && pedido.de === valor ? pedido.id : valor;

  useEffect(() => {
    const lista = relogios.current;
    return () => {
      lista.forEach((r) => window.clearTimeout(r));
      window.clearTimeout(limpar.current);
    };
  }, []);

  const escolher = (id: string) => {
    if (id === mostrado) return;
    setPedido({ id, de: valor });
    window.clearTimeout(limpar.current);
    relogios.current.push(window.setTimeout(() => startTransition(() => aoEscolher.current(id)), ESPERA));
    // Se a escolha não pegou (o valor não mudou), o destaque volta ao que vale.
    limpar.current = window.setTimeout(() => setPedido(null), ESPERA + DESLIZE + 400);
  };

  // Setas trocam de aba, como numa lista de abas de verdade.
  const teclas = (e: React.KeyboardEvent, i: number) => {
    const passo = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!passo) return;
    e.preventDefault();
    const proxima = opcoes[(i + passo + opcoes.length) % opcoes.length];
    escolher(proxima.id);
    caixa.current?.querySelectorAll<HTMLButtonElement>('button')[opcoes.indexOf(proxima)]?.focus();
  };

  return (
    <div
      ref={caixa}
      role={papel === 'tab' ? 'tablist' : 'radiogroup'}
      aria-label={rotulo}
      className={`relative ${cheio ? 'grid auto-cols-fr grid-flow-col' : 'inline-flex flex-wrap'} gap-0.5 rounded-full bg-azul-claro p-1 ${className}`}
    >
      <span
        ref={marca}
        aria-hidden
        className={`pointer-events-none absolute top-0 left-0 rounded-full bg-azul opacity-0 shadow-[0_2px_6px_rgb(49_39_131/0.3)] will-change-transform ${TRANSICAO_DESLIZE}`}
      />
      {opcoes.map((o, i) => {
        const ativo = o.id === mostrado;
        return (
          <button
            key={o.id}
            type="button"
            role={papel}
            aria-checked={papel === 'radio' ? ativo : undefined}
            aria-selected={papel === 'tab' ? ativo : undefined}
            tabIndex={ativo ? 0 : -1}
            data-escolhido={ativo}
            onClick={() => escolher(o.id)}
            onKeyDown={(e) => teclas(e, i)}
            className={`relative inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-[0.8125rem] font-bold whitespace-nowrap transition-colors duration-[420ms] ${ativo ? 'text-white' : 'text-azul hover:text-tinta'}`}
          >
            {o.rotulo}
          </button>
        );
      })}
    </div>
  );
}
