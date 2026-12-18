'use client';

import { useState } from 'react';
import { Icone } from './icones';

type Props = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'className'> & {
  /** O campo das telas de entrada (login e convite): mais alto, com o cadeado à esquerda. */
  entrada?: boolean;
};

/** Campo de senha com o botão de mostrar e esconder. */
export function CampoSenha({ entrada = false, ...props }: Props) {
  const [visivel, setVisivel] = useState(false);
  return (
    <span className="relative block">
      {entrada && <Icone nome="cadeado" className="campo-entrada-icone" />}
      <input
        {...props}
        type={visivel ? 'text' : 'password'}
        className={entrada ? 'campo-entrada pr-14' : 'campo pr-13'}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
      />
      <button
        type="button"
        aria-label={visivel ? 'Esconder senha' : 'Mostrar senha'}
        aria-pressed={visivel}
        // Não tira o foco do campo: dá para espiar a senha no meio da digitação.
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setVisivel((v) => !v)}
        className={
          entrada
            ? 'absolute inset-y-1 right-1 grid w-11 place-items-center rounded-lg text-tinta/70 hover:bg-azul-claro hover:text-azul'
            : 'absolute inset-y-1 right-1 grid w-11 place-items-center rounded-[8px] text-azul hover:bg-azul-claro'
        }
      >
        <Icone nome={visivel ? 'olhoFechado' : 'olho'} />
      </button>
    </span>
  );
}
