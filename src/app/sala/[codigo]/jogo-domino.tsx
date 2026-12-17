'use client';

import { useEffect, useRef, useState } from 'react';
import type { LanceDomino, Pedra, Ponta, VisaoDomino } from '@/domain/jogos/domino';
import { MaoDomino, MesaDomino } from './mesa-domino';

export type PropsDoJogo<Partida, Lance> = {
  partida: Partida;
  lance: Lance | null;
  eu: number | null;
  minhaVez: boolean;
  ocupado: boolean;
  grito: string | null;
  pedir: (pedido: { tipo: string; [campo: string]: unknown }) => void;
  avisar: (texto: string) => void;
  /** Os outros jogadores, em volta do centro da mesa. */
  assentos: React.ReactNode;
};

/** A mesa e a mão do dominó, que dividem a pedra escolhida e o lugar de onde cada uma sai. */
export function JogoDomino({ partida, lance, eu, minhaVez, ocupado, grito, pedir, avisar, assentos }: PropsDoJogo<VisaoDomino, LanceDomino>) {
  const [escolhida, setEscolhida] = useState<Pedra | null>(null);
  const origens = useRef(new Map<number, DOMRect>());
  useEffect(() => setEscolhida(null), [partida.mesa.length, minhaVez]);
  const jogar = (pedra: Pedra, ponta: Ponta) => {
    setEscolhida(null);
    pedir({ tipo: 'jogar', pedra, ponta });
  };
  const dando = !partida.mesa.length && !partida.lances.length;
  return (
    <>
      <div className="mesa-viva" data-dando={dando}>
        <div className="mesa-viva-dentro">
          {assentos}
          <MesaDomino partida={partida} lance={lance} eu={eu} origens={origens} escolhida={escolhida} jogar={jogar} grito={grito} />
        </div>
      </div>
      {partida.mao && eu !== null && (
        <div className="sala-mao" data-dando={dando}>
          {escolhida !== null && <p className="sala-dica">Toque na ponta em que a pedra vai.</p>}
          <MaoDomino
            partida={partida}
            lance={lance}
            eu={eu}
            minhaVez={minhaVez}
            ocupado={ocupado}
            origens={origens}
            escolhida={escolhida}
            aoEscolher={setEscolhida}
            jogar={jogar}
            avisar={avisar}
          />
        </div>
      )}
    </>
  );
}
