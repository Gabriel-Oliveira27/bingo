'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { SimboloBloqueio } from '@/components/carta-zas';
import { cartaDe, CORES, escolheCor, fazComprar, NOME_COR, type Cor, type Ficha, type LanceZas, type Sentido } from '@/domain/jogos/zas';
import { semMovimento } from '../../jogos/partida';
import type { Lance } from '../encenacao';
import { plural } from './frases';
import { ondeEsta } from './voar';

/**
 * Os efeitos do Zás: o seletor de cor, o anúncio grande no meio da mesa (a cor escolhida, o 7 que troca, o 0 que roda), o 7
 * esperando eu escolher com quem trocar, o selo de quem perdeu a vez e as setas que mostram o sentido do jogo. Só desenho:
 * as regras estão em src/domain/jogos/zas.ts.
 */

type Baixou = Extract<LanceZas, { tipo: 'baixou' }>;

/* ─────────────── As setas em roda ─────────────── */

/** Arcos com a ponta no fim, no sentido do relógio, num círculo de raio `raio` em volta de (0, 0). */
function arcos(quantos: number, raio: number, abertura: number, ponta: number) {
  const ponto = (graus: number, r = raio) => {
    const a = (graus * Math.PI) / 180;
    return [Math.sin(a) * r, -Math.cos(a) * r] as const;
  };
  const xy = (p: readonly number[]) => p.map((v) => v.toFixed(1)).join(' ');
  return Array.from({ length: quantos }, (_, i) => {
    const de = (i * 360) / quantos;
    const ate = de + abertura;
    const [x1, y1] = ponto(ate);
    // A ponta segue a curva: um pouco adiante no círculo, e as asas para dentro e para fora dele.
    const a = (ate * Math.PI) / 180;
    const bico = [x1 + Math.cos(a) * ponta, y1 + Math.sin(a) * ponta];
    return { arco: `M${xy(ponto(de))} A${raio} ${raio} 0 0 1 ${xy([x1, y1])}`, ponta: `M${xy(ponto(ate, raio + ponta * 0.75))} L${xy(bico)} L${xy(ponto(ate, raio - ponta * 0.75))} Z` };
  });
}

function Roda({ quantos, abertura, className, espessura = 7 }: { quantos: number; abertura: number; className: string; espessura?: number }) {
  return (
    <svg className={className} viewBox="-100 -100 200 200" aria-hidden>
      {arcos(quantos, 84, abertura, 13).map((s, i) => (
        <g key={i}>
          <path d={s.arco} fill="none" stroke="currentColor" strokeWidth={espessura} strokeLinecap="round" />
          <path d={s.ponta} fill="currentColor" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
        </g>
      ))}
    </svg>
  );
}

/**
 * As setas em volta da pilha: o jogo anda para onde elas apontam (no relógio, quem está à esquerda joga depois de mim). Giram
 * devagar e, quando alguém inverte, viram para o outro lado.
 */
export function SentidoDaMesa({ sentido }: { sentido: Sentido }) {
  return (
    <span key={sentido} className="zas-sentido" data-sentido={sentido} aria-hidden>
      <Roda quantos={3} abertura={78} className="zas-sentido-roda" espessura={6} />
    </span>
  );
}

/* ─────────────── O anúncio grande ─────────────── */

/** O anúncio no meio da mesa: a cor que o coringa ou o +4 escolheu, o 7 que trocou as mãos, o 0 que fez todas rodarem. */
export function Destaque({ lance, sentido }: { lance: Baixou; sentido: Sentido }) {
  if (escolheCor(lance.ficha))
    return (
      <div className="zas-destaque" data-tipo="cor" data-zas={lance.cor} aria-hidden>
        <span className="zas-moeda">{fazComprar(lance.ficha) > 0 && <b className="zas-3d">+{lance.acumulado}</b>}</span>
        <b className="zas-3d zas-destaque-nome">{NOME_COR[lance.cor]}</b>
      </div>
    );
  if (lance.trocou !== undefined)
    return (
      <div className="zas-destaque" data-tipo="sete" aria-hidden>
        <Roda quantos={2} abertura={140} className="zas-destaque-roda" />
        <b className="zas-3d zas-numero">7</b>
      </div>
    );
  if (lance.rodou)
    return (
      <div className="zas-destaque" data-tipo="zero" data-sentido={sentido} aria-hidden>
        <Roda quantos={3} abertura={95} className="zas-destaque-roda" />
        <b className="zas-3d zas-numero">0</b>
      </div>
    );
  return null;
}

/* ─────────────── O 7: com quem trocar ─────────────── */

export type Alvo = { n: number; nome: string; quantas: number };

