'use client';

import { useEffect, useRef } from 'react';
import { assinarSons, ganhoAtual } from '@/components/sons';
import { registrarPartida } from '../partida';
import { iniciarJogoPixel } from './motor';
import './jogo-pixel.css';

/** O jogo do Weslle Lacerda. Aqui só fica a moldura; quem desenha e manda nos botões é o motor dele. */
export function TelaJogoPixel() {
  const palco = useRef<HTMLElement>(null);
  useEffect(
    () =>
      iniciarJogoPixel(palco.current!, {
        volume: ganhoAtual,
        assinarVolume: assinarSons,
        // Cada fase tem o seu placar (o tempo, ganhando); o "Mar sem fim", o de quantos resgatou.
        aoTerminar: ({ fase, nome, venceu, segundos, resgatados }) =>
          registrarPartida({
            jogo: 'jogo-pixel',
            modo: fase,
            nomeModo: nome.charAt(0) + nome.slice(1).toLocaleLowerCase('pt-BR'),
            venceu,
            segundos: Number.isFinite(segundos) ? Math.round(segundos * 10) / 10 : null,
            pontos: resgatados,
          }),
      }),
    [],
  );
  return (
    <main ref={palco} className="jogo-pixel">
      <h1 className="sr-only">Jogo Pixel, de Weslle Lacerda</h1>
      <div>
        <canvas width={270} height={600} role="img" aria-label="Jogo de resgate com helicóptero, com modos história, campanha e arcade, e conquistas. Setas e Enter escolhem; setas ou WASD pilotam e P pausa, ou as teclas escolhidas em Configurar teclas." />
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
