'use client';

import { useEffect, useState } from 'react';
import { Produto } from '@/components/desenhos';
import type { EstadoSala } from '@/server/salas';

type LugarVisto = EstadoSala['lugares'][number];

/** O desenho de cada um: o produto, quando é o computador, ou a inicial do nick. */
export function Figura({ lugar, n }: { lugar: LugarVisto; n: number }) {
  return (
    <span className="lugar-figura" data-cor={n % 10} aria-hidden>
      {lugar.figura !== null ? <Produto nivel={lugar.figura} /> : [...lugar.nome][0].toLocaleUpperCase('pt-BR')}
    </span>
  );
}

/** Os segundos que faltam, contando entre uma consulta e outra. */
export function useSegundos(restanteMs: number | null, versao: number) {
  const [fim, setFim] = useState<number | null>(null);
  const [agora, setAgora] = useState(0);
  // O prazo só muda quando a sala muda: acertar a cada consulta faria o relógio pular.
  useEffect(() => {
    setAgora(performance.now());
    setFim(restanteMs === null ? null : performance.now() + restanteMs);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [versao, restanteMs === null]);
  useEffect(() => {
    if (fim === null) return;
    const t = setInterval(() => setAgora(performance.now()), 250);
    return () => clearInterval(t);
  }, [fim]);
  return fim === null ? null : Math.max(0, Math.ceil((fim - agora) / 1000));
}
