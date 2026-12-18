'use client';

import { useLayoutEffect, useRef } from 'react';

/**
 * O destaque que desliza até o item escolhido (a pílula das abas, o sublinhado da administração), como no seletor da escala
 * da Central Z. `caixa` vai no elemento com `position: relative` que contém os itens; `marca`, num <span> absoluto dentro
 * dela, com a transição no CSS. A cada desenho, e quando a caixa muda de tamanho, a marca vai para o item que casa com o
 * `seletor`; a primeira vez entra no lugar, sem animar. Sem item escolhido, ela some. `soLargura`: a altura fica com o CSS
 * (um sublinhado).
 */
export function useDeslize<C extends HTMLElement = HTMLElement>(seletor: string, soLargura = false) {
  const caixa = useRef<C>(null);
  const marca = useRef<HTMLSpanElement>(null);
  const posta = useRef(false);

  useLayoutEffect(() => {
    const el = caixa.current;
    const m = marca.current;
    if (!el || !m) return;
    const medir = () => {
      const alvo = el.querySelector<HTMLElement>(seletor);
      if (!alvo) {
        m.style.opacity = '0';
        posta.current = false;
        return;
      }
      const primeira = !posta.current;
      if (primeira) m.style.transition = 'none';
      m.style.opacity = '1';
      m.style.width = `${alvo.offsetWidth}px`;
      if (soLargura) m.style.transform = `translateX(${alvo.offsetLeft}px)`;
      else {
        m.style.height = `${alvo.offsetHeight}px`;
        m.style.transform = `translate(${alvo.offsetLeft}px, ${alvo.offsetTop}px)`;
      }
      if (primeira) {
        void m.offsetWidth; // aplica a posição antes de devolver a transição
        m.style.transition = '';
        posta.current = true;
      }
    };
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(el);
    return () => observador.disconnect();
  });

  return { caixa, marca };
}

/** A curva e a duração do deslize (Central Z): rápido no começo, assentando devagar. */
export const TRANSICAO_DESLIZE =
  '[transition:transform_420ms_cubic-bezier(0.22,1,0.36,1),width_420ms_cubic-bezier(0.22,1,0.36,1),height_300ms_ease] motion-reduce:transition-none';
