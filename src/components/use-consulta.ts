'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Consulta uma rota JSON de tempos em tempos (o "tempo real" do croqui). Para enquanto a aba está escondida e volta a
 * consultar na hora quando ela aparece. `recarregar` força uma consulta (depois de uma ação); se já houver uma a
 * caminho, outra sai logo depois dela, para a tela não ficar um ciclo com o estado antigo.
 *
 * - `status`: último código HTTP (as telas tratam 401 e 404).
 * - `semConexao`: duas falhas seguidas (rede ou servidor fora do ar). Uma só não acende o aviso, para não piscar.
 * - `meioDaConsulta`: hora local no meio da última consulta bem-sucedida, para acertar o relógio com o do servidor.
 */
export function useConsulta<T>(url: string, intervaloMs = 1500) {
  const [dados, setDados] = useState<T | null>(null);
  const [status, setStatus] = useState<number | null>(null);
  const [falhas, setFalhas] = useState(0);
  const emAndamento = useRef(false);
  const deNovo = useRef(false);
  const meioDaConsulta = useRef(0);

  const recarregar = useCallback(async () => {
    if (emAndamento.current) {
      deNovo.current = true;
      return;
    }
    emAndamento.current = true;
    try {
      do {
        deNovo.current = false;
        try {
          const t0 = Date.now();
          const r = await fetch(url, { cache: 'no-store' });
          setStatus(r.status);
          if (r.ok) {
            const corpo = (await r.json()) as T;
            meioDaConsulta.current = (t0 + Date.now()) / 2;
            setDados(corpo);
            setFalhas(0);
          } else if (r.status >= 500) setFalhas((f) => f + 1);
          else setFalhas(0);
        } catch {
          setFalhas((f) => f + 1);
        }
      } while (deNovo.current);
    } finally {
      emAndamento.current = false;
    }
  }, [url]);

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    const ligar = () => {
      clearInterval(timer);
      if (document.visibilityState === 'visible') {
        void recarregar();
        timer = setInterval(recarregar, intervaloMs);
      }
    };
    ligar();
    document.addEventListener('visibilitychange', ligar);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', ligar);
    };
  }, [recarregar, intervaloMs]);

  return { dados, status, semConexao: falhas >= 2, erro: falhas >= 2, recarregar, meioDaConsulta };
}
