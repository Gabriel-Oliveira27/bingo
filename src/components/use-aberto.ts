'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Um painel que abre por um botão e fecha com Esc, com um clique fora ou quando o foco sai. `caixa` vai no elemento que
 * contém os dois; `botao`, no botão, que recebe o foco de volta no Esc.
 */
export function useAberto() {
  const [aberto, setAberto] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);
  const botao = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!aberto) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setAberto(false);
      botao.current?.focus();
    };
    const fora = (e: Event) => {
      if (!caixa.current?.contains(e.target as Node)) setAberto(false);
    };
    window.addEventListener('keydown', tecla);
    window.addEventListener('pointerdown', fora);
    window.addEventListener('focusin', fora);
    return () => {
      window.removeEventListener('keydown', tecla);
      window.removeEventListener('pointerdown', fora);
      window.removeEventListener('focusin', fora);
    };
  }, [aberto]);

  return { aberto, setAberto, caixa, botao };
}
