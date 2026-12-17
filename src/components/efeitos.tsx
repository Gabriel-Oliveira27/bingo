/** Os efeitos da mesa: a pancada de uma peça pousando, o grito de um lance especial e as setas do sentido do jogo. Só desenho. */

/** Estrela de pontas desiguais, como a de uma pancada em quadrinhos. Em volta do zero. */
const ESTRELA = Array.from({ length: 24 }, (_, i) => {
  const raio = i % 2 ? 23 + ((i * 7) % 5) : 40 + ((i * 11) % 10);
  const a = (i / 24) * Math.PI * 2;
  return `${(Math.cos(a) * raio).toFixed(1)},${(Math.sin(a) * raio).toFixed(1)}`;
}).join(' ');

/** Aparece quando a peça pousa (o atraso está em .impacto, em sala.css) e some sozinha. */
export function Impacto({ forte = false, style }: { forte?: boolean; style?: React.CSSProperties }) {
  return (
    <span className="impacto" data-forte={forte} style={style} aria-hidden>
      <svg viewBox="-52 -52 104 104">
        <polygon points={ESTRELA} fill="#f2b705" stroke="#fff" strokeWidth="3" strokeLinejoin="round" />
        <polygon points={ESTRELA} fill="#fff" transform="scale(.55) rotate(9)" opacity=".85" />
      </svg>
      {Array.from({ length: 8 }, (_, i) => (
        <i key={i} style={{ '--giro': `${i * 45 + 12}deg` } as React.CSSProperties} />
      ))}
    </span>
  );
}

export function Grito({ children, tom = 'ouro' }: { children: React.ReactNode; tom?: 'ouro' | 'vermelho' }) {
  return (
    <p className="grito" data-tom={tom} aria-hidden>
      {children}
    </p>
  );
}

/** Um quarto e pouco de volta, que engrossa até a ponta da seta. */
const SETA = 'M-71 37A80 80 0 0 1 52 -61L60 -73 78 -33 35 -38 44 -50A66 66 0 0 0 -71 37z';

/** O sentido do jogo, estampado na mesa: o próximo é sempre o da esquerda de quem jogou. */
export function Setas() {
  return (
    <svg viewBox="-100 -100 200 200" className="mesa-setas" aria-hidden>
      <path d={SETA} />
      <path d={SETA} transform="rotate(180)" />
    </svg>
  );
}
