'use client';

import { useEffect, useRef } from 'react';
import { assinarSons, ganhoAtual } from '@/components/sons';
import { iniciarJogoPixel } from './motor';
import './jogo-pixel.css';

/** O jogo do Weslle Lacerda. Aqui só fica a moldura; quem desenha e manda nos botões é o motor dele. */
export function TelaJogoPixel() {
  const palco = useRef<HTMLElement>(null);
  useEffect(() => iniciarJogoPixel(palco.current!, { volume: ganhoAtual, assinarVolume: assinarSons }), []);
  return (
    <main ref={palco} className="jogo-pixel">
      <h1 className="sr-only">Jogo Pixel, de Weslle Lacerda</h1>
      <div>
        <canvas width={270} height={600} role="img" aria-label="Jogo de resgate com helicóptero, em seis fases. Setas escolhem a fase e Enter começa. Setas ou WASD pilotam, P pausa." />
        {/* O motor mostra cada botão na hora dele. */}
        <button type="button" data-b="bp" className="btn" aria-label="Pausar" hidden>
          <i />
          <i />
        </button>
        <button type="button" data-b="bl" data-k="left" className="btn" aria-label="Voltar" hidden />
        <button type="button" data-b="br" data-k="right" className="btn" aria-label="Avançar" hidden />
        <button type="button" data-b="bu" data-k="up" className="btn" aria-label="Subir" hidden />
        <button type="button" data-b="bd" data-k="down" className="btn" aria-label="Descer" hidden />
      </div>
    </main>
  );
}
