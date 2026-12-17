'use client';

import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { FrenteCarta, VersoCarta } from '@/components/carta-baralho';
import { nomeDaCarta, valorDe, type Carta } from '@/domain/jogos/baralho';
import { semMovimento } from './partida';

/**
 * O que as paciências têm em comum: levar cada carta para o lugar dela, arrastar, andar pelo teclado e dar as cartas. A
 * regra de cada jogo fica com a tela dele. Uma `peca` é o número que identifica a carta na mesa; com dois baralhos, há duas
 * peças com a mesma carta.
 */

/** O mesmo tempo de .carta em jogos.css. */
export const MOVER_MS = 260;
/** Altura da carta em larguras de carta. */
export const PROPORCAO = 1.4;

export type Lugar = { x: number; y: number; z: number; aberta: boolean };
export type Area<D> = { destino: D; x: number; y: number; largura: number; altura: number };

/** A medida da mesa, refeita quando a janela ou o zoom mudam. */
export function useMedidas<M>(medir: (largura: number, altura: number) => M) {
  const palco = useRef<HTMLDivElement>(null);
  const [medidas, setMedidas] = useState<M | null>(null);
  const conta = useRef(medir);
  useLayoutEffect(() => {
    const el = palco.current!;
    const ver = () => setMedidas(conta.current(el.clientWidth, el.clientHeight));
    ver();
    const olho = new ResizeObserver(ver);
    olho.observe(el);
    return () => olho.disconnect();
  }, []);
  return [palco, medidas] as const;
}

type Opcoes<D> = {
  palco: React.RefObject<HTMLDivElement | null>;
  /** Onde cada carta fica. Nulo enquanto não há mesa ou medida. */
  onde: Map<number, Lugar> | null;
  /** Largura da carta. */
  c: number;
  /** De onde saem as cartas quando a mesa é dada. */
  monte: { x: number; y: number };
  /** A ordem em que elas são dadas. */
  ordem: () => Map<number, number>;
  /** A carta e as que andam com ela. Vazio se ela não sai do lugar. */
  grupoDa: (peca: number) => number[];
  /** Onde soltar a carta vale. */
  areas: (peca: number) => Area<D>[];
  /** Tenta a jogada. Falso: a regra não deixa. */
  levar: (peca: number, destino: D) => boolean;
  /** Um toque ou clique sem arrastar. */
  tocar: (peca: number) => void;
  /** Chamado ao pegar uma carta, para liberar o som. */
  aoPegar: () => void;
  travada: boolean;
};

