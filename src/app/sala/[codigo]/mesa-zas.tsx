'use client';

import { useLayoutEffect, useMemo, useRef } from 'react';
import { VersoCarta } from '@/components/carta-baralho';
import { FrenteZas } from '@/components/carta-zas';
import { Grito, Impacto } from '@/components/efeitos';
import { anterior, emOrdem, NOME_COR, nomeDaCarta, type Ficha, type LanceZas, type Sentido, type VisaoZas } from '@/domain/jogos/zas';
import { useMedidas } from '@/app/jogos/mesa-de-cartas';
import { Destaque, SentidoDaMesa } from './efeitos-zas';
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
  grito: string | null;
  /** O 7 esperando eu escolher com quem trocar de mão. */
  escolha: React.ReactNode;
};

/**
 * O centro da mesa: as cartas jogadas (o monte fica ao lado da mão). Em volta da de cima, um anel na cor que vale, que é a
 * escolhida depois de coringa e +4, e as setas do sentido do jogo. Com +2 e +4 na mesa, o selo mostra quanto o da vez compra
 * se não responder.
 */
export function MesaZas({ partida, lance, eu, origens, grito, escolha }: PropsMesa) {
  const { mesa, cor, acumulado, sentido } = partida;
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
      <div
        className="pife-pilha zas-mesa"
        data-zas={cor}
        role="img"
        aria-label={`Na mesa: ${nomeDaCarta(mesa.at(-1)!)}. Vale ${cor}.${acumulado ? ` ${acumulado} para comprar.` : ''} O jogo anda ${sentido === 1 ? 'no sentido do relógio' : 'contra o relógio'}.`}
      >
        <SentidoDaMesa sentido={sentido} />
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
      {baixou && <Destaque key={baixou.n} lance={baixou} sentido={sentido} />}
      {escolha}
      {grito && <Grito key={`${grito}${lance?.n ?? ''}`}>{grito}</Grito>}
    </div>
  );
}

type PropsMao = {
  mao: Ficha[];
  lance: LanceZas | null;
  eu: number;
  sentido: Sentido;
  /** Quantos estão na mesa: o 0 passa cada mão para o próximo. */
  pessoas: number;
  origens: Origens;
  /** As que dá para jogar agora. Fora da minha vez, nenhuma. */
  servem: Ficha[];
  /** O coringa ou o +4 esperando a cor, ou o 7 esperando com quem trocar: fica levantado até vir a resposta. */
  escolhida: Ficha | null;
  aoJogar: (f: Ficha) => void;
  botoes: React.ReactNode;
};

/** As minhas cartas, sempre em ordem de cor e número. As que servem sobem um pouco; tocar joga. O que eu compro vem voando. */
export function MaoZas({ mao, lance, eu, sentido, pessoas, origens, servem, escolhida, aoJogar, botoes }: PropsMao) {
  const ordem = useMemo(() => emOrdem(mao), [mao]);
  const [palco, largura] = useMedidas((l) => l);
  const medidas = useMemo(() => (largura ? medirMao(largura, ordem.length) : null), [largura, ordem.length]);
  const vezDeJogar = servem.length > 0;

  /** A mão que o 7 ou o 0 me trouxe: o lugar de quem ela era. */
  const trouxe = lance?.tipo === 'baixou' ? (lance.rodou ? anterior({ sentido, maos: Array.from({ length: pessoas }) }, eu) : lance.lugar === eu ? lance.trocou : lance.trocou === eu ? lance.lugar : undefined) : undefined;

  // Antes de cada pintura: quem chegou vem do monte (ou da mão de outro), e o lugar de cada uma fica guardado para quando ela
  // sair.
  useLayoutEffect(() => {
    const cartas = new Map([...(palco.current?.querySelectorAll<HTMLElement>('[data-ficha]') ?? [])].map((el) => [Number(el.dataset.ficha), el]));
    if (lance?.tipo === 'comprou' && lance.lugar === eu) {
      const de = ondeEsta('[data-monte]');
      let i = 0;
      for (const [ficha, el] of cartas) if (de && origens.current.size && !origens.current.has(ficha)) voar(el, de, { vira: true, duracao: 560, arco: 0.25, atraso: 110 * i++ });
    }
    if (trouxe !== undefined) {
      // Primeiro o 7 ou o 0 pousa; depois as cartas da outra mão chegam, de costas, e viram.
      const de = maoDe(trouxe);
      let i = 0;
      for (const [ficha, el] of cartas) if (de && origens.current.size && !origens.current.has(ficha)) voar(el, de, { vira: true, duracao: 620, arco: 0.3, atraso: 560 + 45 * i++ });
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
                    {((lance?.tipo === 'comprou' && lance.lugar === eu) || trouxe !== undefined) && (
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
