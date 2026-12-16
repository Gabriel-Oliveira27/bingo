'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { liberarAudio, prepararSons, somDecidiu, somDoDesempate } from '@/components/sons';
import { EXPLICA_JOGO, type Jogo, JOGOS, MOSTRA_MS, NOME_JOGO, reveladoDepoisDe } from '@/domain/desempate';
import { NOME_PREMIO, type Premio } from '@/domain/premios';
import { ALTURA, type Cena, corDe, LARGURA } from './cena';
import { montarCena } from './cenas';

const semMovimento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Sem animação, a tela espera um pouco em "Sorteando…" e já mostra o fim. */
const ESPERA_PARADA_MS = 1500;

/** Deixa o canvas na escala do palco (1600 × 900) e nítido no tamanho em que está na tela. */
function pincelDe(canvas: HTMLCanvasElement) {
  const c = canvas.getContext('2d')!;
  const escala = Math.min(2, window.devicePixelRatio || 1);
  const largura = Math.max(1, Math.round(canvas.clientWidth * escala));
  const altura = Math.round((largura * ALTURA) / LARGURA);
  if (canvas.width !== largura) {
    canvas.width = largura;
    canvas.height = altura;
  }
  c.setTransform(largura / LARGURA, 0, 0, largura / LARGURA, 0, 0);
  c.clearRect(0, 0, LARGURA, ALTURA);
  return { c, letra: getComputedStyle(canvas).fontFamily };
}

/** Um instante de cada brincadeira, com os nomes de verdade, para a pessoa saber o que está escolhendo. */
const INSTANTE: Record<Jogo, number> = { corrida: 3650, roleta: 0, lista: 0, pote: 3800 };

function Amostra({ jogo, nomes }: { jogo: Jogo; nomes: string[] }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const poucos = nomes.slice(0, 6).join('\n');
  useEffect(() => {
    const cena = montarCena(jogo, poucos.split('\n'), 0, 5);
    const desenhar = () => canvas.current && cena.desenhar(pincelDe(canvas.current), INSTANTE[jogo]);
    desenhar();
    void document.fonts.ready.then(desenhar);
  }, [jogo, poucos]);
  return <canvas ref={canvas} aria-hidden className="block aspect-video w-full rounded-[10px] bg-azul" />;
}

type PropsEscolha = {
  premio: Premio;
  brinde?: string;
  nomes: string[];
  /** Pede o sorteio ao servidor. Retorna a mensagem de erro, ou null. */
  aoEscolher: (jogo: Jogo) => Promise<string | null>;
  /** Só com cartelas impressas: voltar e corrigir os nomes. */
  aoVoltar?: () => void;
};

