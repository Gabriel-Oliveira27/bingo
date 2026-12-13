'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Bola } from '@/components/bola';
import { Icone, type NomeIcone } from '@/components/icones';
import { prepararSons, somPresenteAbre, somPresenteBalanca, somPresenteChega } from '@/components/sons';
import { SeloNovo } from './cartao-evento';
import type { EventoResumo } from './tela-inicio';

/** Quando a caixa que cai na lista toca o chão (42% de presente-cair, em animacoes.css). */
const POUSA_MS = 315;
const BALANCO_MS = 950;
const ABRIR_MS = 1350;
/** Segundos de cada tranco, os mesmos da animação presente-balancar. */
const GOLPES = [0.07, 0.15, 0.31, 0.41, 0.6, 0.72];

// Uma bola de cada letra (B, I, N, G, O) pula para fora da caixa.
const BOLAS = [
  { numero: 7, x: -9, y: -7, atraso: 0 },
  { numero: 18, x: -5, y: -10, atraso: 60 },
  { numero: 25, x: 0, y: -11.5, atraso: 20 },
  { numero: 33, x: 5, y: -10, atraso: 90 },
  { numero: 46, x: 9, y: -6.5, atraso: 40 },
];

/** balancando: três trancos. abrindo: a tampa voa, as bolas pulam e o evento sai da caixa. aberto: por onde começar. */
type Etapa = 'fechado' | 'balancando' | 'abrindo' | 'aberto';

type Props = {
  evento: EventoResumo;
  /** Acabou de ser criado: cai na lista. */
  recem: boolean;
  aoAbrir: () => void;
  /** "Decidir depois": o presente vira o cartão comum do evento. */
  aoDecidirDepois: () => void;
};

