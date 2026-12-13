'use client';

import { useEffect, useRef, useState } from 'react';
import { nomeDaTecla, problemaNaTecla } from '@/domain/jogo';

type Props = {
  rotulo: string;
  valor: string;
  /** Tecla já usada pela outra ação: não pode repetir. */
  ocupada: string;
  aoMudar: (code: string) => void;
};

/** Escolhe uma tecla apertando ela. Esc desiste. */
export function CampoTecla({ rotulo, valor, ocupada, aoMudar }: Props) {
  const [ouvindo, setOuvindo] = useState(false);
  const [problema, setProblema] = useState<string | null>(null);
  const mudar = useRef(aoMudar);
  mudar.current = aoMudar;

  useEffect(() => {
    if (!ouvindo) return;
    const tecla = (e: KeyboardEvent) => {
      // Modificadores sozinhos não contam; a pessoa pode estar só apoiando a mão.
      if (['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'AltGraph'].includes(e.key)) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.code === 'Escape') {
        setProblema(null);
        setOuvindo(false);
        return;
      }
      const p = e.code === ocupada ? `${nomeDaTecla(e.code)} já é a outra tecla. Escolha uma diferente.` : problemaNaTecla(e.code);
      setProblema(p);
      if (p) return;
      mudar.current(e.code);
      setOuvindo(false);
    };
    window.addEventListener('keydown', tecla, true);
    return () => window.removeEventListener('keydown', tecla, true);
  }, [ouvindo, ocupada]);

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <span className="font-bold text-azul">{rotulo}</span>
        <button
          type="button"
          aria-label={ouvindo ? `${rotulo}: aperte a tecla` : `${rotulo}: ${nomeDaTecla(valor)}. Trocar`}
          onClick={() => {
            setProblema(null);
            setOuvindo((o) => !o);
          }}
          onBlur={() => {
            setOuvindo(false);
            setProblema(null);
          }}
          className="tecla"
          data-ouvindo={ouvindo}
        >
          {ouvindo ? 'Aperte a tecla' : nomeDaTecla(valor)}
        </button>
      </div>
      {problema && (
        <p role="alert" className="mt-1.5 text-right text-sm font-semibold text-vermelho-escuro">
          {problema}
        </p>
      )}
    </div>
  );
}
