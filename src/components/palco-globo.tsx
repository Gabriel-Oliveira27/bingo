'use client';

import { useLayoutEffect, useRef, type ComponentProps, type RefObject } from 'react';
import { letraDo } from '@/domain/bingo';
import { Bola } from './bola';
import { Globo, type GloboApi, type SorteioNoGlobo } from './globo';

/**
 * O sorteio de uma bola, do começo ao fim:
 * parado → girando (a gaiola gira, para com a boca embaixo e a bola cai no copinho) → destaque (a bola sai do copinho
 * e fica grande ao lado do globo) → indo (voa para o histórico) → parado.
 */
export type FasePalco =
  | { tipo: 'parado' }
  | { tipo: 'girando'; sorteio: SorteioNoGlobo }
  | { tipo: 'destaque'; numero: number; duranteMs: number; doCopinho: boolean }
  | { tipo: 'indo'; numero: number };

/** Quanto dura o voo da bola até o histórico. */
export const IDA_MS = 550;
const CHEGADA_MS = 700;

type Props = {
  numeros: number[];
  total: number;
  fase: FasePalco;
  /** Lugar do histórico onde a bola pousa. */
  destino: RefObject<HTMLElement | null>;
} & Pick<ComponentProps<typeof Globo>, 'embalando' | 'aoGirar'>;

export function PalcoGlobo({ numeros, total, fase, destino, embalando, aoGirar }: Props) {
  const globo = useRef<GloboApi>(null);
  const bola = useRef<HTMLDivElement>(null);
  const numero = fase.tipo === 'destaque' || fase.tipo === 'indo' ? fase.numero : null;

  useLayoutEffect(() => {
    const el = bola.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    el.getAnimations().forEach((a) => a.cancel());
    const caixa = el.getBoundingClientRect();
    /** A bola grande levada para outro ponto da tela, com outro tamanho. `alto` ergue o caminho, em pixels. */
    const em = (p: { x: number; y: number; tamanho: number }, parte = 1, alto = 0) => {
      const dx = (p.x - caixa.left - caixa.width / 2) * parte;
      const dy = (p.y - caixa.top - caixa.height / 2) * parte - alto;
      const escala = 1 + (p.tamanho / caixa.width - 1) * parte;
      return `translate(${dx}px, ${dy}px) scale(${escala})`;
    };

    if (fase.tipo === 'destaque' && fase.doCopinho) {
      const de = globo.current?.copinho();
      if (!de) return;
      el.animate(
        [
          { transform: em(de), easing: 'cubic-bezier(0.3, 0, 0.4, 1)' },
          { transform: em(de, 0.45, caixa.height * 0.22), offset: 0.5, easing: 'cubic-bezier(0.2, 0.6, 0.3, 1)' },
          { transform: 'translate(0, 0) scale(1.06)', offset: 0.84, easing: 'ease-in-out' },
          { transform: 'none' },
        ],
        { duration: Math.min(CHEGADA_MS, fase.duranteMs * 0.8) },
      );
    } else if (fase.tipo === 'indo') {
      const alvo = destino.current?.getBoundingClientRect();
      if (!alvo) return;
      const para = { x: alvo.left + alvo.width / 2, y: alvo.top + alvo.height / 2, tamanho: alvo.width };
      el.animate([{ transform: 'none' }, { transform: em(para, 0.5, caixa.height * 0.12), offset: 0.5 }, { transform: em(para) }], {
        duration: IDA_MS,
        easing: 'cubic-bezier(0.5, 0, 0.3, 1)',
        fill: 'forwards',
      });
    }
  }, [fase, destino]);

  return (
    <div className="palco">
      <div className="palco-globo">
        <Globo
          ref={globo}
          numeros={numeros}
          total={total}
          sorteio={fase.tipo === 'girando' ? fase.sorteio : null}
          embalando={embalando}
          aoGirar={aoGirar}
        />
      </div>
      {numero !== null && (
        <div key={numero} ref={bola} className={`palco-bola ${fase.tipo === 'destaque' && !fase.doCopinho ? 'surgir' : ''}`}>
          <Bola numero={numero} total={total} tamanho="var(--bola)" />
        </div>
      )}
      <p className="sr-only" aria-live="assertive">
        {fase.tipo === 'destaque' ? `Saiu ${letraDo(fase.numero, total)} ${fase.numero}` : ''}
      </p>
    </div>
  );
}
