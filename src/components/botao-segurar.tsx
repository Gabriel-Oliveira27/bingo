'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

const SEGURAR_MS = 1500;

type Props = {
  /** O botão encheu. */
  aoCompletar: () => void;
  disabled?: boolean;
  className?: string;
  children: ReactNode;
};

/**
 * Botão que só vale segurando até encher, com o mouse, o dedo, Espaço ou Enter. É para o que não dá para desfazer: um
 * clique sem querer, ou a tecla de sortear apertada por hábito, não faz nada.
 */
export function BotaoSegurar({ aoCompletar, disabled, className = '', children }: Props) {
  const [segurando, setSegurando] = useState(false);
  const [dica, setDica] = useState<'segure' | 'de-novo' | null>(null);
  const espera = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const completar = useRef(aoCompletar);
  completar.current = aoCompletar;

  const comecar = () => {
    if (disabled || segurando) return;
    setSegurando(true);
    setDica(null);
    clearTimeout(espera.current);
    espera.current = setTimeout(() => {
      setSegurando(false);
      completar.current();
    }, SEGURAR_MS);
  };
  const largar = () => {
    if (!segurando) return;
    clearTimeout(espera.current);
    setSegurando(false);
    setDica('segure');
  };
  useEffect(() => () => clearTimeout(espera.current), []);

  return (
    <span className="grid gap-1.5">
      <button
        type="button"
        disabled={disabled}
        className={`botao relative touch-none overflow-hidden select-none ${className}`}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          comecar();
        }}
        onPointerUp={largar}
        onPointerCancel={largar}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if (e.key !== ' ' && e.key !== 'Enter') return;
          e.preventDefault();
          if (!e.repeat) comecar();
        }}
        onKeyUp={(e) => (e.key === ' ' || e.key === 'Enter') && (e.preventDefault(), largar())}
        onBlur={largar}
        onClick={(e) => {
          // Leitor de tela aciona sem apertar nada, então não tem como segurar: pede uma segunda vez.
          if (e.detail !== 0) return;
          if (dica === 'de-novo') aoCompletar();
          else setDica('de-novo');
        }}
      >
        <span
          aria-hidden
          className="absolute inset-0 origin-left bg-vermelho-escuro"
          style={{ transform: `scaleX(${segurando ? 1 : 0})`, transition: `transform ${segurando ? SEGURAR_MS : 180}ms linear` }}
        />
        <span className="relative inline-flex items-center gap-2">{children}</span>
      </button>
      <span role="status" className="min-h-5 text-center text-sm font-semibold">
        {segurando ? 'Continue segurando…' : dica === 'segure' ? 'Segure o botão até ele encher.' : dica === 'de-novo' ? 'Acione de novo para confirmar.' : ''}
      </span>
    </span>
  );
}
