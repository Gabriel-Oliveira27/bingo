'use client';

import { useEffect } from 'react';

/** Não deixa a tela apagar enquanto `ligada` (só onde o navegador permite: https ou localhost). */
export function useTelaAcesa(ligada: boolean) {
  useEffect(() => {
    if (!ligada || !('wakeLock' in navigator)) return;
    let trava: WakeLockSentinel | null = null;
    let ativo = true;
    const pedir = () => {
      if (document.visibilityState !== 'visible') return;
      navigator.wakeLock
        .request('screen')
        .then((t) => {
          if (ativo) trava = t;
          else void t.release();
        })
        .catch(() => {});
    };
    pedir();
    document.addEventListener('visibilitychange', pedir);
    return () => {
      ativo = false;
      document.removeEventListener('visibilitychange', pedir);
      void trava?.release();
    };
  }, [ligada]);
}
