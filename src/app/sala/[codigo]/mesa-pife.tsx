'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { FrenteCarta, VersoCarta } from '@/components/carta-baralho';
import { Icone } from '@/components/icones';
import { nomeDaCarta } from '@/domain/jogos/baralho';
import { arrumar, cartaDe, emOrdem, type Ficha, type LancePife, type VisaoPife } from '@/domain/jogos/pife';
import { PROPORCAO, useMedidas } from '@/app/jogos/mesa-de-cartas';
import { Grito, Impacto } from '@/components/efeitos';
import { plural } from './frases';
import type { Origens } from './mesa-domino';
import { maoDe, ondeEsta, voar } from './voar';

/** Cada carta cai um pouco torta no lixo, sempre do mesmo jeito. */
const torta = (f: Ficha) => ((f * 37) % 23) - 11;

type PropsMonte = {
  cartas: number;
  /** Acende: é a minha vez e o caminho é comprar. */
  chama: boolean;
  virou: boolean;
  aoTocar: () => void;
};

/**
 * O monte de compra, do Pife e do Zás: fora do meio da mesa, ao lado da mão e menor, com a altura das cartas que restam.
 * Tocar compra uma. As cartas compradas saem daqui voando.
 */
export function Monte({ cartas, chama, virou, aoTocar }: PropsMonte) {
  return (
    <button type="button" className="pife-pilha sala-monte" data-chama={chama} data-virou={virou} onClick={aoTocar} aria-label={`Comprar do monte, ${plural(cartas, 'carta', 'cartas')}`}>
      <span className="pife-monte" data-monte>
        {Array.from({ length: Math.max(1, Math.min(7, Math.ceil(cartas / 10))) }, (_, i) => (
          <span key={i} className="carta" style={{ translate: `0 ${-i * 0.28}em` }}>
            <VersoCarta />
          </span>
        ))}
      </span>
      <span className="pife-legenda">Monte · {cartas}</span>
    </button>
  );
}

type PropsMesa = {
  partida: VisaoPife;
  lance: LancePife | null;
  eu: number | null;
  origens: Origens;
  comprando: boolean;
  descartando: boolean;
  temEscolhida: boolean;
  aoTocarLixo: () => void;
  grito: string | null;
};

