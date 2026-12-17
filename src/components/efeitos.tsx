/** Os efeitos da mesa: a pancada de uma peça pousando e o grito de um lance especial. Só desenho. */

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
