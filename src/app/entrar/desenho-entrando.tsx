'use client';

import { useEffect, useRef, useState } from 'react';
import { climaDeNatal } from '@/components/tema';

/*
 * O desenho do botão "Entrando": um único traço que é um anel girando, vira um controle de videogame, depois um naipe de
 * espadas (no clima de Natal, uma árvore) e, quando o servidor confirma, fecha num círculo com o check. Os contornos são amostrados no mesmo
 * número de pontos, a partir do topo e no sentido do relógio, e a transição liga ponto a ponto.
 */
const CONTORNOS = {
  anel: 'M24 7a17 17 0 1 1 0 34a17 17 0 1 1 0-34z',
  controle:
    'M24 14.5H33.5C41 14.5 44.2 24 45 31.5C45.6 38 39.5 39.5 36.3 34.8C34.7 32.4 33.5 31 31 31H17C14.5 31 13.3 32.4 11.7 34.8C8.5 39.5 2.4 38 3 31.5C3.8 24 7 14.5 14.5 14.5z',
  arvore: 'M24 5.5L33 17.5H29.5L37.5 28H33L41.5 39H27V44H21V39H6.5L15 28H10.5L18.5 17.5H15z',
  espadas: 'M24 5C31.5 12.5 41.5 18.5 41.5 27.5C41.5 36.5 31.5 38 27 32.5C27.3 37.5 28.8 40.8 31.5 43.5H16.5C19.2 40.8 20.7 37.5 21 32.5C16.5 38 6.5 36.5 6.5 27.5C6.5 18.5 16.5 12.5 24 5z',
} as const;
type Contorno = keyof typeof CONTORNOS;

const PONTOS = 132;
const MORFAR = 300;
// Quanto cada desenho fica parado na tela (ms).
const PAUSA: Record<Contorno, number> = { anel: 480, controle: 520, arvore: 580, espadas: 520 };
const CHECK_MS = 260;
const FIM_MS = 420;

type Ponto = readonly [number, number];
let amostras: Record<Contorno, Ponto[]> | null = null;

function amostrar() {
  if (amostras) return amostras;
  const um = (d: string) => {
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', d);
    const total = p.getTotalLength();
    return Array.from({ length: PONTOS }, (_, i): Ponto => {
      const q = p.getPointAtLength((total * i) / PONTOS);
      return [q.x, q.y];
    });
  };
  amostras = { anel: um(CONTORNOS.anel), controle: um(CONTORNOS.controle), arvore: um(CONTORNOS.arvore), espadas: um(CONTORNOS.espadas) };
  return amostras;
}

const suave = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

function caminho(a: Ponto[], b: Ponto[], t: number) {
  let d = '';
  for (let i = 0; i < PONTOS; i++)
    d += `${i ? 'L' : 'M'}${(a[i][0] + (b[i][0] - a[i][0]) * t).toFixed(2)} ${(a[i][1] + (b[i][1] - a[i][1]) * t).toFixed(2)}`;
  return d + 'z';
}

type Props = {
  /** O servidor confirmou: termina o desenho atual, mostra o check e chama `aoTerminar`. */
  pronto: boolean;
  aoTerminar: () => void;
};

