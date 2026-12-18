'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Bola } from './bola';
import { SeloBingo } from './selo-bingo';
import { liberarAudio } from './sons';

type Peca = { chave: string; /** Centro, em % da largura. */ x: number; /** Altura do fio, em vh. */ fio: number; /** Lado, em vw. */ tam: number; atraso: number; desenho: (lado: string) => React.ReactNode };

const bola = (numero: number, x: number, fio: number, tam: number, atraso: number): Peca => ({
  chave: `bola-${numero}`,
  x,
  fio,
  tam,
  atraso,
  desenho: (lado) => <Bola numero={numero} tamanho={lado} />,
});

/** O bingo: uma bola de cada letra. */
const BOLAS: Peca[] = [bola(7, 11, 10.5, 14, 0), bola(18, 29, 18, 11.5, 0.14), bola(24, 50, 5.5, 15.5, 0.05), bola(33, 71, 16, 12, 0.22), bola(46, 89, 9, 13.5, 0.1)];

type Props = {
  /** Nome do evento, mostrado embaixo do título. */
  evento?: string;
  /** Texto do botão que começa. */
  rotulo?: string;
  /** Chamado quando a pessoa começa (o telão segura o sorteio automático até lá). */
  aoComecar?: () => void;
};

/**
 * A abertura do telão do bingo, como a de um jogo: sobre o azul, as bolas saltam para os seus lugares (no clima de Natal,
 * descem penduradas como enfeites de árvore) e o selo aparece com o nome do evento. Espera o clique em "Começar", que
 * libera o som do navegador. A central não tem abertura: depois do login, entra direto.
 */
export function Abertura({ evento, rotulo = 'Começar', aoComecar }: Props) {
  const [estado, setEstado] = useState<'oculta' | 'aberta' | 'saindo'>('aberta');
  const comecou = useRef(false);

  const comecar = useCallback(() => {
    if (comecou.current) return;
    comecou.current = true;
    liberarAudio();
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
    <div className="abertura no-vermelho" data-saindo={estado === 'saindo'} role="dialog" aria-modal="true" aria-label="Abertura do bingo">
      <div className="fita absolute inset-x-0 top-0 z-10" />
      {BOLAS.map((p, i) => {
        const lado = `min(${p.tam}vw, ${p.tam * 1.3}vh)`;
        return (
          <div
            key={p.chave}
            className="enfeite"
            style={
              {
                left: `${p.x}%`,
                translate: '-50% 0',
                '--lado': lado,
                '--fio': `${p.fio}vh`,
                '--atraso': `${p.atraso}s`,
                '--de-x': `${50 - p.x}vw`,
                // Cada peça balança no próprio ritmo, como enfeites de verdade num galho.
                '--periodo': `${2.1 + i * 0.37}s`,
                '--amplitude': `${2 + (i % 3) * 1.3}deg`,
              } as React.CSSProperties
            }
            aria-hidden
          >
            <div className="enfeite-fio" />
            <div className="enfeite-tampa" style={{ width: `calc(${lado} * 0.24)` }} />
            {p.desenho(lado)}
          </div>
        );
      })}

      <div className="absolute inset-x-0 bottom-[8vh] flex flex-col items-center px-6">
        <SeloBingo largura="min(88vw, 46rem, 70vh)" className="abertura-marca" />
        {evento && (
          <p className="abertura-marca mt-5 text-center text-[clamp(1.1rem,2.6vw,2.4rem)] font-extrabold text-white">{evento}</p>
        )}
        <button type="button" onClick={comecar} className="abertura-botao botao botao-vermelho mt-[min(2.5rem,5vh)] px-10 py-4 text-xl" autoFocus>
          {rotulo}
        </button>
      </div>
    </div>
  );
}