/** Um evento que ninguém abriu ainda: um presente na lista. O clique abre a caixa ali mesmo, e o evento sai dela. */
export function CartaoPresente({ evento, recem, aoAbrir, aoDecidirDepois }: Props) {
  const cartao = useRef<HTMLLIElement>(null);
  const botao = useRef<HTMLButtonElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const alturaFechado = useRef(0);
  const [etapa, setEtapa] = useState<Etapa>('fechado');

  useEffect(() => {
    if (!recem) return;
    botao.current?.focus({ preventScroll: true });
    botao.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    const t = setTimeout(somPresenteChega, POUSA_MS);
    return () => clearTimeout(t);
  }, [recem]);

  function abrir() {
    if (etapa !== 'fechado') return;
    prepararSons('presente');
    alturaFechado.current = cartao.current?.offsetHeight ?? 0;
    aoAbrir();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      somPresenteAbre();
      setEtapa('aberto');
    } else {
      somPresenteBalanca(GOLPES);
      setEtapa('balancando');
    }
  }

  useEffect(() => {
    if (etapa === 'balancando') {
      const t = setTimeout(() => {
        somPresenteAbre();
        setEtapa('abrindo');
      }, BALANCO_MS);
      return () => clearTimeout(t);
    }
    if (etapa === 'abrindo') {
      const t = setTimeout(() => setEtapa('aberto'), ABRIR_MS);
      return () => clearTimeout(t);
    }
    if (etapa === 'aberto') {
      titulo.current?.focus({ preventScroll: true });
      cartao.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [etapa]);

  // O evento pode ser mais alto ou mais baixo que o presente: a lista acompanha sem pulo.
  useLayoutEffect(() => {
    const el = cartao.current;
    if (etapa !== 'abrindo' || !el) return;
    el.animate([{ height: `${alturaFechado.current}px` }, { height: `${el.offsetHeight}px` }], {
      duration: 600,
      delay: 250,
      fill: 'backwards',
      easing: 'cubic-bezier(0.3, 0, 0.2, 1)',
    });
  }, [etapa]);

  const abrindo = etapa === 'abrindo';
  return (
    <li ref={cartao} className="presente-cartao" data-recem={recem} data-etapa={etapa}>
      {abrindo && (
        <span className="presente-brilho" aria-hidden>
          <span />
        </span>
      )}
      {etapa !== 'aberto' && (
        <button
          ref={botao}
          type="button"
          className="presente-botao"
          aria-label={`Abrir o presente: ${evento.nome}`}
          aria-disabled={etapa !== 'fechado'}
          // Já no toque, para o som estar pronto quando a caixa balançar. No teclado, fica para o clique.
          onPointerDown={() => prepararSons('presente')}
          onClick={abrir}
        >
          <Caixa>
            {abrindo &&
              BOLAS.map((b) => (
                <span
                  key={b.numero}
                  className="presente-bola"
                  style={{ '--x': `${b.x}em`, '--y': `${b.y}em`, animationDelay: `${b.atraso}ms` } as React.CSSProperties}
                >
                  <Bola numero={b.numero} tamanho="calc(2.8 * var(--em-caixa))" />
                </span>
              ))}
          </Caixa>
          <span className="presente-texto max-w-full text-xl leading-tight font-extrabold text-balance break-words text-azul">
            {evento.nome}
          </span>
          <span className="presente-texto text-sm font-semibold text-tinta/80">Clique para abrir</span>
        </button>
      )}
      {(abrindo || etapa === 'aberto') && (
        <PorOndeComecar ref={titulo} evento={evento} pronto={etapa === 'aberto'} aoDecidirDepois={aoDecidirDepois} />
      )}
    </li>
  );
}

/** A caixa fechada. `children` fica dentro dela, entre o fundo e a frente. */
function Caixa({ children }: { children?: React.ReactNode }) {
  return (
    <span className="presente-caixa" aria-hidden>
      <span className="presente-fundo" />
      {children}
      <span className="presente-frente" />
      <span className="presente-tampa">
        <svg viewBox="-2 2 84 40" className="presente-laco" fill="#fff">
          <path d="M40 34C30 12 12 0 5 9s8 24 35 25zM40 34C50 12 68 0 75 9s-8 24-35 25z" />
          <path d="M40 30 26 40h9zM40 30l14 10h-9z" />
          <circle cx="40" cy="31" r="6" />
        </svg>
      </span>
    </span>
  );
}

type PropsComecar = {
  ref: React.Ref<HTMLHeadingElement>;
  evento: EventoResumo;
  /** Enquanto ele ainda sai da caixa, não dá para clicar. */
  pronto: boolean;
  aoDecidirDepois: () => void;
};

/** O evento recém-saído da caixa, com a primeira decisão: configurar o jogo ou já liberar as cartelas. */
function PorOndeComecar({ ref, evento, pronto, aoDecidirDepois }: PropsComecar) {
  const router = useRouter();
  const [erro, setErro] = useState<string | null>(null);
  const [indo, setIndo] = useState(false);

  async function escolher(para: 'configurar' | 'cartelas') {
    if (indo) return;
    setIndo(true);
    setErro(null);
    if (para === 'cartelas') {
      try {
        const r = await fetch(`/api/eventos/${evento.slug}/acao`, { method: 'POST', body: JSON.stringify({ acao: 'abrir-inscricoes' }) });
        if (!r.ok) throw new Error();
      } catch {
        setErro('Não deu para abrir a distribuição agora. Tente de novo.');
        setIndo(false);
        return;
      }
    }
    router.push(`/eventos/${evento.slug}/${para}`);
  }

  const opcao = (para: 'configurar' | 'cartelas', icone: NomeIcone, nome: string, texto: string) => (
    <button
      type="button"
      onClick={() => escolher(para)}
      disabled={indo}
      className={`flex items-center gap-4 rounded-[14px] px-4 py-3.5 text-left ${para === 'configurar' ? 'botao-vermelho' : 'botao-claro'} disabled:opacity-70`}
    >
      <Icone nome={icone} className="size-7" />
      <span>
        <span className="block leading-tight font-extrabold">{nome}</span>
        <span className="mt-0.5 block text-sm font-medium">{texto}</span>
      </span>
    </button>
  );

  return (
    <div className="presente-evento @container" inert={!pronto}>
      <h2 ref={ref} tabIndex={-1} className="text-xl leading-tight font-extrabold break-words text-azul">
        {evento.nome}
      </h2>
      <p className="mt-1.5 flex items-center gap-2 text-sm font-bold">
        <SeloNovo />
        <span className="flex items-center gap-2">
          <span className="size-2.5 flex-none rounded-full bg-azul-borda" aria-hidden />
          Ainda não iniciado
        </span>
      </p>
      <h3 className="mt-4 mb-2.5 font-extrabold text-azul">Por onde começar?</h3>
      <div className="grid gap-2.5 @min-[34rem]:grid-cols-2">
        {opcao('configurar', 'ajustes', 'Configurar o jogo', 'Bolas, jeito de ganhar, globo e automático')}
        {opcao('cartelas', 'cartela', 'Liberar as cartelas', 'Já vale o padrão: 50 bolas, cartela cheia')}
      </div>
      {erro && (
        <p role="alert" className="mt-3 text-sm font-semibold text-vermelho-escuro">
          {erro}
        </p>
      )}
      <button
        type="button"
        className="mt-2 self-start py-1.5 text-sm font-bold text-azul underline-offset-4 hover:underline"
        onClick={aoDecidirDepois}
      >
        Decidir depois
      </button>
    </div>
  );
}
