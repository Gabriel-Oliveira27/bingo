'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Bola } from './bola';
import { SeloBingo } from './selo-bingo';
import { liberarAudio, somAbertura } from './sons';

const ENFEITES = [
  { numero: 7, x: 11, fio: 15, tam: 14, atraso: 0 },
  { numero: 18, x: 29, fio: 26, tam: 11.5, atraso: 0.14 },
  { numero: 24, x: 50, fio: 8, tam: 15.5, atraso: 0.05 },
  { numero: 33, x: 71, fio: 23, tam: 12, atraso: 0.22 },
  { numero: 46, x: 89, fio: 13, tam: 13.5, atraso: 0.1 },
];

/** Marca que o login deixa para a tela inicial tocar a abertura. */
export const CHAVE_ABERTURA = 'bingo:abertura-pendente';

type Props = {
  /** 'login': toca quando o login acabou de acontecer. 'sempre': toca toda vez que a tela abre (sorteador). */
  quando: 'login' | 'sempre';
  /** Nome do evento, mostrado embaixo do título. */
  evento?: string;
  /** Texto do botão que começa. */
  rotulo?: string;
  /** Chamado quando a pessoa começa (o telão segura o sorteio automático até lá). */
  aoComecar?: () => void;
};

/**
 * Tela de abertura do jogo: sobre o azul da Zenir, cinco bolas de bingo (B, I, N, G, O) descem penduradas como
 * enfeites de árvore e o topo vermelho da cartela aparece com o título. Espera o clique em "Começar", que toca a
 * vinheta e libera o som do navegador para o globo.
 */
export function Abertura({ quando, evento, rotulo = 'Começar', aoComecar }: Props) {
  const [estado, setEstado] = useState<'oculta' | 'aberta' | 'saindo'>(quando === 'sempre' ? 'aberta' : 'oculta');
  const comecou = useRef(false);

  useEffect(() => {
    if (quando !== 'login') return;
    try {
      if (sessionStorage.getItem(CHAVE_ABERTURA)) {
        sessionStorage.removeItem(CHAVE_ABERTURA);
        setEstado('aberta');
      }
    } catch {}
  }, [quando]);

  const comecar = useCallback(() => {
    if (comecou.current) return;
    comecou.current = true;
    liberarAudio();
    somAbertura();
    aoComecar?.();
    setEstado('saindo');
    setTimeout(() => setEstado('oculta'), 560);
  }, [aoComecar]);

  useEffect(() => {
    if (estado !== 'aberta') return;
    // Captura: a tela de abertura engole as teclas antes dos atalhos da tela de baixo (espaço sorteia no telão).
    const tecla = (e: KeyboardEvent) => {
      e.stopPropagation();
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
        e.preventDefault();
        comecar();
      }
    };
    window.addEventListener('keydown', tecla, true);
    return () => window.removeEventListener('keydown', tecla, true);
  }, [estado, comecar]);

  if (estado === 'oculta') return null;

  return (
    <div className="abertura no-vermelho" data-saindo={estado === 'saindo'} role="dialog" aria-modal="true" aria-label="Abertura do Bingo de Natal">
      <div className="fita absolute inset-x-0 top-0 z-10" />
      {ENFEITES.map((e) => (
        <div
          key={e.numero}
          className="enfeite"
          style={
            {
              left: `${e.x}%`,
              translate: '-50% 0',
              '--fio': `${e.fio * 0.7}vh`,
              '--atraso': `${e.atraso}s`,
              // Cada enfeite balança no próprio ritmo, como bolas de verdade num galho.
              '--periodo': `${2.1 + (e.numero % 5) * 0.37}s`,
              '--amplitude': `${2 + (e.numero % 3) * 1.3}deg`,
            } as React.CSSProperties
          }
        >
          <div className="enfeite-fio" />
          <div className="enfeite-tampa" style={{ width: `calc(min(${e.tam}vw, ${e.tam * 1.3}vh) * 0.24)` }} />
          <Bola numero={e.numero} tamanho={`min(${e.tam}vw, ${e.tam * 1.3}vh)`} />
        </div>
      ))}

      <div className="absolute inset-x-0 bottom-[8vh] flex flex-col items-center px-6">
        <SeloBingo largura="min(88vw, 46rem, 70vh)" className="abertura-marca" />
        {evento && (
          <p className="abertura-marca mt-5 text-center text-[clamp(1.1rem,2.6vw,2.4rem)] font-extrabold text-white">{evento}</p>
        )}
        <button type="button" onClick={comecar} className="abertura-botao botao botao-vermelho mt-6 px-10 py-4 text-xl" autoFocus>
          {rotulo}
        </button>
      </div>
    </div>
  );
}