/** "Empate!": quem empatou, em quê, e a escolha da brincadeira que decide. */
export function EscolhaDesempate({ premio, brinde, nomes, aoEscolher, aoVoltar }: PropsEscolha) {
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  // O foco fica no título: quem está com o dedo no Espaço de sortear não escolhe uma brincadeira sem querer.
  useEffect(() => titulo.current?.focus(), []);

  async function escolher(jogo: Jogo) {
    if (enviando) return;
    prepararSons('desempate');
    setEnviando(true);
    setErro(null);
    const e = await aoEscolher(jogo);
    setErro(e);
    setEnviando(false);
  }
  const surpresa = () => void escolher(JOGOS[crypto.getRandomValues(new Uint32Array(1))[0] % JOGOS.length]);

  const teclas = useRef<(e: KeyboardEvent) => void>(() => {});
  teclas.current = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    const jogo = JOGOS[Number(e.key) - 1];
    if (jogo) void escolher(jogo);
  };
  useEffect(() => {
    const ouvir = (e: KeyboardEvent) => teclas.current(e);
    window.addEventListener('keydown', ouvir);
    return () => window.removeEventListener('keydown', ouvir);
  }, []);

  const muitos = nomes.length > 6;
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="titulo-empate" className="fixed inset-0 z-40 flex flex-col overflow-y-auto bg-azul text-white">
      <div className="fita flex-none" />
      <div className="mx-auto grid w-full max-w-[112rem] flex-1 content-center gap-[clamp(1rem,3.4vh,2.6rem)] px-[4vw] py-6">
        <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-4">
          <div>
            <h2 ref={titulo} id="titulo-empate" tabIndex={-1} className="bingo-pulo text-[clamp(3rem,min(9vw,14vh),10rem)] leading-[0.9] font-black">
              Empate!
            </h2>
            <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[clamp(1.1rem,1.9vw,2.2rem)] leading-tight font-extrabold">
              <span className="rounded-[0.4em] bg-white px-[0.5em] py-[0.15em] text-vermelho">{NOME_PREMIO[premio]}</span>
              {brinde && <span>{brinde}</span>}
            </p>
          </div>
          <ul aria-label="Quem empatou" className={`flex max-w-[min(52rem,100%)] flex-wrap gap-2.5 font-extrabold ${muitos ? 'text-[clamp(1rem,1.4vw,1.6rem)]' : 'text-[clamp(1.3rem,2.5vw,3rem)]'}`}>
            {nomes.map((nome, i) => (
              <li key={i} className="flex items-center gap-[0.5em] rounded-full bg-white/12 py-[0.25em] pr-[0.8em] pl-[0.3em] leading-tight">
                <span aria-hidden className="size-[1.2em] flex-none rounded-full" style={{ background: corDe(i) }} />
                {nome}
              </li>
            ))}
          </ul>
        </div>

        <section aria-labelledby="titulo-brincadeira">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 id="titulo-brincadeira" className="text-[clamp(1.2rem,1.8vw,2rem)] font-extrabold">
              Como vai ser o desempate?
            </h3>
            <button type="button" disabled={enviando} className="botao botao-vermelho px-6 py-3 text-lg" onClick={surpresa}>
              Surpresa
            </button>
          </div>
          <div className="no-claro mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {JOGOS.map((jogo, i) => (
              <button
                key={jogo}
                type="button"
                disabled={enviando}
                onClick={() => void escolher(jogo)}
                className="grid content-start gap-3 rounded-[20px] bg-white p-3 pb-4 text-left text-tinta transition-transform hover:-translate-y-1 focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-ouro disabled:opacity-60 motion-reduce:transition-none"
              >
                <Amostra jogo={jogo} nomes={nomes} />
                <span className="px-1.5">
                  <span className="flex items-baseline justify-between gap-2 text-[clamp(1.05rem,1.4vw,1.6rem)] leading-tight font-extrabold text-azul">
                    {NOME_JOGO[jogo]}
                    <span aria-hidden className="text-sm text-tinta/70 max-lg:hidden">
                      {i + 1}
                    </span>
                  </span>
                  <span className="mt-1 block text-sm leading-snug font-medium">{EXPLICA_JOGO[jogo]}</span>
                </span>
              </button>
            ))}
          </div>
        </section>

        {(aoVoltar || erro) && (
          <div className="flex flex-wrap items-center gap-4">
            {aoVoltar && (
              <button type="button" disabled={enviando} className="botao botao-vidro" onClick={aoVoltar}>
                Corrigir os nomes
              </button>
            )}
            {erro && (
              <p role="alert" className="rounded-[14px] bg-white px-4 py-3 font-bold text-vermelho-escuro">
                {erro}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

type PropsPalco = {
  premio: Premio;
  brinde?: string;
  jogo: Jogo;
  nomes: string[];
  ganhador: number;
  semente: number;
  /** Quando começou, em performance.now(). Pode ser no passado: entra no meio. */
  inicio: number;
  comSom: boolean;
  /** Já deu para ver quem levou, e os celulares já podem saber. */
  aoTerminar: () => void;
};

/** A brincadeira em andamento. O resultado já veio do servidor; aqui ele é encenado. */
export function PalcoDesempate({ premio, brinde, jogo, nomes, ganhador, semente, inicio, comSom, aoTerminar }: PropsPalco) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [revelado, setRevelado] = useState(false);
  const elenco = nomes.join('\n');
  const cena: Cena = useMemo(() => montarCena(jogo, elenco.split('\n'), ganhador, semente), [jogo, elenco, ganhador, semente]);
  const terminar = useRef(aoTerminar);
  terminar.current = aoTerminar;

  useEffect(() => {
    const parado = semMovimento();
    const revelaEm = parado ? ESPERA_PARADA_MS : cena.duracaoMs;
    const fim = Math.max(revelaEm + MOSTRA_MS, reveladoDepoisDe(jogo) + 200);
    const falta = (ms: number) => Math.max(0, ms - (performance.now() - inicio));
    const timers = [
      setTimeout(() => {
        setRevelado(true);
        if (comSom) somDecidiu();
      }, falta(revelaEm)),
      setTimeout(() => terminar.current(), falta(fim)),
    ];
    let quadro = 0;
    let proximo = 0;
    let ultimoToque = -Infinity;
    const desenhar = () => {
      const t = performance.now() - inicio;
      if (canvas.current) cena.desenhar(pincelDe(canvas.current), parado ? (t < revelaEm ? 0 : cena.duracaoMs + 1000) : t);
      if (!parado)
        for (; proximo < cena.barulhos.length && cena.barulhos[proximo].t <= t; proximo++) {
          const b = cena.barulhos[proximo];
          // O que já passou faz tempo (entrou no meio, aba escondida) fica em silêncio. Batidas juntas soam como uma.
          if (!comSom || t - b.t > 150 || (b.som === 'toque' && b.t - ultimoToque < 35)) continue;
          if (b.som === 'toque') ultimoToque = b.t;
          somDoDesempate(b.som, b.forca);
        }
      quadro = requestAnimationFrame(desenhar);
    };
    desenhar();
    return () => {
      timers.forEach(clearTimeout);
      cancelAnimationFrame(quadro);
    };
  }, [cena, jogo, inicio, comSom]);

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="titulo-palco" className="fixed inset-0 z-40 flex flex-col bg-azul text-white" onPointerDown={liberarAudio}>
      <div className="fita flex-none" />
      <div className="flex min-h-[15vh] flex-none flex-wrap items-center justify-center gap-x-8 gap-y-2 px-[4vw] py-3 text-center">
        <p id="titulo-palco" role="status" className={`leading-none font-black text-balance ${revelado ? 'bingo-pulo text-[clamp(2.4rem,8.5vh,8rem)]' : 'text-[clamp(1.6rem,5.5vh,5rem)]'}`}>
          {revelado ? `Deu ${nomes[ganhador]}!` : 'Quem leva?'}
        </p>
        <p className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[clamp(1rem,2.6vh,2.2rem)] leading-tight font-extrabold">
          <span className="rounded-[0.4em] bg-white px-[0.5em] py-[0.15em] text-vermelho">{NOME_PREMIO[premio]}</span>
          {brinde && <span>{brinde}</span>}
        </p>
      </div>
      <div className="grid min-h-0 flex-1 place-items-center px-2 pb-3 [container-type:size]">
        <canvas ref={canvas} aria-hidden className="block aspect-video w-[min(100cqw,calc(100cqh*16/9))]" />
      </div>
    </div>
  );
}
