'use client';

import { useRef, useState } from 'react';
import type { Ficha, LancePife, VisaoPife } from '@/domain/jogos/pife';
import type { PropsDoJogo } from './jogo-domino';
import { MaoPife, MesaPife, Monte } from './mesa-pife';

type Props = PropsDoJogo<VisaoPife, LancePife> & {
  /** Identifica a rodada: a arrumação da mão recomeça com ela. */
  rodada: string;
  /** Dá para bater já, pelo servidor: com a carta do lixo não se espera a encenação acabar. */
  bater: VisaoPife['bater'];
};

/** A mesa e a mão do Pife, que dividem a carta escolhida e o lugar de onde cada uma sai. */
export function JogoPife({ rodada, partida, lance, eu, minhaVez, ocupado, grito, bater, pedir, avisar, assentos }: Props) {
  const [escolhida, setEscolhida] = useState<Ficha | null>(null);
  const origens = useRef(new Map<number, DOMRect>());
  const { passo, lixo, mao } = partida;
  const descartando = minhaVez && passo === 'descartar';
  const comprando = minhaVez && passo === 'comprar';

  /** Verdadeiro se o pedido saiu. */
  function descartar(ficha: Ficha | null) {
    if (ocupado) return false;
    if (!descartando || ficha === null) {
      avisar(!minhaVez ? 'Ainda não é a sua vez.' : !descartando ? 'Compre uma carta antes de descartar.' : 'Toque na carta que você quer descartar.');
      return false;
    }
    setEscolhida(null);
    pedir({ tipo: 'descartar', ficha });
    return true;
  }
  function comprar(de: 'monte' | 'lixo') {
    if (ocupado) return;
    if (!comprando) return avisar(minhaVez ? 'Você já comprou. Agora descarte uma carta.' : 'Ainda não é a sua vez.');
    pedir({ tipo: 'comprar', de });
  }

  const dando = !partida.noLixo && !partida.lances.length;
  return (
    <>
      <div className="mesa-viva" data-dando={dando}>
        <div className="mesa-viva-dentro">
          {assentos}
          <MesaPife
            partida={partida}
            lance={lance}
            eu={eu}
            origens={origens}
            comprando={comprando}
            descartando={descartando}
            temEscolhida={escolhida !== null}
            aoTocarLixo={() => (descartando ? descartar(escolhida) : lixo.length ? comprar('lixo') : avisar('O lixo está vazio.'))}
            grito={grito}
          />
        </div>
      </div>
      <Monte cartas={partida.monte} chama={comprando} virou={lance?.tipo === 'virou'} aoTocar={() => comprar('monte')} />
      {mao && eu !== null && (
        <div className="sala-mao" data-dando={dando}>
          <MaoPife
            key={rodada}
            rodada={rodada}
            mao={mao}
            lance={lance}
            eu={eu}
            ocupado={ocupado}
            origens={origens}
            escolhida={escolhida}
            aoEscolher={setEscolhida}
            soltarNoLixo={descartar}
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
