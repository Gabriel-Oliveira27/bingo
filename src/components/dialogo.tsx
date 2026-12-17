'use client';

import { useEffect, useRef } from 'react';

type Props = {
  /** Id do título, dentro do painel. */
  titulo: string;
  aoFechar: () => void;
  /** Escurece o que está atrás. */
  escuro?: boolean;
  className?: string;
  /** O que fica atrás do painel, como o confete. */
  atras?: React.ReactNode;
  children: React.ReactNode;
};

/** Um painel branco por cima da tela. Esc ou um clique fora também fecham. Mais alto que a janela, rola. */
export function Dialogo({ titulo, aoFechar, escuro = true, className = '', atras, children }: Props) {
  const painel = useRef<HTMLDivElement>(null);
  const atual = useRef(aoFechar);
  useEffect(() => {
    atual.current = aoFechar;
  });
  useEffect(() => {
    painel.current?.focus({ preventScroll: true });
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && atual.current();
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, []);
  return (
    <div
      className={`fixed inset-0 z-80 grid place-items-center overflow-y-auto p-[clamp(0.75rem,4vw,1.25rem)] ${escuro ? 'bg-tinta/55' : ''}`}
      onClick={(e) => e.target === e.currentTarget && aoFechar()}
    >
      {atras}
      <div
        ref={painel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titulo}
        tabIndex={-1}
        // O foco vai para o painel só para o leitor de tela: sem anel.
        style={{ outline: 'none' }}
        className={`no-claro surgir relative w-full rounded-[24px] bg-white p-[clamp(1.1rem,5vw,1.75rem)] text-tinta shadow-[0_30px_80px_-20px_rgb(0_0_0/0.6)] ${className}`}
      >
        {children}
      </div>
    </div>
  );
}