/** O centro da mesa: o lixo. O monte fica ao lado da mão (`Monte`). */
export function MesaPife({ partida, lance, eu, origens, comprando, descartando, temEscolhida, aoTocarLixo, grito }: PropsMesa) {
  const { lixo } = partida;
  const cima = lixo.at(-1);
  const caixaLixo = useRef<HTMLSpanElement>(null);
  const descarte = lance?.tipo === 'descartou' ? lance : null;
  useLayoutEffect(() => {
    const el = caixaLixo.current?.lastElementChild as HTMLElement | null | undefined;
    if (!descarte || !el) return;
    const minha = descarte.lugar === eu;
    const de = minha ? (origens.current.get(descarte.ficha) ?? ondeEsta('.sala-mao')) : maoDe(descarte.lugar);
    if (de) voar(el, de, { vira: !minha, giro: minha ? 20 : descarte.lugar % 2 ? 120 : -120 });
    // Uma vez por lance.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [descarte?.n]);

  return (
    <div className="mesa-centro pife-centro">
      <button
        type="button"
        className="pife-pilha"
        data-chama={(comprando && cima !== undefined) || (descartando && temEscolhida)}
        onClick={aoTocarLixo}
        aria-label={descartando ? 'Descartar no lixo a carta escolhida' : cima === undefined ? 'Lixo vazio' : `Pegar ${nomeDaCarta(cartaDe(cima))} do lixo`}
      >
        <span className="pife-lixo" data-lixo>
          {descarte && <Impacto key={descarte.n} />}
          <span ref={caixaLixo} className="pife-lixo-cartas">
            {lixo.map((f, i) => (
              <span key={f} className="carta" style={{ rotate: `${torta(f)}deg`, zIndex: i }}>
                <span className="vira">
                  <span className="vira-frente">
                    <FrenteCarta carta={cartaDe(f)} />
                  </span>
                  {f === descarte?.ficha && (
                    <span className="vira-costas">
                      <VersoCarta />
                    </span>
                  )}
                </span>
              </span>
            ))}
          </span>
        </span>
        <span className="pife-legenda">Lixo{partida.noLixo > 0 && ` · ${partida.noLixo}`}</span>
      </button>
      {grito && <Grito key={grito}>{grito}</Grito>}
    </div>
  );
}

/**
 * A fila de cartas na mão: numa linha só quando dá para ler o número e o naipe de cada uma; senão, em duas. `c` é a largura
 * da carta.
 */
export function medirMao(largura: number, quantas: number) {
  const maior = Math.min(104, window.innerHeight * 0.145);
  // O canto da carta ("10" e o naipe) precisa aparecer inteiro.
  const passoMinimo = 0.7;
  const numaLinha = Math.min(maior, largura / (1 + passoMinimo * (quantas - 1)));
  const porLinha = Math.ceil(quantas / 2);
  const emDuas = Math.min(maior * 0.82, (largura - 5 * (porLinha - 1)) / porLinha);
  const duas = numaLinha < Math.min(maior, 66) && emDuas > numaLinha;
  const c = Math.floor(duas ? emDuas : numaLinha);
  const colunas = duas ? porLinha : quantas;
  const passo = Math.min(c + 6, colunas > 1 ? (largura - c) / (colunas - 1) : 0);
  const sobra = c * 0.16;
  const onde = (i: number) => {
    const linha = duas ? Math.floor(i / porLinha) : 0;
    const nesta = duas ? (linha === 0 ? porLinha : quantas - porLinha) : quantas;
    const x = (largura - (passo * (nesta - 1) + c)) / 2 + (i % colunas) * passo;
    return { x, y: sobra + linha * (c * PROPORCAO + 6) };
  };
  return { c, onde, altura: sobra + (duas ? 2 : 1) * c * PROPORCAO + (duas ? 6 : 0) };
}

type PropsMao = {
  /** Muda a cada rodada: a arrumação da mão recomeça. */
  rodada: string;
  mao: Ficha[];
  lance: LancePife | null;
  eu: number;
  ocupado: boolean;
  origens: Origens;
  escolhida: Ficha | null;
  aoEscolher: (f: Ficha | null) => void;
  /** Soltei a carta em cima do lixo. Verdadeiro se ela foi mesmo. */
  soltarNoLixo: (f: Ficha) => boolean;
  botoes: React.ReactNode;
};

const ehLista = (x: unknown): x is number[] => Array.isArray(x) && x.every((n) => typeof n === 'number');

/** A ordem em que a pessoa deixou as cartas. É só dela: o servidor não precisa saber, e sobrevive a recarregar a página. */
function useOrdem(rodada: string, mao: Ficha[]) {
  const [ordem, setOrdem] = useState<Ficha[]>(mao);
  const chave = `sala:ordem:${rodada}`;
  useEffect(() => {
    try {
      const x: unknown = JSON.parse(sessionStorage.getItem(chave) ?? 'null');
      if (ehLista(x)) setOrdem(x);
    } catch {}
  }, [chave]);
  // O que saiu da mão some e o que chegou entra no fim.
  const atual = useMemo(() => [...ordem.filter((f) => mao.includes(f)), ...mao.filter((f) => !ordem.includes(f))], [ordem, mao]);
  const mudar = useCallback(
    (nova: Ficha[]) => {
      setOrdem(nova);
      try {
        sessionStorage.setItem(chave, JSON.stringify(nova));
      } catch {}
    },
    [chave],
  );
  return [atual, mudar] as const;
}

/** As minhas cartas: arrastar muda a ordem ou descarta, tocar escolhe. O que eu compro vem voando. */
export function MaoPife({ rodada, mao, lance, eu, ocupado, origens, escolhida, aoEscolher, soltarNoLixo, botoes }: PropsMao) {
  const [ordem, setOrdem] = useOrdem(rodada, mao);
  const [palco, largura] = useMedidas((l) => l);
  const [arrasto, setArrasto] = useState<{ ficha: Ficha; x: number; y: number; /** Já soltei no lixo: ela espera lá até o servidor responder. */ foi?: boolean } | null>(null);
  useEffect(() => {
    if (!ocupado) setArrasto((a) => (a?.foi ? null : a));
  }, [ocupado]);
  const soltar = useRef<(() => void) | null>(null);
  useEffect(() => () => soltar.current?.(), []);
  const medidas = useMemo(() => (largura ? medirMao(largura, ordem.length) : null), [largura, ordem.length]);
  /** Em que trinca ou sequência pronta cada carta está. */
  const jogo = useMemo(() => new Map(arrumar(mao).jogos.flatMap((j, i) => j.map((f) => [f, i] as const))), [mao]);
  const atual = useRef({ ordem, medidas });
  useEffect(() => {
    atual.current = { ordem, medidas };
  });

  function pegar(e: React.PointerEvent, ficha: Ficha) {
    if (e.button !== 0 || !medidas || soltar.current) return;
    const dedo = e.pointerId;
    const [x0, y0] = [e.clientX, e.clientY];
    const daqui = medidas.onde(ordem.indexOf(ficha));
    let mexeu = false;

    const mexer = (m: PointerEvent) => {
      if (m.pointerId !== dedo) return;
      const [dx, dy] = [m.clientX - x0, m.clientY - y0];
      if (!mexeu && Math.hypot(dx, dy) < 6) return;
      mexeu = true;
      const { x, y } = { x: daqui.x + dx, y: daqui.y + dy };
      setArrasto({ ficha, x, y });
      // A carta entra na vaga mais perto dela, e as outras abrem espaço na hora.
      const { ordem: fila, medidas: d } = atual.current;
      if (!d || y < -d.c * 0.9) return;
      let perto = { i: 0, longe: Infinity };
      fila.forEach((_, i) => {
        const o = d.onde(i);
        const longe = Math.hypot(o.x - x, (o.y - y) * 1.5);
        if (longe < perto.longe) perto = { i, longe };
      });
      if (fila[perto.i] === ficha) return;
      const nova = fila.filter((f) => f !== ficha);
      nova.splice(perto.i, 0, ficha);
      atual.current.ordem = nova;
      setOrdem(nova);
    };
    const parar = () => {
      window.removeEventListener('pointermove', mexer);
      window.removeEventListener('pointerup', largar);
      window.removeEventListener('pointercancel', cancelar);
      soltar.current = null;
    };
    const cancelar = (m: PointerEvent) => {
      if (m.pointerId !== dedo) return;
      parar();
      setArrasto(null);
    };
    const largar = (m: PointerEvent) => {
      if (m.pointerId !== dedo) return;
      parar();
      if (!mexeu) {
        setArrasto(null);
        return aoEscolher(escolhida === ficha ? null : ficha);
      }
      const r = ondeEsta('[data-lixo]');
      const noLixo = r && m.clientX > r.left - 24 && m.clientX < r.right + 24 && m.clientY > r.top - 24 && m.clientY < r.bottom + 24;
      const foi = !!noLixo && soltarNoLixo(ficha);
      setArrasto((a) => (foi && a ? { ...a, foi } : null));
    };
    window.addEventListener('pointermove', mexer);
    window.addEventListener('pointerup', largar);
    window.addEventListener('pointercancel', cancelar);
    soltar.current = parar;
  }

  // Antes de cada pintura: quem chegou vem do monte ou do lixo, e o lugar de cada uma fica guardado para quando ela sair.
  useLayoutEffect(() => {
    const cartas = new Map([...(palco.current?.querySelectorAll<HTMLElement>('[data-ficha]') ?? [])].map((el) => [Number(el.dataset.ficha), el]));
    if (lance?.tipo === 'comprou' && lance.lugar === eu) {
      const de = ondeEsta(lance.de === 'monte' ? '[data-monte]' : '[data-lixo]');
      for (const [ficha, el] of cartas) if (de && origens.current.size && !origens.current.has(ficha)) voar(el, de, { vira: lance.de === 'monte', duracao: 560, arco: 0.25 });
    }
    origens.current = new Map([...cartas].map(([ficha, el]) => [ficha, el.getBoundingClientRect()]));
  });

  /** Setas passam de carta em carta; com ela escolhida, mudam a carta de lugar. */
  function teclar(e: React.KeyboardEvent<HTMLButtonElement>, ficha: Ficha) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      return aoEscolher(escolhida === ficha ? null : ficha);
    }
    const lado = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
    const i = ordem.indexOf(ficha);
    if (!lado || i + lado < 0 || i + lado >= ordem.length) return;
    e.preventDefault();
    if (escolhida === ficha) {
      const nova = [...ordem];
      [nova[i], nova[i + lado]] = [nova[i + lado], nova[i]];
      setOrdem(nova);
    } else palco.current?.querySelector<HTMLElement>(`[data-ficha="${ordem[i + lado]}"]`)?.focus();
  }

  return (
    <>
      <div className="pife-botoes">
        <button
          type="button"
          className="botao botao-vidro"
          onClick={() => {
            aoEscolher(null);
            setOrdem(emOrdem(mao));
          }}
        >
          <Icone nome="leque" className="size-4.5" />
          Arrumar
        </button>
        {botoes}
      </div>
      <div ref={palco} className="pife-mao" role="group" aria-label="Suas cartas" style={{ '--c': `${medidas?.c ?? 0}px`, height: medidas?.altura } as React.CSSProperties}>
        {medidas &&
          // Sempre na mesma ordem no HTML: as cartas só trocam de lugar na tela, e o arrasto não perde o dedo.
          [...mao].sort((a, b) => a - b).map((ficha) => {
            const i = ordem.indexOf(ficha);
            const { x, y } = arrasto?.ficha === ficha ? arrasto : medidas.onde(i);
            const sobe = escolhida === ficha && arrasto?.ficha !== ficha;
            return (
              <button
                key={ficha}
                type="button"
                className="carta"
                data-ficha={ficha}
                data-solta
                data-arrastando={arrasto?.ficha === ficha}
                data-escolhida={escolhida === ficha}
                data-jogo={jogo.get(ficha)}
                aria-pressed={escolhida === ficha}
                aria-label={`${nomeDaCarta(cartaDe(ficha))}${jogo.has(ficha) ? ', em jogo' : ''}`}
                style={
                  {
                    transform: `translate(${x}px, ${y - (sobe ? medidas.c * 0.15 : 0)}px)`,
                    zIndex: arrasto?.ficha === ficha ? 50 : i,
                    transition: arrasto?.ficha === ficha ? 'none' : undefined,
                    '--i': i,
                  } as React.CSSProperties
                }
                onPointerDown={(e) => pegar(e, ficha)}
                onKeyDown={(e) => teclar(e, ficha)}
              >
                <span className="vira">
                  <span className="vira-frente">
                    <FrenteCarta carta={cartaDe(ficha)} />
                  </span>
                  {lance?.tipo === 'comprou' && lance.lugar === eu && (
                    <span className="vira-costas">
                      <VersoCarta />
                    </span>
                  )}
                </span>
              </button>
            );
          })}
      </div>
    </>
  );
}
