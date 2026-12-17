'use client';

import { useEffect, useState } from 'react';
import type { EstadoSala } from '@/server/salas';
import { semMovimento } from '../../jogos/partida';
import { comecarEncenacao, duracaoDo, naTela, receber, seguir, type Lance } from '../encenacao';

/**
 * A sala como aparece na mesa: quando chega uma versão nova, os lances dela acontecem um de cada vez. `lance` é o que está
 * acontecendo agora, ou nulo; `ultimo`, se depois dele não há mais nenhum esperando.
 */
export function useEncenacao(sala: EstadoSala): { cena: EstadoSala; lance: Lance | null; ultimo: boolean } {
  const [e, setE] = useState(() => comecarEncenacao(sala));
  // Ainda na mesma pintura: se a sala nova aparecesse por um instante, a pedra já estaria na mesa antes de voar.
  let atual = e;
  if (e.sala !== sala) {
    atual = receber(e, sala, typeof document !== 'undefined' && (document.hidden || semMovimento()));
    setE(atual);
  }
  const { quadro, fila } = atual;
  const n = quadro?.lance.n;
  useEffect(() => {
    if (!quadro) return;
    const t = setTimeout(() => setE(seguir), duracaoDo(quadro.lance, fila.length));
    return () => clearTimeout(t);
    // Um relógio para cada lance: a fila crescer no meio não recomeça a conta.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n]);
  return { cena: naTela(atual), lance: quadro?.lance ?? null, ultimo: !fila.length };
}
