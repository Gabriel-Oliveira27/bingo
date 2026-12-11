'use client';

import { useMemo } from 'react';

/** Gerador pseudoaleatório fixo, para os enfeites saírem iguais no servidor e no navegador. */
function semente(s: number) {
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

// Sem vermelho: a festa acontece sobre o vermelho e o confete sumiria.
const CORES = ['#ffffff', '#f2b705', '#312783', '#fdecec', '#ffffff'];

/** Chuva de confete para o BINGO. */
export function Confete({ quantidade = 130 }: { quantidade?: number }) {
  const pedacos = useMemo(() => {
    const r = semente(11);
    return Array.from({ length: quantidade }, (_, i) => ({
      '--x': `${r() * 100}%`,
      '--cor': CORES[i % CORES.length],
      '--d': `${2.5 + r() * 2.5}s`,
      '--a': `${-r() * 4}s`,
      '--vento': `${(r() - 0.5) * 30}vw`,
      '--giro': `${(r() - 0.5) * 1440}deg`,
    }));
  }, [quantidade]);
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {pedacos.map((s, i) => (
        <span key={i} className="confete" style={s as React.CSSProperties} />
      ))}
    </div>
  );
}
