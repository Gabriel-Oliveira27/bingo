'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Pedra, VersoPedra } from '@/components/pedra';
import { carroca, ladosDe, type LanceDomino, type Pedra as IdPedra, type Ponta, type VisaoDomino } from '@/domain/jogos/domino';
import { useMedidas } from '@/app/jogos/mesa-de-cartas';
import { Grito, Impacto } from '@/components/efeitos';
import { caixaDa, disporFila, limitesDa, meiaLarguraPara, type PedraNaFila } from './fila-domino';
import { maoDe, ondeEsta, voar } from './voar';

/** Largura da pedra no desenho, antes da escala. */
const U = 40;
/** A maior pedra na mesa, em px de largura: maior numa mesa alta. */
const maiorPara = (altura: number) => Math.min(84, Math.max(40, altura * 0.19));

/** Como a fila ficaria com mais uma pedra numa das pontas. */
function comMaisUma(p: VisaoDomino, pedra: IdPedra, ponta: Ponta, meia: number): PedraNaFila {
  const [a, b] = ladosDe(pedra);
  if (ponta === 'direita') {
    const encosta = p.mesa[p.mesa.length - 1].direita;
    return disporFila([...p.mesa, { pedra, esquerda: encosta, direita: a === encosta ? b : a }], p.saida, meia).at(-1)!;
  }
  const encosta = p.mesa[0].esquerda;
  return disporFila([{ pedra, esquerda: a === encosta ? b : a, direita: encosta }, ...p.mesa], p.saida + 1, meia)[0];
}

/** Onde a pedra está na tela quando sai da minha mão: guardado a cada desenho, porque na hora do voo ela já saiu. */
export type Origens = React.RefObject<Map<number, DOMRect>>;

type PropsMesa = {
  partida: VisaoDomino;
  lance: LanceDomino | null;
  eu: number | null;
  origens: Origens;
  /** A pedra da minha mão que espera eu dizer em que ponta vai. */
  escolhida: IdPedra | null;
  jogar: (pedra: IdPedra, ponta: Ponta) => void;
  grito: string | null;
};

