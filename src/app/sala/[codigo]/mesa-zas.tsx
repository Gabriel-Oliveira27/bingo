'use client';

import { useLayoutEffect, useMemo, useRef } from 'react';
import { VersoCarta } from '@/components/carta-baralho';
import { FrenteZas } from '@/components/carta-zas';
import { Grito, Impacto } from '@/components/efeitos';
import { emOrdem, NOME_COR, nomeDaCarta, type Ficha, type LanceZas, type VisaoZas } from '@/domain/jogos/zas';
import { useMedidas } from '@/app/jogos/mesa-de-cartas';
import { plural } from './frases';
import type { Origens } from './mesa-domino';
import { medirMao } from './mesa-pife';
import { maoDe, ondeEsta, voar } from './voar';

/** Cada carta cai um pouco torta na mesa, sempre do mesmo jeito. */
const torta = (f: Ficha) => ((f * 37) % 23) - 11;

type PropsMesa = {
  partida: VisaoZas;
  lance: LanceZas | null;
  eu: number | null;
  origens: Origens;
  /** Acende o monte: é a minha vez e o caminho é comprar. */
  chamaMonte: boolean;
  aoTocarMonte: () => void;
  grito: string | null;
};

/**
 * O centro da mesa: o monte e as cartas jogadas. Em volta da de cima, um anel na cor que vale, que é a escolhida depois de
 * coringa e +4. Com +2 e +4 acumulados, o selo mostra quanto o da vez compra se não responder.
 */
export function MesaZas({ partida, lance, eu, origens, chamaMonte, aoTocarMonte, grito }: PropsMesa) {
  const { mesa, cor, acumulado } = partida;
  const caixa = useRef<HTMLSpanElement>(null);
  const baixou = lance?.tipo === 'baixou' ? lance : null;
  useLayoutEffect(() => {
    const el = caixa.current?.lastElementChild as HTMLElement | null | undefined;
    if (!baixou || !el) return;
    const minha = baixou.lugar === eu;
    const de = minha ? (origens.current.get(baixou.ficha) ?? ondeEsta('.sala-mao')) : maoDe(baixou.lugar);
    if (de) voar(el, de, { vira: !minha, giro: minha ? 20 : baixou.lugar % 2 ? 120 : -120 });
    // Uma vez por lance.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baixou?.n]);

  return (
    <div className="mesa-centro pife-centro">
      <button type="button" className="pife-pilha" data-chama={chamaMonte} data-virou={lance?.tipo === 'virou'} onClick={aoTocarMonte} aria-label={`Comprar do monte, ${plural(partida.monte, 'carta', 'cartas')}`}>
        <span className="pife-monte" data-monte>
          {Array.from({ length: Math.min(7, Math.ceil(partida.monte / 10)) }, (_, i) => (
            <span key={i} className="carta" style={{ translate: `0 ${-i * 0.28}em` }}>
              <VersoCarta />
            </span>
          ))}
        </span>
        <span className="pife-legenda">Monte · {partida.monte}</span>
      </button>
      <div className="pife-pilha zas-mesa" data-zas={cor} role="img" aria-label={`Na mesa: ${nomeDaCarta(mesa.at(-1)!)}. Vale ${cor}.${acumulado ? ` ${acumulado} para comprar.` : ''}`}>
        <span className="pife-lixo zas-pilha" data-lixo>
          {baixou && <Impacto key={baixou.n} forte={baixou.acumulado > 0} />}
          <span ref={caixa} className="pife-lixo-cartas">
            {mesa.map((f, i) => (
              <span key={f} className="carta" style={{ rotate: `${torta(f)}deg`, zIndex: i }}>
                <span className="vira">
                  <span className="vira-frente">
                    <FrenteZas ficha={f} />
                  </span>
                  {f === baixou?.ficha && (
                    <span className="vira-costas">
                      <VersoCarta />
                    </span>
                  )}
                </span>
              </span>
            ))}
          </span>
          {acumulado > 0 && (
            <span key={acumulado} className="zas-acumulado">
              +{acumulado}
            </span>
          )}
        </span>
        <span className="pife-legenda zas-legenda">
          <i aria-hidden />
          {NOME_COR[cor]}
        </span>
      </div>
      {grito && <Grito key={`${grito}${lance?.n ?? ''}`}>{grito}</Grito>}
    </div>
  );
}

type PropsMao = {
  mao: Ficha[];
  lance: LanceZas | null;
  eu: number;
  origens: Origens;
  /** As que dá para jogar agora. Fora da minha vez, nenhuma. */
  servem: Ficha[];
  /** O coringa ou o +4 esperando a cor: fica levantado até ela vir. */
  escolhida: Ficha | null;
  aoJogar: (f: Ficha) => void;
  botoes: React.ReactNode;
};

/** As minhas cartas, sempre em ordem de cor e número. As que servem sobem um pouco; tocar joga. O que eu compro vem voando. */
export function MaoZas({ mao, lance, eu, origens, servem, escolhida, aoJogar, botoes }: PropsMao) {
  const ordem = useMemo(() => emOrdem(mao), [mao]);
  const [palco, largura] = useMedidas((l) => l);
  const medidas = useMemo(() => (largura ? medirMao(largura, ordem.length) : null), [largura, ordem.length]);
  const vezDeJogar = servem.length > 0;

  // Antes de cada pintura: quem chegou vem do monte, e o lugar de cada uma fica guardado para quando ela sair.
  useLayoutEffect(() => {
    const cartas = new Map([...(palco.current?.querySelectorAll<HTMLElement>('[data-ficha]') ?? [])].map((el) => [Number(el.dataset.ficha), el]));
    if (lance?.tipo === 'comprou' && lance.lugar === eu) {
      const de = ondeEsta('[data-monte]');
      let i = 0;
      for (const [ficha, el] of cartas) if (de && origens.current.size && !origens.current.has(ficha)) voar(el, de, { vira: true, duracao: 560, arco: 0.25, atraso: 110 * i++ });
    }
    origens.current = new Map([...cartas].map(([ficha, el]) => [ficha, el.getBoundingClientRect()]));
  });

  return (
    <>
      <div className="pife-botoes">{botoes}</div>
      <div ref={palco} className="pife-mao zas-mao" role="group" aria-label="Suas cartas" style={{ '--c': `${medidas?.c ?? 0}px`, height: medidas?.altura } as React.CSSProperties}>
        {medidas &&
          // Sempre na mesma ordem no HTML: a carta que chega só muda de lugar na tela.
          [...mao]
            .sort((a, b) => a - b)
            .map((ficha) => {
              const i = ordem.indexOf(ficha);
              const { x, y } = medidas.onde(i);
              const serve = servem.includes(ficha);
              const sobe = escolhida === ficha ? 0.3 : serve ? 0.14 : 0;
              return (
                <button
                  key={ficha}
                  type="button"
                  className="carta"
                  data-ficha={ficha}
                  data-serve={vezDeJogar ? serve : undefined}
                  data-escolhida={escolhida === ficha}
                  aria-label={`${nomeDaCarta(ficha)}${serve ? ', serve' : ''}`}
                  style={{ transform: `translate(${x}px, ${y - medidas.c * sobe}px)`, zIndex: i, '--i': i } as React.CSSProperties}
                  onClick={() => aoJogar(ficha)}
                >
                  <span className="vira">
                    <span className="vira-frente">
                      <FrenteZas ficha={ficha} />
                    </span>
                    {lance?.tipo === 'comprou' && lance.lugar === eu && (
                      <span className="vira-costas">
                        <VersoCarta />
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
      </div>
    </>
  );
}
