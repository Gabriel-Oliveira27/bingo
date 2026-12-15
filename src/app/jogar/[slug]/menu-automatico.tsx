'use client';

import { useEffect, useRef } from 'react';
import { Interruptor } from '@/components/interruptor';

type Props = {
  ligado: boolean;
  enviando: boolean;
  erro: string | null;
  aoMudar: (ligar: boolean) => void;
  aoFechar: () => void;
};

/** O menu que cinco toques no símbolo do centro abrem: liga e desliga a marcação automática. */
export function MenuAutomatico({ ligado, enviando, erro, aoMudar, aoFechar }: Props) {
  const interruptor = useRef<HTMLButtonElement>(null);
  const fechar = useRef(aoFechar);
  fechar.current = aoFechar;
  useEffect(() => {
    const antes = document.activeElement as HTMLElement | null;
    interruptor.current?.focus({ preventScroll: true });
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && fechar.current();
    window.addEventListener('keydown', esc);
    return () => {
      window.removeEventListener('keydown', esc);
      antes?.focus?.({ preventScroll: true });
    };
  }, []);

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-tinta/60 p-3" onClick={aoFechar}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="t-automatico"
        className="surgir w-full max-w-md rounded-[24px] bg-white p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4">
          <h2 id="t-automatico" className="text-xl leading-tight font-extrabold text-azul">
            Marcação automática
          </h2>
          <Interruptor ref={interruptor} ligado={ligado} aoMudar={aoMudar} rotulo="Marcação automática" descritoPor="t-automatico-ajuda" disabled={enviando} />
        </div>
        <p id="t-automatico-ajuda" className="mt-2 leading-snug">
          Cada número seu que sair é marcado sozinho, até com o celular bloqueado. Você volta a marcar na mão quando quiser.
        </p>
        {erro && (
          <p role="alert" className="mt-3 text-sm font-bold text-vermelho-escuro">
            {erro}
          </p>
        )}
        <button type="button" className="botao botao-azul mt-5 w-full py-3" onClick={aoFechar}>
          Voltar para a cartela
        </button>
      </div>
    </div>
  );
}