export function DesenhoEntrando({ pronto, aoTerminar }: Props) {
  // O último desenho antes do check. Este botão só aparece depois de um clique, então o documento já existe.
  const [ultimo] = useState<Contorno>(() => (climaDeNatal() ? 'arvore' : 'espadas'));
  const traco = useRef<SVGPathElement>(null);
  const controle = useRef<SVGGElement>(null);
  const arvore = useRef<SVGGElement>(null);
  const check = useRef<SVGPathElement>(null);
  const prontoRef = useRef(pronto);
  prontoRef.current = pronto;
  const terminar = useRef(aoTerminar);
  terminar.current = aoTerminar;

  useEffect(() => {
    const p = amostrar();
    const ORDEM: Contorno[] = ['anel', 'controle', ultimo];
    const calmo = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let quadro = 0;
    let acabou = false;
    let atual: Contorno = 'anel';
    let indice = 0;
    let desde = performance.now();
    // 'parado' num desenho, 'indo' para o próximo, 'fechando' o círculo, 'check'.
    let etapa: 'parado' | 'indo' | 'fechando' | 'check' = calmo ? 'check' : 'parado';
    let deuVolta = false;

    const desenhar = (agora: number) => {
      const t = agora - desde;
      const mostrar = (g: SVGElement | null, valor: number) => g?.setAttribute('opacity', valor.toFixed(2));
      const proximo = ORDEM[(indice + 1) % ORDEM.length];

      if (etapa === 'parado') {
        traco.current?.setAttribute('d', caminho(p[atual], p[atual], 0));
        // Só o anel é um arco girando; os outros são contornos inteiros.
        traco.current?.setAttribute('stroke-dasharray', atual === 'anel' ? '30 70' : '100 0');
        traco.current?.setAttribute('transform', atual === 'anel' ? `rotate(${(t * 0.75) % 360} 24 24)` : '');
        mostrar(controle.current, atual === 'controle' ? 1 : 0);
        mostrar(arvore.current, atual === 'arvore' ? 1 : 0);
        if (atual === ultimo) deuVolta = true;
        // O anel só vira desenho quando completa a volta, para o traço não pular.
        const volta = 360 / 0.75;
        const pausa = atual === 'anel' ? Math.max(1, Math.round(PAUSA.anel / volta)) * volta : PAUSA[atual];
        if (t >= pausa) {
          desde = agora;
          etapa = prontoRef.current && deuVolta ? 'fechando' : 'indo';
        }
      } else if (etapa === 'indo') {
        const e = suave(t / MORFAR);
        traco.current?.setAttribute('transform', '');
        traco.current?.setAttribute('d', caminho(p[atual], p[proximo], e));
        const aberto = atual === 'anel' ? 1 - e : proximo === 'anel' ? e : 0;
        traco.current?.setAttribute('stroke-dasharray', `${100 - 70 * aberto} ${70 * aberto}`);
        mostrar(controle.current, atual === 'controle' ? 1 - e * 2 : proximo === 'controle' ? e * 2 - 1 : 0);
        mostrar(arvore.current, atual === 'arvore' ? 1 - e * 2 : proximo === 'arvore' ? e * 2 - 1 : 0);
        if (t >= MORFAR) {
          indice = (indice + 1) % ORDEM.length;
          atual = proximo;
          desde = agora;
          etapa = 'parado';
        }
      } else if (etapa === 'fechando') {
        const e = suave(t / MORFAR);
        traco.current?.setAttribute('transform', '');
        traco.current?.setAttribute('stroke-dasharray', '100 0');
        traco.current?.setAttribute('d', caminho(p[atual], p.anel, e));
        mostrar(controle.current, 0);
        mostrar(arvore.current, atual === 'arvore' ? 1 - e * 2 : 0);
        if (t >= MORFAR) {
          desde = agora;
          etapa = 'check';
        }
      } else {
        traco.current?.setAttribute('d', caminho(p.anel, p.anel, 0));
        if (!prontoRef.current) desde = agora;
        else {
          const e = calmo ? 1 : suave(t / CHECK_MS);
          check.current?.setAttribute('stroke-dashoffset', String(100 * (1 - e)));
          mostrar(check.current, 1);
          if (t >= CHECK_MS + FIM_MS && !acabou) {
            acabou = true;
            terminar.current();
          }
        }
      }
      quadro = requestAnimationFrame(desenhar);
    };
    quadro = requestAnimationFrame(desenhar);
    // Aba escondida não desenha: se o navegador parar os quadros, entra do mesmo jeito.
    const garantia = setInterval(() => {
      if (document.hidden && prontoRef.current && !acabou) {
        acabou = true;
        terminar.current();
      }
    }, 500);
    return () => {
      cancelAnimationFrame(quadro);
      clearInterval(garantia);
    };
  }, [ultimo]);

  return (
    <svg viewBox="0 0 48 48" className="size-10 flex-none" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path ref={traco} pathLength={100} d={CONTORNOS.anel} strokeDasharray="30 70" />
      <g ref={controle} opacity="0">
        <path d="M14.5 19v7M11 22.5h7" />
        <circle cx="32" cy="25" r="1.8" fill="currentColor" stroke="none" />
        <circle cx="36.5" cy="20.5" r="1.8" fill="currentColor" stroke="none" />
      </g>
      <g ref={arvore} opacity="0" stroke="none">
        <path d="M24 0.5l1.6 3.3 3.6.5-2.6 2.5.6 3.6L24 8.7l-3.2 1.7.6-3.6-2.6-2.5 3.6-.5z" fill="#f2b705" />
        <circle cx="23" cy="20" r="2" fill="#f2b705" />
        <circle cx="28.5" cy="27" r="2" fill="currentColor" />
        <circle cx="19" cy="31.5" r="2" fill="#f2b705" />
        <circle cx="30" cy="34" r="2" fill="currentColor" />
      </g>
      <path ref={check} pathLength={100} d="M16 24.5l5.5 5.5L32.5 18.5" strokeWidth="4" strokeDasharray="100" strokeDashoffset="100" opacity="0" />
    </svg>
  );
}
