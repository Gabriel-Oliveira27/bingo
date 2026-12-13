'use client';

import type { Ref } from 'react';

type Props = {
  ligado: boolean;
  aoMudar: (ligado: boolean) => void;
  rotulo: string;
  descritoPor?: string;
  disabled?: boolean;
  ref?: Ref<HTMLButtonElement>;
};

/** Liga e desliga com uma bola de bingo que rola de um lado para o outro. */
export function Interruptor({ ligado, aoMudar, rotulo, descritoPor, disabled, ref }: Props) {
  return (
    <button
      ref={ref}
      type="button"
      role="switch"
      aria-checked={ligado}
      aria-label={rotulo}
      aria-describedby={descritoPor}
      disabled={disabled}
      onClick={() => aoMudar(!ligado)}
      className="interruptor"
    >
      <span className="interruptor-bola" aria-hidden>
        <i />
      </span>
    </button>
  );
}
