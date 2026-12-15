'use client';

import { useCallback, useEffect, useState } from 'react';
import { type Premio, PREMIOS } from '@/domain/premios';

type Saidos = Partial<Record<Premio, string[]>>;

/**
 * Com cartelas impressas, quem confere é que diz qual prêmio saiu e para quem. Fica anotado neste navegador, uma lista
 * por rodada, para o telão continuar certo se a página for recarregada. `rodada` nula: o evento não é de papel.
 */
export function useSaidosNoPapel(slug: string, rodada: number | null) {
  const chave = rodada === null ? null : `bingo:premios:${slug}:${rodada}`;
  const [saidos, setSaidos] = useState<Saidos>({});

  useEffect(() => {
    let lidos: Saidos = {};
    try {
      const guardado: unknown = chave && JSON.parse(localStorage.getItem(chave) ?? '{}');
      if (guardado && typeof guardado === 'object')
        lidos = Object.fromEntries(
          Object.entries(guardado).filter(([p, nomes]) => PREMIOS.some((x) => x === p) && Array.isArray(nomes) && nomes.every((n) => typeof n === 'string')),
        );
    } catch {}
    setSaidos(lidos);
  }, [chave]);

  const anotar = useCallback(
    (premio: Premio, nome: string) => {
      setSaidos((antes) => {
        const novos = { ...antes, [premio]: [...(antes[premio] ?? []), nome].filter(Boolean) };
        try {
          if (chave) localStorage.setItem(chave, JSON.stringify(novos));
        } catch {}
        return novos;
      });
    },
    [chave],
  );

  return { saidos, anotar };
}
