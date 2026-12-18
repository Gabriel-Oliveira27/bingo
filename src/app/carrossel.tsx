'use client';

import { useEffect, useRef, useState } from 'react';
import { Icone } from '@/components/icones';

type Props = {
  /** Um cartão por item em destaque. */
  slides: React.ReactNode[];
  /** O nome de cada um, para os pontos. */
  nomes: string[];
};

/** Quanto cada destaque fica na tela antes de passar para o próximo (ms). */
const VEZ = 7000;

/**
 * Os destaques do início, um de cada vez. Passam sozinhos a cada 7 segundos, com o ponto de agora enchendo até a troca; o
 * mouse em cima ou o foco num botão seguram, e o botão de pausa para de vez. Quem desliza com o dedo ou escolhe um ponto
 * assume o controle: a troca sozinha para. Sem troca sozinha para quem pediu menos movimento. Com um destaque só, é só o
 * cartão.
 */
export function Carrossel({ slides, nomes }: Props) {
  const trilho = useRef<HTMLDivElement>(null);
  const [atual, setAtual] = useState(0);
  // "pausado": pelo botão ou porque a pessoa assumiu; "segurando": mouse em cima ou foco dentro.
  const [pausado, setPausado] = useState(false);
  const [segurando, setSegurando] = useState(false);
  const [calmo, setCalmo] = useState(false);
  const total = slides.length;

  useEffect(() => {
    const consulta = matchMedia('(prefers-reduced-motion: reduce)');
    const ver = () => setCalmo(consulta.matches);
    ver();
    consulta.addEventListener('change', ver);
    return () => consulta.removeEventListener('change', ver);
  }, []);

  const ir = (i: number) => {
    const t = trilho.current;
    if (t) t.scrollTo({ left: i * t.clientWidth, behavior: calmo ? 'auto' : 'smooth' });
  };

  if (total === 1) return <div className="carrossel">{slides[0]}</div>;

  return (
    <div
      className="carrossel"
      role="region"
      aria-roledescription="carrossel"
      aria-label="Em destaque"
      onMouseEnter={() => setSegurando(true)}
      onMouseLeave={() => setSegurando(false)}
      onFocus={() => setSegurando(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setSegurando(false)}
    >
      <div
        ref={trilho}
        className="carrossel-trilho"
        // Deslizar com o dedo ou com a roda: a pessoa assumiu.
        onPointerDown={(e) => e.pointerType === 'touch' && setPausado(true)}
        onWheel={(e) => Math.abs(e.deltaX) > Math.abs(e.deltaY) && setPausado(true)}
        onScroll={(e) => {
          const t = e.currentTarget;
          setAtual(Math.round(t.scrollLeft / Math.max(1, t.clientWidth)));
        }}
      >
        {slides.map((s, i) => (
          <div key={nomes[i]} className="carrossel-item" role="group" aria-roledescription="destaque" aria-label={`${i + 1} de ${total}: ${nomes[i]}`} inert={i !== atual}>
            {s}
          </div>
        ))}
      </div>
      <div className="carrossel-controles">
        {nomes.map((n, i) => (
          <button
            key={n}
            type="button"
            aria-label={`Mostrar ${n}`}
            aria-current={i === atual ? 'true' : undefined}
            onClick={() => {
              setPausado(true);
              ir(i);
            }}
            className="carrossel-ponto"
          >
            {/* O ponto de agora enche até a troca, e a troca é o fim dele: segurar o mouse em cima pausa os dois juntos. */}
            {i === atual && !calmo && !pausado && (
              <span
                key={atual}
                className="carrossel-vez"
                data-parado={segurando}
                style={{ animationDuration: `${VEZ}ms` }}
                onAnimationEnd={() => ir((atual + 1) % total)}
              />
            )}
          </button>
        ))}
        {!calmo && (
          <button
            type="button"
            onClick={() => setPausado(!pausado)}
            aria-label={pausado ? 'Voltar a passar os destaques' : 'Parar de passar os destaques'}
            title={pausado ? 'Passar sozinho' : 'Parar'}
            className="carrossel-pausa"
          >
            <Icone nome={pausado ? 'jogar' : 'pausa'} className="size-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
