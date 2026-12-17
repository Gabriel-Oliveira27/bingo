'use client';

import { useEffect, useMemo, useState } from 'react';
import { Pedra, VersoPedra } from '@/components/pedra';
import { SimboloZenir } from '@/components/marca';
import { ladosDe, type Pedra as IdPedra, type Ponta, type VisaoDomino } from '@/domain/jogos/domino';
import { useMedidas } from '@/app/jogos/mesa-de-cartas';
import { caixaDa, disporFila, limitesDa, meiaLarguraPara, type PedraNaFila } from './fila-domino';

type Props = {
  partida: VisaoDomino;
  minhaVez: boolean;
  ocupado: boolean;
  jogar: (pedra: IdPedra, ponta: Ponta) => void;
  avisar: (texto: string) => void;
};

/** Largura da pedra no desenho, antes da escala. */
const U = 40;
/** A maior pedra na mesa, em px de largura: maior numa mesa alta. */
const maiorPara = (altura: number) => Math.min(80, Math.max(44, altura * 0.17));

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

export function MesaDomino({ partida, minhaVez, ocupado, jogar, avisar }: Props) {
  const [escolhida, setEscolhida] = useState<IdPedra | null>(null);
  const [palco, espaco] = useMedidas((largura, altura) => ({ largura, altura }));
  const { mesa, saida, cabem, mao } = partida;
  useEffect(() => setEscolhida(null), [mesa.length, minhaVez]);

  const meia = useMemo(() => (espaco ? meiaLarguraPara(espaco.largura, espaco.altura) : 6), [espaco]);
  const fila = useMemo(() => disporFila(mesa, saida, meia), [mesa, saida, meia]);
  const onde = escolhida === null ? [] : (cabem.find((c) => c.pedra === escolhida)?.pontas ?? []);
  const sombras = escolhida !== null && mesa.length ? onde.map((ponta) => ({ ponta, ...comMaisUma(partida, escolhida, ponta, meia) })) : [];

  // A câmera: tudo o que está na mesa cabe, com um respiro, e a pedra não cresce sem limite.
  const l = fila.length ? limitesDa([...fila, ...sombras]) : { x0: -1, x1: 1, y0: -1, y1: 1 };
  const escala = espaco ? Math.min(maiorPara(espaco.altura) / U, espaco.largura / ((l.x1 - l.x0 + 0.8) * U), espaco.altura / ((l.y1 - l.y0 + 0.8) * U)) : 0;
  const camera = `scale(${escala}) translate(${(-(l.x0 + l.x1) / 2) * U}px, ${(-(l.y0 + l.y1) / 2) * U}px)`;
  const lugar = (p: PedraNaFila) => ({ left: p.x * U - U / 2, top: p.y * U - U, rotate: `${p.giro}deg`, width: U, height: U * 2 });

  function tocar(pedra: IdPedra) {
    if (ocupado) return;
    const pontas = cabem.find((c) => c.pedra === pedra)?.pontas;
    if (!minhaVez) return avisar('Ainda não é a sua vez.');
    if (!pontas) return avisar(partida.abertura ? 'A rodada abre com a pedra marcada.' : 'Essa pedra não encaixa em nenhuma ponta.');
    if (pontas.length === 1) return jogar(pedra, pontas[0]);
    setEscolhida(escolhida === pedra ? null : pedra);
  }

  return (
    <>
      <div className="sala-mesa">
        <SimboloZenir className="sala-mesa-marca" />
        <div ref={palco} className="domino-palco" role="img" aria-label={mesa.length ? `Na mesa: ${mesa.map((p) => `${p.esquerda} e ${p.direita}`).join(', ')}` : 'Mesa vazia'}>
          <div className="domino-camera" style={{ transform: camera }}>
            {fila.map((p) => (
              <span key={p.pedra} className="domino-pedra" style={lugar(p)}>
                <Pedra cima={p.cima} baixo={p.baixo} />
              </span>
            ))}
          </div>
        </div>
        {sombras.length > 0 && (
          <div className="domino-sombras">
            <div className="domino-camera" style={{ transform: camera }}>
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
        )}
        {partida.monte > 0 && (
          <p className="domino-monte">
            <span aria-hidden>
              <VersoPedra />
            </span>
            {partida.monte} no monte
          </p>
        )}
      </div>
      {mao && (
        <div className="sala-mao">
          {sombras.length > 0 && <p className="sala-dica">Toque na ponta em que a pedra vai.</p>}
          <ul className="domino-mao" data-muitas={mao.length > 8} aria-label="Suas pedras">
            {mao.map((pedra) => {
              const [a, b] = ladosDe(pedra);
              const cabe = cabem.some((c) => c.pedra === pedra);
              return (
                <li key={pedra}>
                  <button
                    type="button"
                    className="domino-na-mao"
                    data-cabe={minhaVez && cabe}
                    data-apagada={minhaVez && !cabe}
                    data-escolhida={escolhida === pedra}
                    aria-pressed={escolhida === pedra}
                    aria-label={`${a} e ${b}${minhaVez && !cabe ? ', não encaixa' : ''}`}
                    onClick={() => tocar(pedra)}
                  >
                    <Pedra cima={a} baixo={b} />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </>
  );
}
