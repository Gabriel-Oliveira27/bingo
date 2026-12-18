'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import type { Site } from '@/domain/site';
import { pedir, textoDoErro } from './pedir';

/**
 * Os ajustes do site numa tela da administração. Cada mudança aparece na hora e vai ao servidor uma de cada vez, na ordem
 * dos cliques; se o servidor recusar, volta ao último que ele confirmou e mostra o erro.
 */
export function useAjustes(site: Site, aoMostrar?: (s: Site) => void) {
  const router = useRouter();
  const [atual, setAtual] = useState(site);
  const [erro, setErro] = useState<string | null>(null);
  const confirmado = useRef(site);
  const fila = useRef(Promise.resolve());
  const ultimo = useRef(site);

  function mostrar(s: Site) {
    ultimo.current = s;
    setAtual(s);
    aoMostrar?.(s);
  }

  function mudar(mudanca: Partial<Site>) {
    mostrar({ ...ultimo.current, ...mudanca });
    setErro(null);
    fila.current = fila.current.then(async () => {
      try {
        await pedir('/api/admin/site', 'PATCH', mudanca);
        confirmado.current = { ...confirmado.current, ...mudanca };
        router.refresh();
      } catch (e) {
        mostrar(confirmado.current);
        setErro(textoDoErro(e));
      }
    });
  }

  return { atual, erro, mudar };
}
