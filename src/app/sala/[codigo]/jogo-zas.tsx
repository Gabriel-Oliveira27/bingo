'use client';

import { useEffect, useRef, useState } from 'react';
import { cartaDe, CORES, escolheCor, NOME_COR, type Cor, type Ficha, type LanceZas, type VisaoZas } from '@/domain/jogos/zas';
import type { PropsDoJogo } from './jogo-domino';
import { Monte } from './mesa-pife';
import { MaoZas, MesaZas } from './mesa-zas';

type Props = PropsDoJogo<VisaoZas, LanceZas> & {
  /** Identifica a rodada: a mão recomeça com ela. */
  rodada: string;
  /** A partida do servidor. Com a carta que eu comprei ainda voando, já dá para jogá-la: não se espera a encenação acabar. */
  servidor: VisaoZas | null;
};

/** A mesa e a mão do Zás, que dividem o lugar de onde cada carta sai. O coringa e o +4 pedem a cor antes de ir. */
export function JogoZas({ rodada, partida, lance, eu, minhaVez, ocupado, grito, pedir, avisar, assentos, servidor }: Props) {
  const [pedindoCor, setPedindoCor] = useState<Ficha | null>(null);
  const origens = useRef(new Map<number, DOMRect>());
  const agora = minhaVez && servidor ? servidor : partida;
  const servem = minhaVez ? agora.servem : [];
  const { comprada, acumulado } = agora;
  useEffect(() => {
    if (!minhaVez) setPedindoCor(null);
  }, [minhaVez]);

  function porQueNao() {
    if (comprada !== null) return 'Depois de comprar, só dá para jogar a carta que veio. Ou passe a vez.';
    if (!acumulado) return 'Essa não serve: jogue uma da mesma cor ou do mesmo número.';
    const cima = cartaDe(agora.mesa.at(-1)!);
    return `Para não comprar ${acumulado}, só ${cima.tipo === 'mais2' ? 'com +2 ou +4' : 'com outro +4'}.`;
  }
  function jogar(ficha: Ficha) {
    if (ocupado) return;
    if (!minhaVez) return avisar('Ainda não é a sua vez.');
    if (!servem.includes(ficha)) return avisar(porQueNao());
    if (escolheCor(ficha)) return setPedindoCor(ficha);
    pedir({ tipo: 'jogar', ficha });
  }
  function escolher(cor: Cor) {
    if (pedindoCor === null || ocupado) return;
    setPedindoCor(null);
    pedir({ tipo: 'jogar', ficha: pedindoCor, cor });
  }
  function comprar() {
    if (ocupado) return;
    if (!minhaVez) return avisar('Ainda não é a sua vez.');
    if (comprada !== null) return avisar('Você já comprou. Jogue a carta que veio ou passe a vez.');
    setPedindoCor(null);
    pedir({ tipo: 'comprar' });
  }

  const dando = !partida.lances.length;
  const semJogada = minhaVez && comprada === null && (servem.length === 0 || acumulado > 0);
  return (
    <>
      <div className="mesa-viva" data-dando={dando}>
        <div className="mesa-viva-dentro">
          {assentos}
          <MesaZas partida={partida} lance={lance} eu={eu} origens={origens} grito={grito} />
        </div>
      </div>
      <Monte cartas={partida.monte} chama={semJogada} virou={lance?.tipo === 'virou'} aoTocar={comprar} />
      {partida.mao && eu !== null && (
        <div className="sala-mao" data-dando={dando}>
          <MaoZas
            key={rodada}
            mao={partida.mao}
            lance={lance}
            eu={eu}
            origens={origens}
            servem={servem}
            escolhida={pedindoCor}
            aoJogar={jogar}
            botoes={
              pedindoCor !== null ? (
                <div className="zas-cores" role="group" aria-label={`Que cor vale depois do ${cartaDe(pedindoCor).tipo === 'mais4' ? '+4' : 'coringa'}?`}>
                  {CORES.map((cor) => (
                    <button key={cor} type="button" className="botao zas-cor" data-zas={cor} disabled={ocupado} onClick={() => escolher(cor)}>
                      {NOME_COR[cor]}
                    </button>
                  ))}
                  <button type="button" className="botao botao-vidro" onClick={() => setPedindoCor(null)}>
                    Voltar
                  </button>
                </div>
              ) : (
                <>
                  <button type="button" className="botao botao-branco" data-chama={semJogada} disabled={ocupado || !minhaVez || comprada !== null} onClick={comprar}>
                    {acumulado ? `Comprar ${acumulado}` : 'Comprar'}
                  </button>
                  {minhaVez && comprada !== null && (
                    <button type="button" className="botao botao-vidro" disabled={ocupado} onClick={() => pedir({ tipo: 'passar' })}>
                      Passar a vez
                    </button>
                  )}
                </>
              )
            }
          />
        </div>
      )}
    </>
  );
}
