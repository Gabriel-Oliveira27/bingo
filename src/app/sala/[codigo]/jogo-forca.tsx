'use client';

import { useEffect, useRef, useState } from 'react';
import { ALFABETO, semAcento, type LanceForca, type VisaoForca } from '@/domain/jogos/forca';
import type { PropsDoJogo } from './jogo-domino';
import { FolhaForca, PorPalavra, TecladoForca } from './mesa-forca';

type Props = PropsDoJogo<VisaoForca, LanceForca> & {
  /** O nome de cada lugar. */
  nomes: string[];
};

/** A folha e o teclado da forca, que dividem o chute sendo escrito. */
export function JogoForca({ partida, lance, eu, nomes, minhaVez, ocupado, grito, pedir, avisar, assentos }: Props) {
  const { passo, autor, ditas, casas } = partida;
  const [chute, setChute] = useState<string[] | null>(null);
  const vazias = casas.filter((c) => c === null).length;
  const completo = chute !== null && chute.length === vazias;
  // Perdi a vez, ou a folha mudou: o chute pela metade não vale mais.
  useEffect(() => setChute(null), [minhaVez, vazias]);

  const jaFoi = (letra: string) => ditas.some((d) => d.letra === letra);
  function tocar(letra: string) {
    if (ocupado) return;
    if (!minhaVez) return avisar('Ainda não é a sua vez.');
    if (jaFoi(letra)) return avisar(`A letra ${letra} já foi.`);
    if (chute !== null) return setChute(chute.length < vazias ? [...chute, letra] : chute);
    pedir({ tipo: 'letra', letra });
  }
  function chutar() {
    if (ocupado || !minhaVez) return;
    if (chute === null) return setChute([]);
    if (!completo) return;
    let i = 0;
    pedir({ tipo: 'chutar', palavra: casas.map((c) => c ?? chute[i++]).join('') });
  }
  const apagar = () => setChute((c) => c && c.slice(0, -1));

  const possoJogar = eu !== null && eu !== autor && passo === 'letras' && !partida.fim;
  const teclar = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    teclar.current = (e) => {
      const alvo = e.target as HTMLElement;
      if (!possoJogar || e.ctrlKey || e.metaKey || e.altKey || alvo.closest('input, textarea') || document.querySelector('[role=dialog]')) return;
      const letra = e.key.length === 1 ? semAcento(e.key) : '';
      if (ALFABETO.includes(letra)) {
        if (!e.repeat) tocar(letra);
      } else if (chute === null) return;
      else if (e.key === 'Backspace') apagar();
      else if (e.key === 'Escape') setChute(null);
      // Num outro botão, o Enter é dele.
      else if (e.key === 'Enter' && (!alvo.closest('button') || alvo.closest('.forca-tecla'))) chutar();
      else return;
      e.preventDefault();
    };
  });
  useEffect(() => {
    const ouvir = (e: KeyboardEvent) => teclar.current(e);
    window.addEventListener('keydown', ouvir);
    return () => window.removeEventListener('keydown', ouvir);
  }, []);

  return (
    <>
      <div className="mesa-viva">
        <div className="mesa-viva-dentro">
          {assentos}
          <FolhaForca
            partida={partida}
            lance={lance}
            eu={eu}
            autor={autor === null ? null : nomes[autor]}
            chute={chute}
            cancelarChute={() => setChute(null)}
            grito={grito}
          />
        </div>
      </div>
      {eu !== null && (
        <div className="sala-mao">
          {eu !== autor ? (
            <TecladoForca partida={partida} minhaVez={minhaVez && passo === 'letras'} ocupado={ocupado} chute={chute} aoTocar={tocar} apagar={apagar} chutar={chutar} completo={completo} />
          ) : passo === 'palavra' ? (
            <PorPalavra ocupado={ocupado} pedir={pedir} />
          ) : (
            <p className="forca-autor">Você pôs a palavra desta rodada.{!partida.fim && ' Se ninguém adivinhar, o ponto é seu.'}</p>
          )}
        </div>
      )}
    </>
  );
}
