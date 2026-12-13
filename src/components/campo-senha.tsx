'use client';

import { useState } from 'react';
import { Icone } from './icones';

type Props = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'className'>;

/** Campo de senha com o botão de mostrar e esconder. */
export function CampoSenha(props: Props) {
  const [visivel, setVisivel] = useState(false);
  return (
    <span className="relative block">
      <input
        {...props}
        type={visivel ? 'text' : 'password'}
        className="campo pr-13"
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
        className="absolute inset-y-1 right-1 grid w-11 place-items-center rounded-[8px] text-azul hover:bg-azul-claro"
      >
        <Icone nome={visivel ? 'olhoFechado' : 'olho'} />
      </button>
    </span>
  );
}