export function useMesaDeCartas<D>(opcoes: Opcoes<D>) {
  const { palco, onde, c, monte } = opcoes;
  const cartas = useRef(new Map<number, HTMLElement>());
  const arrastou = useRef(false);
  const soltarArrasto = useRef<(() => void) | null>(null);
  const timerZ = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  /** Faz a próxima arrumação parecer que as cartas estão sendo dadas. */
  const dando = useRef(false);
  const [foco, setFoco] = useState<number | null>(null);
  const atual = useRef(opcoes);
  useLayoutEffect(() => {
    atual.current = opcoes;
  });

  /** Leva cada carta para o lugar dela. As que se mexem passam por cima das outras até chegar. */
  const assentar = useCallback(() => {
    if (!onde) return;
    const dar = dando.current && !semMovimento();
    dando.current = false;
    if (dar) {
      for (const el of cartas.current.values()) {
        el.style.transition = 'none';
        el.style.transform = `translate3d(${monte.x}px, ${monte.y}px, 0)`;
      }
      // Aplica a posição de saída antes de animar.
      void palco.current?.offsetHeight;
    }
    const ordem = dar ? atual.current.ordem() : null;
    let demora = 0;
    for (const [peca, l] of onde) {
      const el = cartas.current.get(peca);
      if (!el) continue;
      const atraso = (ordem?.get(peca) ?? 0) * 13;
      const para = `translate3d(${l.x}px, ${l.y}px, 0)`;
      const mexe = el.style.transform !== para;
      el.style.transition = '';
      el.style.transitionDelay = `${atraso}ms`;
      el.style.transform = para;
      el.style.zIndex = String(mexe ? 200 + l.z : l.z);
      if (mexe) demora = Math.max(demora, atraso + MOVER_MS);
    }
    clearTimeout(timerZ.current);
    timerZ.current = setTimeout(() => {
      for (const [peca, l] of onde) {
        const el = cartas.current.get(peca);
        if (!el) continue;
        el.style.zIndex = String(l.z);
        el.style.transitionDelay = '';
      }
    }, demora + 20);
  }, [onde, monte.x, monte.y, palco]);

  useLayoutEffect(assentar, [assentar]);
  useEffect(
    () => () => {
      clearTimeout(timerZ.current);
      soltarArrasto.current?.();
    },
    [],
  );

  /** Sem lugar para ir: a carta balança. */
  function negar(peca: number) {
    const el = cartas.current.get(peca)?.firstElementChild;
    el?.animate?.([{ translate: '0' }, { translate: '-5% 0' }, { translate: '5% 0' }, { translate: '0' }], { duration: semMovimento() ? 0 : 220 });
  }

  const pecaDo = (alvo: EventTarget) => {
    const n = (alvo as HTMLElement).closest<HTMLElement>('[data-carta]')?.dataset.carta;
    return n === undefined ? null : Number(n);
  };

  function aoApontar(e: React.PointerEvent) {
    arrastou.current = false;
    const peca = pecaDo(e.target);
    if (peca === null || e.button !== 0 || !onde || opcoes.travada || soltarArrasto.current) return;
    const grupo = opcoes.grupoDa(peca);
    if (!grupo.length) return;
    const [x0, y0] = [e.clientX, e.clientY];
    const dedo = e.pointerId;
    const daqui = onde.get(peca)!;

    const mexer = (m: PointerEvent) => {
      if (m.pointerId !== dedo) return;
      const [dx, dy] = [m.clientX - x0, m.clientY - y0];
      if (!arrastou.current && Math.hypot(dx, dy) < 6) return;
      arrastou.current = true;
      clearTimeout(timerZ.current);
      grupo.forEach((p, i) => {
        const el = cartas.current.get(p)!;
        const l = onde.get(p)!;
        el.dataset.arrastando = 'true';
        el.style.transition = 'none';
        el.style.transform = `translate3d(${l.x + dx}px, ${l.y + dy}px, 0)`;
        el.style.zIndex = String(500 + i);
      });
    };
    const limpar = () => {
      window.removeEventListener('pointermove', mexer);
      window.removeEventListener('pointerup', largar);
      window.removeEventListener('pointercancel', cancelar);
      for (const p of grupo) delete cartas.current.get(p)?.dataset.arrastando;
      soltarArrasto.current = null;
    };
    const cancelar = (m?: PointerEvent) => {
      if (m && m.pointerId !== dedo) return;
      limpar();
      if (arrastou.current) assentar();
    };
    const largar = (m: PointerEvent) => {
      if (m.pointerId !== dedo) return;
      limpar();
      if (!arrastou.current) return;
      const x = daqui.x + m.clientX - x0;
      const y = daqui.y + m.clientY - y0;
      // Vale o destino permitido que a carta mais cobre.
      let melhor: { destino: D; area: number } | null = null;
      for (const a of atual.current.areas(peca)) {
        const largura = Math.min(x + c, a.x + a.largura) - Math.max(x, a.x);
        const altura = Math.min(y + c * PROPORCAO, a.y + a.altura) - Math.max(y, a.y);
        const area = largura > 0 && altura > 0 ? largura * altura : 0;
        if (area > (melhor?.area ?? 0)) melhor = { destino: a.destino, area };
      }
      if (!melhor || !atual.current.levar(peca, melhor.destino)) assentar();
    };
    window.addEventListener('pointermove', mexer);
    window.addEventListener('pointerup', largar);
    window.addEventListener('pointercancel', cancelar);
    soltarArrasto.current = () => cancelar();
    opcoes.aoPegar();
  }

  function aoClicar(e: React.MouseEvent) {
    const peca = pecaDo(e.target);
    if (peca !== null && !arrastou.current && !opcoes.travada && opcoes.grupoDa(peca).length) {
      setFoco(peca);
      opcoes.tocar(peca);
    }
    arrastou.current = false;
  }

  /** Setas andam até a carta mais próxima naquele lado. Devolve a carta em que a tecla foi apertada, se não era seta. */
  function aoTeclar(e: React.KeyboardEvent): number | null {
    const peca = pecaDo(e.target);
    if (peca === null || !onde || e.ctrlKey || e.metaKey || e.altKey) return null;
    const lado = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!lado) return peca;
    e.preventDefault();
    const aqui = onde.get(peca)!;
    let perto: { peca: number; longe: number } | null = null;
    for (const [p, l] of onde) {
      if (p === peca || !opcoes.grupoDa(p).length) continue;
      const [dx, dy] = [l.x - aqui.x, l.y - aqui.y];
      const adiante = dx * lado[0] + dy * lado[1];
      if (adiante <= 1) continue;
      const longe = adiante + 2.5 * Math.abs(dx * lado[1] + dy * lado[0]);
      if (!perto || longe < perto.longe) perto = { peca: p, longe };
    }
    if (perto) {
      setFoco(perto.peca);
      cartas.current.get(perto.peca)?.focus();
    }
    return null;
  }

  return {
    cartas: cartas.current,
    foco,
    negar,
    aoApontar,
    aoClicar,
    aoTeclar,
    /** Para quando a mesa é trocada por outra, recém-dada. */
    prepararParaDar: useCallback(() => {
      soltarArrasto.current?.();
      dando.current = true;
      setFoco(null);
    }, []),
  };
}

type PropsCarta = {
  peca: number;
  carta: Carta;
  aberta: boolean;
  /** Pode sair do lugar. */
  solta: boolean;
  noTeclado: boolean;
  pista: boolean;
  guardar: Map<number, HTMLElement>;
};

/** Uma carta. O lugar dela na mesa é posto por `assentar`, fora do React, para o arrasto não desenhar tudo de novo. */
export const CartaDaMesa = memo(function CartaDaMesa({ peca, carta, aberta, solta, noTeclado, pista, guardar }: PropsCarta) {
  return (
    <button
      ref={(el) => {
        if (el) guardar.set(peca, el);
        else guardar.delete(peca);
      }}
      type="button"
      className="carta"
      data-carta={peca}
      data-aberta={aberta}
      data-solta={solta}
      data-pista={pista}
      data-figura={valorDe(carta) > 10}
      tabIndex={noTeclado ? 0 : -1}
      aria-hidden={!aberta}
      aria-label={aberta ? nomeDaCarta(carta) : undefined}
    >
      <span className="carta-giro">
        <FrenteCarta carta={carta} />
        <VersoCarta />
      </span>
    </button>
  );
});
