'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FrenteCarta, VersoCarta } from '@/components/carta-baralho';
import { Icone } from '@/components/icones';
import { SimboloZenir } from '@/components/marca';
import { nomeDaCarta } from '@/domain/jogos/baralho';
import { arrumar, cartaDe, emOrdem, type Ficha, type VisaoPife } from '@/domain/jogos/pife';
import { PROPORCAO, useMedidas } from '@/app/jogos/mesa-de-cartas';
import { plural } from './frases';

type Props = {
  /** Muda a cada rodada: a arrumação da mão recomeça. */
  rodada: string;
  partida: VisaoPife;
  minhaVez: boolean;
  ocupado: boolean;
  pedir: (pedido: { tipo: string; [campo: string]: unknown }) => void;
  avisar: (texto: string) => void;
};

/**
 * A fila de cartas na mão: numa linha só quando dá para ler o número e o naipe de cada uma; senão, em duas. `c` é a largura
 * da carta.
 */
function medirMao(largura: number, quantas: number) {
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

export function MesaPife({ rodada, partida, minhaVez, ocupado, pedir, avisar }: Props) {
  const { mao, passo, lixo, bater } = partida;
  const [escolhida, setEscolhida] = useState<Ficha | null>(null);
  const caixaLixo = useRef<HTMLButtonElement>(null);
  const descartando = minhaVez && passo === 'descartar';
  const comprando = minhaVez && passo === 'comprar';

  const descartar = (ficha: Ficha | null) => {
    if (ocupado) return;
    if (!descartando) return avisar(minhaVez ? 'Compre uma carta antes de descartar.' : 'Ainda não é a sua vez.');
    if (ficha === null) return avisar('Toque na carta que você quer descartar.');
    setEscolhida(null);
    pedir({ tipo: 'descartar', ficha });
  };
  const comprar = (de: 'monte' | 'lixo') => {
    if (ocupado) return;
    if (!comprando) return avisar(minhaVez ? 'Você já comprou. Agora descarte uma carta.' : 'Ainda não é a sua vez.');
    pedir({ tipo: 'comprar', de });
  };

  const cima = lixo.at(-1);
  return (
    <>
      <div className="sala-mesa pife-mesa">
        <SimboloZenir className="sala-mesa-marca" />
        <button type="button" className="pife-pilha" data-chama={comprando} onClick={() => comprar('monte')} aria-label={`Comprar do monte, ${plural(partida.monte, 'carta', 'cartas')}`}>
          <span className="carta">
            <VersoCarta />
          </span>
          <span className="pife-legenda">Monte · {partida.monte}</span>
        </button>
        <button
          ref={caixaLixo}
          type="button"
          className="pife-pilha"
          data-chama={(comprando && cima !== undefined) || (descartando && escolhida !== null)}
          onClick={() => (descartando ? descartar(escolhida) : cima === undefined ? avisar('O lixo está vazio.') : comprar('lixo'))}
          aria-label={descartando ? 'Descartar no lixo a carta escolhida' : cima === undefined ? 'Lixo vazio' : `Pegar ${nomeDaCarta(cartaDe(cima))} do lixo`}
        >
          <span className="pife-lixo">
            {lixo.map((f, i) => (
              <span key={f} className="carta" style={{ rotate: `${((f * 37) % 13) - 6}deg`, zIndex: i }}>
                <FrenteCarta carta={cartaDe(f)} />
              </span>
            ))}
          </span>
          <span className="pife-legenda">Lixo{partida.noLixo > 0 && ` · ${partida.noLixo}`}</span>
        </button>
      </div>
      {mao && (
        <div className="sala-mao">
          <MaoPife
            key={rodada}
            rodada={rodada}
            mao={mao}
            escolhida={escolhida}
            aoEscolher={setEscolhida}
            soltarNoLixo={(ficha, x, y) => {
              const r = caixaLixo.current!.getBoundingClientRect();
              if (x < r.left - 20 || x > r.right + 20 || y < r.top - 20 || y > r.bottom + 20) return;
              descartar(ficha);
            }}
            botoes={
              <>
                {bater && (
                  <button type="button" className="botao botao-vermelho pife-bater" disabled={ocupado} onClick={() => pedir({ tipo: 'bater' })}>
                    {bater.foraDaVez ? 'Bater com a carta do lixo!' : bater.comAsDez ? 'Bater com as dez!' : 'Bater!'}
                  </button>
                )}
                {!bater?.foraDaVez && (
                  <button type="button" className="botao botao-branco" disabled={ocupado || !descartando || escolhida === null} onClick={() => descartar(escolhida)}>
                    Descartar
                  </button>
                )}
              </>
            }
          />
        </div>
      )}
    </>
  );
}

type PropsMao = {
  rodada: string;
  mao: Ficha[];
  escolhida: Ficha | null;
  aoEscolher: (f: Ficha | null) => void;
  soltarNoLixo: (f: Ficha, x: number, y: number) => void;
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

function MaoPife({ rodada, mao, escolhida, aoEscolher, soltarNoLixo, botoes }: PropsMao) {
  const [ordem, setOrdem] = useOrdem(rodada, mao);
  const [palco, largura] = useMedidas((l) => l);
  const [arrasto, setArrasto] = useState<{ ficha: Ficha; x: number; y: number } | null>(null);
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
      setArrasto(null);
    };
    const cancelar = (m: PointerEvent) => m.pointerId === dedo && parar();
    const largar = (m: PointerEvent) => {
      if (m.pointerId !== dedo) return;
      parar();
      if (mexeu) soltarNoLixo(ficha, m.clientX, m.clientY);
      else aoEscolher(escolhida === ficha ? null : ficha);
    };
    window.addEventListener('pointermove', mexer);
    window.addEventListener('pointerup', largar);
    window.addEventListener('pointercancel', cancelar);
    soltar.current = parar;
  }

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
                style={{ transform: `translate3d(${x}px, ${y - (sobe ? medidas.c * 0.15 : 0)}px, 0)`, zIndex: arrasto?.ficha === ficha ? 50 : i, transition: arrasto?.ficha === ficha ? 'none' : undefined }}
                onPointerDown={(e) => pegar(e, ficha)}
                onKeyDown={(e) => teclar(e, ficha)}
              >
                <FrenteCarta carta={cartaDe(ficha)} />
              </button>
            );
          })}
      </div>
    </>
  );
}
