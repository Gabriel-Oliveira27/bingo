'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { NOME_SITE } from '@/domain/site';
import helicoptero from '@/app/jogos/jogo-pixel/helicoptero.png';
import { Bola } from './bola';
import { FrenteCarta } from './carta-baralho';
import { Mina, Produto } from './desenhos';
import { SimboloZenir } from './marca';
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

const AS_DE_ESPADAS = 39;
const POLTRONA = 5;

/** A central: uma peça de cada jogo. */
const PECAS: Peca[] = [
  { chave: 'mina', x: 11, fio: 11, tam: 12, atraso: 0.06, desenho: () => <Mina className="peca-da-abertura" /> },
  { chave: 'carta', x: 30, fio: 15, tam: 13, atraso: 0.14, desenho: (lado) => <Carta lado={lado} /> },
  bola(24, 50, 6, 15, 0),
  {
    chave: 'helicoptero',
    x: 71,
    fio: 20,
    tam: 15,
    atraso: 0.2,
    // eslint-disable-next-line @next/next/no-img-element -- desenho de 64 px ampliado sem suavizar: o otimizador borraria.
    desenho: () => <img src={helicoptero.src} alt="" className="peca-da-abertura [image-rendering:pixelated]" />,
  },
  {
    chave: 'produto',
    x: 89,
    fio: 9,
    tam: 12,
    atraso: 0.1,
    desenho: () => (
      <span className="peca-da-abertura rounded-[18%] bg-[#ffedb3] p-[12%]">
        <Produto nivel={POLTRONA} />
      </span>
    ),
  },
];

function Carta({ lado }: { lado: string }) {
  return (
    <span className="carta" style={{ '--c': `calc(${lado} * 0.82)`, position: 'relative' } as React.CSSProperties}>
      <FrenteCarta carta={AS_DE_ESPADAS} />
    </span>
  );
}

/** Marca que o login deixa para a tela inicial tocar a abertura. */
export const CHAVE_ABERTURA = 'bingo:abertura-pendente';

type Props = {
  /** 'central': toca no início, quando o login acabou de acontecer. 'bingo': toda vez que o telão abre. */
  de: 'central' | 'bingo';
  /** Nome do evento, mostrado embaixo do título. */
  evento?: string;
  /** Texto do botão que começa. */
  rotulo?: string;
  /** Chamado quando a pessoa começa (o telão segura o sorteio automático até lá). */
  aoComecar?: () => void;
};

/**
 * Tela de abertura, como a de um jogo: sobre o azul, as peças saltam para os seus lugares (no clima de Natal, descem
 * penduradas como enfeites de árvore) e a marca aparece com o título. Espera o clique em "Começar", que libera o som do
 * navegador.
 */
export function Abertura({ de, evento, rotulo = 'Começar', aoComecar }: Props) {
  const [estado, setEstado] = useState<'oculta' | 'aberta' | 'saindo'>(de === 'bingo' ? 'aberta' : 'oculta');
  const comecou = useRef(false);

  useEffect(() => {
    if (de !== 'central') return;
    try {
      if (sessionStorage.getItem(CHAVE_ABERTURA)) {
        sessionStorage.removeItem(CHAVE_ABERTURA);
        setEstado('aberta');
      }
    } catch {}
  }, [de]);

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
    <div
      className="abertura no-vermelho"
      data-saindo={estado === 'saindo'}
      role="dialog"
      aria-modal="true"
      aria-label={de === 'bingo' ? 'Abertura do bingo' : `Abertura da ${NOME_SITE}`}
    >
      <div className="fita absolute inset-x-0 top-0 z-10" />
      {(de === 'bingo' ? BOLAS : PECAS).map((p, i) => {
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
        {de === 'bingo' ? (
          <SeloBingo largura="min(88vw, 46rem, 70vh)" className="abertura-marca" />
        ) : (
          <div className="abertura-marca flex items-center gap-[min(4vw,2.4vh,2rem)] text-white" style={{ fontSize: 'min(11.5vw, 13vh, 8rem)' }}>
            <SimboloZenir className="h-[1.1em] w-auto" />
            <p className="leading-[0.95] font-black tracking-[-0.025em]">
              {NOME_SITE.split(' ')[0]} <br />
              {NOME_SITE.split(' ').slice(1).join(' ')}
            </p>
          </div>
        )}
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