/**
 * Enquanto eu escolho com quem trocar de mão: o 7 grande no meio, com uma seta para cada um. Tocar na seta ou no lugar da
 * pessoa escolhe; os botões embaixo, perto da mão, fazem o mesmo.
 */
export function EscolhaDaTroca({ alvos, aoEscolher }: { alvos: Alvo[]; aoEscolher: (n: number) => void }) {
  const caixa = useRef<HTMLDivElement>(null);
  const [angulos, setAngulos] = useState<Record<number, number>>({});
  const quem = alvos.map((a) => a.n).join();
  useLayoutEffect(() => {
    function medir() {
      const c = caixa.current?.getBoundingClientRect();
      if (!c?.width) return;
      const novos: Record<number, number> = {};
      for (const n of quem.split(',').map(Number)) {
        const r = ondeEsta(`.assento .placa[data-lugar="${n}"] .placa-figura`);
        if (r?.width) novos[n] = (Math.atan2(r.top + r.height / 2 - (c.top + c.height / 2), r.left + r.width / 2 - (c.left + c.width / 2)) * 180) / Math.PI;
      }
      setAngulos(novos);
    }
    medir();
    window.addEventListener('resize', medir);
    return () => window.removeEventListener('resize', medir);
  }, [quem]);

  return (
    <div ref={caixa} className="zas-escolha">
      <b className="zas-3d zas-numero" aria-hidden>
        7
      </b>
      {alvos.map((a) =>
        angulos[a.n] === undefined ? null : (
          <button
            key={a.n}
            type="button"
            className="zas-seta-alvo"
            style={{ '--angulo': `${angulos[a.n]}deg` } as React.CSSProperties}
            onClick={() => aoEscolher(a.n)}
            aria-label={`Trocar de mão com ${a.nome}, que tem ${plural(a.quantas, 'carta', 'cartas')}`}
          >
            <i aria-hidden />
          </button>
        ),
      )}
    </div>
  );
}

/* ─────────────── O seletor de cor ─────────────── */

/**
 * Depois do coringa ou do +4: as quatro cores abrem em leque, para cima, a partir dos botões. A que está debaixo do dedo (ou
 * do foco) cresce e dá o nome; tocar escolhe, e ela fica um instante em destaque antes de a carta ir.
 */
export function SeletorDeCor({ carta, ocupado, aoEscolher, aoVoltar }: { carta: Ficha; ocupado: boolean; aoEscolher: (cor: Cor) => void; aoVoltar: () => void }) {
  const [em, setEm] = useState<Cor | null>(null);
  const [foi, setFoi] = useState<Cor | null>(null);
  const escolher = useRef(aoEscolher);
  useEffect(() => {
    escolher.current = aoEscolher;
  });
  useEffect(() => {
    if (!foi) return;
    const t = setTimeout(() => escolher.current(foi), semMovimento() ? 0 : 420);
    return () => clearTimeout(t);
  }, [foi]);
  const mostra = foi ?? em;
  const sair = (cor: Cor) => setEm((x) => (x === cor ? null : x));
  return (
    <>
      <div className="zas-seletor" data-foi={foi ?? undefined} role="group" aria-label={`Que cor vale depois do ${cartaDe(carta).tipo === 'mais4' ? '+4' : 'coringa'}?`}>
        {CORES.map((cor, i) => (
          <button
            key={cor}
            type="button"
            className="zas-petala"
            data-zas={cor}
            data-em={mostra === cor}
            style={{ '--i': i } as React.CSSProperties}
            disabled={ocupado || foi !== null}
            onPointerEnter={() => setEm(cor)}
            onPointerLeave={() => sair(cor)}
            onFocus={() => setEm(cor)}
            onBlur={() => sair(cor)}
            onClick={() => setFoi(cor)}
          >
            <span>{NOME_COR[cor]}</span>
          </button>
        ))}
        <p className="zas-seletor-nome" data-zas={mostra ?? undefined} aria-live="polite">
          {mostra ? (
            <b key={mostra} className="zas-3d">
              {NOME_COR[mostra]}
            </b>
          ) : (
            'Escolha a cor'
          )}
        </p>
      </div>
      <button type="button" className="botao botao-vidro" disabled={foi !== null} onClick={aoVoltar}>
        Voltar
      </button>
    </>
  );
}

/* ─────────────── Quem perdeu a vez ─────────────── */

/** O selo do bloqueio em cima do desenho de quem perdeu a vez. Some sozinho. */
export function SeloDoBloqueio({ lance, n }: { lance: Lance | null; n: number }) {
  if (lance?.tipo !== 'baixou' || lance.pulou !== n) return null;
  return (
    <span key={lance.n} className="zas-selo-bloqueio" aria-hidden>
      <SimboloBloqueio />
    </span>
  );
}
