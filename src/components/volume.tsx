'use client';

import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { Icone } from './icones';
import { Interruptor } from './interruptor';
import { assinarSons, liberarAudio, ligarSomDoGiro, mudarVolume, somDoGiroLigado, somRevelar, VOLUME_PADRAO, volumeAtual } from './sons';

const useVolume = () => useSyncExternalStore(assinarSons, volumeAtual, () => VOLUME_PADRAO);

/** Volume dos sons e da narração, e o som do giro, neste aparelho. Cada mudança toca uma amostra. */
export function ControleVolume({ className = '' }: { className?: string }) {
  const volume = useVolume();
  const giro = useSyncExternalStore(assinarSons, somDoGiroLigado, () => true);
  const id = useId();
  const provar = () => {
    liberarAudio();
    if (volumeAtual() > 0) somRevelar(2);
  };
  return (
    <div className={`text-azul ${className}`}>
      <div className="flex items-center gap-3 font-bold">
        <Icone nome={volume > 0 ? 'som' : 'mudo'} />
        <label htmlFor={id}>Volume</label>
        <output htmlFor={id} className="ml-auto font-extrabold tabular-nums">
          {volume > 0 ? `${Math.round(volume * 100)}%` : 'Mudo'}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={0}
        max={100}
        step={5}
        value={Math.round(volume * 100)}
        onChange={(e) => mudarVolume(Number(e.target.value) / 100)}
        onPointerUp={provar}
        onKeyUp={(e) => /^(Arrow|Home|End|Page)/.test(e.key) && provar()}
        className="mt-2 w-full accent-vermelho"
        aria-valuetext={volume > 0 ? `${Math.round(volume * 100)} por cento` : 'mudo'}
      />
      <div className="mt-2 flex items-center justify-between gap-3">
        <span className="font-bold">Som do giro</span>
        <Interruptor ligado={giro} aoMudar={ligarSomDoGiro} rotulo="Som do giro do globo" />
      </div>
    </div>
  );
}

/** Ícone de som na barra do topo, que abre o controle de volume. */
export function BotaoVolume({ className = '' }: { className?: string }) {
  const volume = useVolume();
  const [aberto, setAberto] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);
  const botao = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!aberto) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setAberto(false);
      botao.current?.focus();
    };
    const fora = (e: Event) => {
      if (!caixa.current?.contains(e.target as Node)) setAberto(false);
    };
    window.addEventListener('keydown', tecla);
    window.addEventListener('pointerdown', fora);
    window.addEventListener('focusin', fora);
    return () => {
      window.removeEventListener('keydown', tecla);
      window.removeEventListener('pointerdown', fora);
      window.removeEventListener('focusin', fora);
    };
  }, [aberto]);

  return (
    <div ref={caixa} className={`relative ${className}`}>
      <button
        ref={botao}
        type="button"
        aria-label="Sons"
        title="Sons"
        aria-expanded={aberto}
        onClick={() => setAberto(!aberto)}
        className="grid size-7.5 place-items-center rounded-[7px] hover:bg-white/15"
      >
        <Icone nome={volume > 0 ? 'som' : 'mudo'} className="size-4.5" />
      </button>
      {aberto && (
        <div className="no-claro surgir absolute top-9 right-0 z-30 w-64 rounded-[16px] bg-white p-4 text-base shadow-[0_18px_50px_-12px_rgb(31_25_96/0.55)]">
          <ControleVolume />
        </div>
      )}
    </div>
  );
}