/** O centro da mesa: a fila de pedras e o monte. */
export function MesaDomino({ partida, lance, eu, origens, escolhida, jogar, grito }: PropsMesa) {
  const [palco, espaco] = useMedidas((largura, altura) => ({ largura, altura }));
  const { mesa, saida, cabem } = partida;

  const meia = useMemo(() => (espaco ? meiaLarguraPara(espaco.largura, espaco.altura) : 6), [espaco]);
  const fila = useMemo(() => disporFila(mesa, saida, meia), [mesa, saida, meia]);
  const onde = escolhida === null ? [] : (cabem.find((c) => c.pedra === escolhida)?.pontas ?? []);
  const sombras = escolhida !== null && mesa.length ? onde.map((ponta) => ({ ponta, ...comMaisUma(partida, escolhida, ponta, meia) })) : [];

  // A câmera: tudo o que está na mesa cabe, com um respiro, e a pedra não cresce sem limite.
  const l = fila.length ? limitesDa([...fila, ...sombras]) : { x0: -1, x1: 1, y0: -1, y1: 1 };
  const escala = espaco ? Math.min(maiorPara(espaco.altura) / U, espaco.largura / ((l.x1 - l.x0 + 0.8) * U), espaco.altura / ((l.y1 - l.y0 + 0.8) * U)) : 0;
  const camera = { transform: `scale(${escala}) translate(${(-(l.x0 + l.x1) / 2) * U}px, ${(-(l.y0 + l.y1) / 2) * U}px)` };

  const jogada = lance?.tipo === 'jogou' ? lance : null;
  useLayoutEffect(() => {
    if (!jogada) return;
    const el = palco.current?.querySelector<HTMLElement>(`[data-pedra="${jogada.pedra}"]`);
    const minha = jogada.lugar === eu;
    const de = minha ? (origens.current.get(jogada.pedra) ?? ondeEsta('.sala-mao')) : maoDe(jogada.lugar);
    if (el && de) voar(el, de, { vira: !minha, giro: minha ? 0 : jogada.lugar % 2 ? 160 : -160 });
    // Uma vez por lance.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jogada?.n]);
  const pousou = jogada && fila.find((p) => p.pedra === jogada.pedra);

  return (
    <div className="mesa-centro">
      <div ref={palco} className="domino-palco" role="img" aria-label={mesa.length ? `Na mesa: ${mesa.map((p) => `${p.esquerda} e ${p.direita}`).join(', ')}` : 'Mesa vazia'}>
        <div className="domino-inclina">
          <div className="domino-camera" style={camera}>
            {pousou && <Impacto key={jogada.n} forte={carroca(pousou.pedra)} style={{ left: pousou.x * U, top: pousou.y * U }} />}
            {fila.map((p) => (
              <PedraNaMesa key={p.pedra} p={p} ultima={p.pedra === jogada?.pedra} />
            ))}
          </div>
        </div>
      </div>
      {sombras.length > 0 && (
        <div className="domino-palco domino-sombras">
          <div className="domino-inclina">
            <div className="domino-camera" style={camera}>
              {sombras.map((p) => {
                const c = caixaDa(p);
                return (
                  <button
                    key={p.ponta}
                    type="button"
                    className="domino-sombra"
                    style={{ left: c.x0 * U, top: c.y0 * U, width: (c.x1 - c.x0) * U, height: (c.y1 - c.y0) * U }}
                    aria-label={`Jogar na ponta ${p.ponta === 'direita' ? mesa[mesa.length - 1].direita : mesa[0].esquerda}`}
                    onClick={() => jogar(p.pedra, p.ponta)}
                  >
                    <span style={{ width: U, height: U * 2, rotate: `${p.giro}deg` }}>
                      <Pedra cima={p.cima} baixo={p.baixo} />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
      {grito && <Grito key={grito}>{grito}</Grito>}
      {partida.monte > 0 && (
        <p className="domino-monte" data-monte>
          <span className="domino-monte-pedras" aria-hidden>
            {Array.from({ length: Math.min(6, partida.monte) }, (_, i) => (
              <span key={i} style={{ rotate: `${((i * 53) % 29) - 14}deg` }}>
                <VersoPedra />
              </span>
            ))}
          </span>
          <span>
            <b>{partida.monte}</b> no monte
          </span>
        </p>
      )}
    </div>
  );
}

/** Uma pedra deitada na mesa, com a grossura aparecendo do lado de baixo, seja qual for o giro. */
function PedraNaMesa({ p, ultima }: { p: PedraNaFila; ultima: boolean }) {
  const a = (-p.giro * Math.PI) / 180;
  const grossura = `${(-Math.sin(a) * 4).toFixed(2)}px ${(Math.cos(a) * 4).toFixed(2)}px`;
  return (
    <span className="domino-pedra" data-pedra={p.pedra} data-ultima={ultima} style={{ left: p.x * U - U / 2, top: p.y * U - U, width: U, height: U * 2 }}>
      <span className="domino-gira" style={{ rotate: `${p.giro}deg` }}>
        <span className="domino-grossura" style={{ translate: grossura }} />
        <span className="vira">
          <span className="vira-frente">
            <Pedra cima={p.cima} baixo={p.baixo} />
          </span>
          {ultima && (
            <span className="vira-costas">
              <VersoPedra />
            </span>
          )}
        </span>
      </span>
    </span>
  );
}

type PropsMao = {
  partida: VisaoDomino;
  lance: LanceDomino | null;
  eu: number;
  minhaVez: boolean;
  ocupado: boolean;
  origens: Origens;
  escolhida: IdPedra | null;
  aoEscolher: (pedra: IdPedra | null) => void;
  jogar: (pedra: IdPedra, ponta: Ponta) => void;
  avisar: (texto: string) => void;
};

/** As minhas pedras. As que servem ficam mais altas; as que eu compro vêm voando do monte. */
export function MaoDomino({ partida, lance, eu, minhaVez, ocupado, origens, escolhida, aoEscolher, jogar, avisar }: PropsMao) {
  const mao = partida.mao!;
  const { cabem } = partida;
  const caixa = useRef<HTMLUListElement>(null);
  /** Já toquei nela e o servidor ainda não respondeu: ela sai da fila na hora, para o toque não parecer perdido. */
  const [indo, setIndo] = useState<IdPedra | null>(null);
  const comprando = lance?.tipo === 'comprou' && lance.lugar === eu;
  useEffect(() => {
    if (!ocupado) setIndo(null);
  }, [ocupado]);

  useLayoutEffect(() => {
    const pedras = new Map([...caixa.current!.querySelectorAll<HTMLElement>('[data-minha]')].map((el) => [Number(el.dataset.minha), el]));
    if (comprando) {
      const monte = ondeEsta('[data-monte]');
      let i = 0;
      for (const [pedra, el] of pedras) if (monte && !origens.current.has(pedra)) voar(el, monte, { vira: true, atraso: i++ * 130, duracao: 460, arco: 0.3 });
    }
    origens.current = new Map([...pedras].map(([pedra, el]) => [pedra, el.getBoundingClientRect()]));
  });

  function tocar(pedra: IdPedra) {
    if (ocupado) return;
    const pontas = cabem.find((c) => c.pedra === pedra)?.pontas;
    if (!minhaVez) return avisar('Ainda não é a sua vez.');
    if (!pontas) return avisar(partida.abertura ? 'A rodada abre com a pedra marcada.' : 'Essa pedra não encaixa em nenhuma ponta.');
    if (pontas.length > 1) return aoEscolher(escolhida === pedra ? null : pedra);
    setIndo(pedra);
    jogar(pedra, pontas[0]);
  }

  return (
    <ul ref={caixa} className="domino-mao" data-muitas={mao.length > 8} aria-label="Suas pedras">
      {mao.map((pedra, i) => {
        const [a, b] = ladosDe(pedra);
        const cabe = cabem.some((c) => c.pedra === pedra);
        return (
          <li key={pedra} style={{ '--i': i, '--meio': i - (mao.length - 1) / 2 } as React.CSSProperties}>
            <button
              type="button"
              className="domino-na-mao"
              data-minha={pedra}
              data-cabe={minhaVez && cabe}
              data-apagada={minhaVez && !cabe}
              data-escolhida={escolhida === pedra}
              data-indo={indo === pedra}
              aria-pressed={escolhida === pedra}
              aria-label={`${a} e ${b}${minhaVez && !cabe ? ', não encaixa' : ''}`}
              onClick={() => tocar(pedra)}
            >
              <span className="vira">
                <span className="vira-frente">
                  <Pedra cima={a} baixo={b} />
                </span>
                {comprando && (
                  <span className="vira-costas">
                    <VersoPedra />
                  </span>
                )}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
