'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';

/** Depois disso sem a tela trocar, a barra desiste (um link que não navegou, uma troca que falhou). */
const DESISTE_EM = 20_000;

/** Verdadeiro só depois de `atraso` ms com `ativo` ligado: trocas rápidas não piscam nada. */
function useDepoisDe(ativo: boolean, atraso: number) {
  const [passou, setPassou] = useState(false);
  useEffect(() => {
    if (!ativo) return;
    const t = setTimeout(() => setPassou(true), atraso);
    return () => {
      clearTimeout(t);
      setPassou(false);
    };
  }, [ativo, atraso]);
  return ativo && passou;
}

/**
 * A faixa fina no alto enquanto a tela troca (vinda da Central Z): acende no clique de um link do próprio site e some
 * quando o endereço muda. Só aparece se a troca passar de 300 ms e não mostra número (o tempo de uma página do servidor
 * não dá para medir). Fica de fora: link externo, aba nova, download, `/api/`, o mesmo endereço e o que só muda o `#`.
 */
export function BarraNavegacao() {
  const caminho = usePathname();
  const busca = useSearchParams().toString();
  const aqui = `${caminho}?${busca}`;
  // O endereço de onde o clique saiu: enquanto a tela continuar nele, a troca está a caminho.
  const [saindoDe, setSaindoDe] = useState<string | null>(null);
  if (saindoDe !== null && saindoDe !== aqui) setSaindoDe(null);
  const carregando = saindoDe === aqui;
  const visivel = useDepoisDe(carregando, 300);

  useEffect(() => {
    const clique = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.('a');
      if (!a?.href || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
      if (url.pathname === location.pathname && url.search === location.search) return;
      setSaindoDe(`${location.pathname}?${new URLSearchParams(location.search).toString()}`);
    };
    document.addEventListener('click', clique, true);
    return () => document.removeEventListener('click', clique, true);
  }, []);

  useEffect(() => {
    if (!carregando) return;
    const t = setTimeout(() => setSaindoDe(null), DESISTE_EM);
    return () => clearTimeout(t);
  }, [carregando]);

  if (!visivel) return null;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-1 overflow-hidden bg-ouro/30">
      <div className="indeterminado h-full w-1/3 bg-ouro" />
    </div>
  );
}
