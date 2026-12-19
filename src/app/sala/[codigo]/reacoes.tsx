'use client';

import { createContext, use, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Icone } from '@/components/icones';
import { CaraReacao } from '@/components/reacoes';
import { CARAS, ehCara, nomeDaReacao, PALAVRAS, type Cara, type ChaveReacao, type Palavra } from '@/domain/reacoes';
import { REAGIR_MS } from '@/domain/sala';
import type { EstadoSala } from '@/server/salas';

/** Quanto tempo a reação fica em cima de quem mandou (o mesmo da animação .reacao, em sala.css). */
const MOSTRA_MS = 2_800;
/** Uma reação que chega mais velha que isto (a conexão caiu, a aba estava escondida) já não aparece. */
const VELHA_MS = 3_500;

type NaTela = { n: number; qual: ChaveReacao; desde: number };
const ReacoesNaTela = createContext<Partial<Record<number, NaTela>>>({});

/**
 * As reações que estão na tela agora, por lugar: cada uma aparece uma vez, a mais nova de cada um por cima da anterior. As
 * que já estavam na sala quando a página abriu não aparecem. A do computador vem marcada para daqui a pouco (`ha` negativo):
 * espera a hora.
 */
function useReacoesNaTela(reacoes: EstadoSala['reacoes']) {
  const vista = useRef<number | null>(null);
  const [naTela, setNaTela] = useState<Partial<Record<number, NaTela>>>({});
  const relogios = useRef(new Set<ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const ultima = reacoes.at(-1)?.n ?? 0;
    if (vista.current === null || ultima <= vista.current) {
      vista.current = Math.max(vista.current ?? 0, ultima);
      return;
    }
    const novas = reacoes.filter((r) => r.n > vista.current! && r.ha < VELHA_MS);
    vista.current = ultima;
    const depois = (ms: number, fazer: () => void) => {
      const t = setTimeout(() => {
        relogios.current.delete(t);
        fazer();
      }, ms);
      relogios.current.add(t);
    };
    const mostrar = (r: (typeof novas)[number]) => {
      const desde = performance.now();
      setNaTela((atual) => ({ ...atual, [r.lugar]: { n: r.n, qual: r.qual, desde } }));
      depois(MOSTRA_MS, () =>
        setNaTela((atual) => {
          if (atual[r.lugar]?.n !== r.n) return atual;
          const nova = { ...atual };
          delete nova[r.lugar];
          return nova;
        }),
      );
    };
    for (const r of novas) {
      if (r.ha < 0) depois(-r.ha, () => mostrar(r));
      else mostrar(r);
    }
  }, [reacoes]);
  useEffect(() => {
    const ativos = relogios.current;
    return () => ativos.forEach(clearTimeout);
  }, []);
  return naTela;
}

/** Põe as reações da sala ao alcance de todo lugar que mostra alguém da mesa. */
export function ComReacoes({ reacoes, children }: { reacoes: EstadoSala['reacoes']; children: React.ReactNode }) {
  return <ReacoesNaTela value={useReacoesNaTela(reacoes)}>{children}</ReacoesNaTela>;
}

/** O que o lugar `n` mandou, em cima da figura dele. Nada, se ele não mandou nada agora há pouco. */
export function BalaoReacao({ lugar }: { lugar: number }) {
  const r = use(ReacoesNaTela)[lugar];
  const balao = useRef<HTMLSpanElement>(null);
  // Se o balão aparece de novo noutro lugar da tela (o resultado cobriu a mesa), a animação continua de onde estava.
  useLayoutEffect(() => {
    if (r && balao.current) balao.current.style.animationDelay = `${-(performance.now() - r.desde)}ms`;
  }, [r]);
  if (!r) return null;
  const cara = ehCara(r.qual);
  return (
    <span key={r.n} ref={balao} className="reacao" data-cara={cara} role="img" aria-label={nomeDaReacao(r.qual)}>
      {cara ? <CaraReacao cara={r.qual as Cara} /> : PALAVRAS[r.qual as Palavra]}
    </span>
  );
}

const CHAVES_CARAS = Object.keys(CARAS) as Cara[];
const CHAVES_PALAVRAS = Object.keys(PALAVRAS) as Palavra[];

type PropsReagir = {
  reagir: (qual: ChaveReacao) => void;
  /** Abre para cima: o botão está embaixo. */
  acima?: boolean;
  /** As classes do botão: o de vidro é para cima da mesa; no branco, outro. */
  botao?: string;
  className?: string;
};

/** O botão de reagir e a caixa com as carinhas e as palavras. Escolher manda e fecha; um clique fora ou o Esc só fecham. */
export function BotaoReagir({ reagir, acima = false, botao = 'botao-vidro p-2.5', className = '' }: PropsReagir) {
  const [aberta, setAberta] = useState(false);
  const [calma, setCalma] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    if (!aberta) return;
    const fora = (e: PointerEvent) => !caixa.current?.contains(e.target as Node) && setAberta(false);
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      // O Esc fecha a caixa, e não o resultado por baixo dela.
      e.stopImmediatePropagation();
      setAberta(false);
    };
    document.addEventListener('pointerdown', fora);
    window.addEventListener('keydown', tecla, true);
    return () => {
      document.removeEventListener('pointerdown', fora);
      window.removeEventListener('keydown', tecla, true);
    };
  }, [aberta]);

  useEffect(() => {
    if (!calma) return;
    const t = setTimeout(() => setCalma(false), REAGIR_MS);
    return () => clearTimeout(t);
  }, [calma]);

  function escolher(qual: ChaveReacao) {
    if (calma) return;
    setCalma(true);
    setAberta(false);
    reagir(qual);
  }

  return (
    <div ref={caixa} className={`relative ${className}`}>
      <button
        type="button"
        className={`botao ${botao}`}
        aria-label="Reagir"
        title="Reagir"
        aria-expanded={aberta}
        aria-controls={id}
        onClick={() => setAberta((a) => !a)}
      >
        <Icone nome="reagir" className="size-4.5" />
      </button>
      {aberta && (
        <div id={id} className="reagir-caixa no-claro" data-acima={acima} role="group" aria-label="Reações">
          <div className="reagir-caras">
            {CHAVES_CARAS.map((c) => (
              <button key={c} type="button" className="reagir-cara" disabled={calma} aria-label={CARAS[c]} title={CARAS[c]} onClick={() => escolher(c)}>
                <CaraReacao cara={c} />
              </button>
            ))}
          </div>
          <div className="reagir-palavras">
            {CHAVES_PALAVRAS.map((p) => (
              <button key={p} type="button" className="reagir-palavra" disabled={calma} onClick={() => escolher(p)}>
                {PALAVRAS[p]}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
