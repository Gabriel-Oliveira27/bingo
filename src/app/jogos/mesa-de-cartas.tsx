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

/** Em centésimos: o navegador arredonda o que guarda, e a comparação com o que já estava precisa bater. */
const em = (x: number, y: number) => `translate(${Math.round(x * 100) / 100}px, ${Math.round(y * 100) / 100}px)`;

/** Quanto uma carta leva para chegar perto; as que vão longe levam um pouco mais. */
export const MOVER_MS = 260;
const LONGE_MS = 200;
/** De quanto em quanto tempo sai uma carta quando a mesa é dada. */
const DAR_MS = 22;
/** Altura da carta em larguras de carta. */
export const PROPORCAO = 1.4;

export type Lugar = { x: number; y: number; z: number; aberta: boolean };
/** `ponta`: a carta que está lá, para acender enquanto a pessoa arrasta. */
export type Area<D> = { destino: D; x: number; y: number; largura: number; altura: number; ponta?: number };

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
  /** Quanto cada carta espera para sair na próxima arrumação. */
  const atrasos = useRef<Map<number, number> | null>(null);
  /** Até quando cada carta está no ar ou virando: ninguém mexe nela antes. */
  const noAr = useRef(new Map<number, number>());
  /** Como cada carta estava da última vez: de frente ou de costas. */
  const deFrente = useRef(new Map<number, boolean>());
  const [foco, setFoco] = useState<number | null>(null);
  const atual = useRef(opcoes);
  useLayoutEffect(() => {
    atual.current = opcoes;
  });

  /** Leva cada carta para o lugar dela. As que se mexem passam por cima das outras até chegar. */
  const assentar = useCallback(() => {
    if (!onde) return;
    const parado = semMovimento();
    const dar = dando.current && !parado;
    const espera = parado ? null : dar ? new Map([...atual.current.ordem()].map(([peca, i]) => [peca, i * DAR_MS])) : atrasos.current;
    dando.current = false;
    atrasos.current = null;
    if (dar) {
      noAr.current.clear();
      for (const el of cartas.current.values()) {
        el.style.transition = 'none';
        el.style.transform = em(monte.x, monte.y);
      }
      // Aplica a posição de saída antes de animar.
      void palco.current?.offsetHeight;
    }
    const agora = performance.now();
    /** Numa cena, quem não está nela só se ajeita por baixo, e a carta descoberta vira quando a última tiver saído. */
    const figurante = (peca: number) => !!espera && !espera.has(peca);
    const ultimaSai = espera?.size ? Math.max(...espera.values()) : 0;
    const viram: { peca: number; el: HTMLElement; aberta: boolean }[] = [];
    const mexem: { peca: number; el: HTMLElement; l: Lugar; atraso: number; ms: number }[] = [];
    for (const [peca, l] of onde) {
      const el = cartas.current.get(peca);
      if (!el) continue;
      const virou = deFrente.current.has(peca) && deFrente.current.get(peca) !== l.aberta;
      deFrente.current.set(peca, l.aberta);
      const para = em(l.x, l.y);
      if (virou) viram.push({ peca, el, aberta: l.aberta });
      if (el.style.transform === para) {
        // Ainda chegando de uma jogada anterior: fica por cima até pousar.
        if ((noAr.current.get(peca) ?? 0) < agora) el.style.zIndex = String(l.z);
        continue;
      }
      const [x, y] = (/translate\((-?[\d.]+)px, (-?[\d.]+)px/.exec(el.style.transform) ?? [0, l.x, l.y]).slice(1).map(Number);
      const ms = MOVER_MS + Math.min(1, Math.hypot(l.x - x, l.y - y) / (c * 8 || 1)) * LONGE_MS;
      mexem.push({ peca, el, l, atraso: espera?.get(peca) ?? 0, ms });
      el.style.transform = para;
    }
    // Quem sai depois passa por cima. Até a vez dela, cada carta continua na altura em que estava.
    mexem.sort((a, b) => a.atraso - b.atraso || a.l.z - b.l.z);
    let demora = 0;
    mexem.forEach(({ peca, el, l, atraso, ms }, i) => {
      el.style.transition = `transform ${ms}ms cubic-bezier(0.25, 0.9, 0.35, 1) ${atraso}ms, z-index 0s linear ${atraso}ms`;
      el.style.zIndex = String(figurante(peca) ? l.z : 200 + i);
      noAr.current.set(peca, agora + atraso + ms);
      demora = Math.max(demora, atraso + ms);
      if (parado || figurante(peca)) return;
      const giro = el.querySelector('.carta-giro');
      // Um salto: sobe, cresce e pousa.
      if (espera || mexem.length <= 13) giro?.animate([{ translate: '0 0', scale: 1 }, { translate: '0 -9%', scale: 1.09, offset: 0.45 }, { translate: '0 0', scale: 1 }], { duration: ms, delay: atraso, easing: 'ease-in-out' });
      // Dada: vem de costas e vira quando chega.
      if (dar && l.aberta) {
        el.dataset.vira = 'true';
        demora = Math.max(demora, atraso + ms + 260);
        noAr.current.set(peca, agora + atraso + ms + 260);
        giro?.animate([{ transform: 'rotateY(180deg)' }, { transform: 'rotateY(180deg)', offset: 0.55 }, { transform: 'rotateY(0deg)' }], { duration: ms + 260, delay: atraso, fill: 'backwards', easing: 'ease-in-out' });
      }
    });
    // Só a carta que está virando tem dois lados (data-vira): parada, ela é uma folha só, e o celular agradece.
    if (!dar && !parado)
      for (const { peca, el, aberta } of viram) {
        const voo = mexem.find((m) => m.peca === peca);
        const delay = figurante(peca) ? ultimaSai + 150 : voo ? voo.atraso + voo.ms * 0.25 : 130;
        el.dataset.vira = 'true';
        demora = Math.max(demora, delay + 300);
        noAr.current.set(peca, Math.max(noAr.current.get(peca) ?? 0, agora + delay + 300));
        const [de, para] = aberta ? ['rotateY(180deg)', 'rotateY(0deg)'] : ['rotateY(0deg)', 'rotateY(180deg)'];
        el.querySelector('.carta-giro')?.animate([{ transform: de }, { transform: para }], { duration: 300, delay, fill: 'backwards', easing: 'ease-in-out' });
      }
    clearTimeout(timerZ.current);
    // Uma jogada rápida pode chegar com cartas da anterior ainda no ar: essas ficam para a próxima arrumada.
    for (const t of noAr.current.values()) demora = Math.max(demora, t - agora);
    timerZ.current = setTimeout(() => {
      for (const [peca, l] of onde) {
        const el = cartas.current.get(peca);
        if (!el) continue;
        el.style.transition = '';
        el.style.zIndex = String(l.z);
        delete el.dataset.vira;
      }
    }, demora + 30);
  }, [onde, c, monte.x, monte.y, palco]);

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
      if (!arrastou.current) for (const a of atual.current.areas(peca)) if (a.ponta !== undefined) cartas.current.get(a.ponta)?.setAttribute('data-alvo', 'true');
      arrastou.current = true;
      clearTimeout(timerZ.current);
      grupo.forEach((p, i) => {
        const el = cartas.current.get(p)!;
        const l = onde.get(p)!;
        el.dataset.arrastando = 'true';
        el.style.transition = 'none';
        el.style.transform = em(l.x + dx, l.y + dy);
        el.style.zIndex = String(500 + i);
      });
    };
    const limpar = () => {
      window.removeEventListener('pointermove', mexer);
      window.removeEventListener('pointerup', largar);
      window.removeEventListener('pointercancel', cancelar);
      for (const p of grupo) delete cartas.current.get(p)?.dataset.arrastando;
      for (const el of cartas.current.values()) if (el.dataset.alvo) delete el.dataset.alvo;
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
    /** A próxima arrumação acontece aos poucos: quanto cada carta espera para sair, em ms. */
    encenar: useCallback((espera: Map<number, number>) => {
      atrasos.current = espera;
    }, []),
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
  /** Está na sequência que acabou de fechar: a posição nela, do rei (0) ao ás. */
  brilha?: number;
  guardar: Map<number, HTMLElement>;
};

/** Uma carta. O lugar dela na mesa é posto por `assentar`, fora do React, para o arrasto não desenhar tudo de novo. */
export const CartaDaMesa = memo(function CartaDaMesa({ peca, carta, aberta, solta, noTeclado, pista, brilha, guardar }: PropsCarta) {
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
      data-brilha={brilha !== undefined}
      data-figura={valorDe(carta) > 10}
      tabIndex={noTeclado ? 0 : -1}
      aria-hidden={!aberta}
      aria-label={aberta ? nomeDaCarta(carta) : undefined}
    >
      <span className="carta-giro" style={{ '--i': brilha } as React.CSSProperties}>
        <FrenteCarta carta={carta} />
        <VersoCarta />
      </span>
    </button>
  );
});
