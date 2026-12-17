import { SimboloZenir } from './marca';

/** Onde ficam os pontos em cada metade, numa régua de 100. Os de 6 são três por dois. */
const [A, M, Z] = [27, 50, 73];
const PONTOS: [number, number][][] = [
  [],
  [[M, M]],
  [[A, A], [Z, Z]],
  [[A, A], [M, M], [Z, Z]],
  [[A, A], [Z, A], [A, Z], [Z, Z]],
  [[A, A], [Z, A], [M, M], [A, Z], [Z, Z]],
  [[A, 23], [A, M], [A, 77], [Z, 23], [Z, M], [Z, 77]],
];
/** Cada número tem a sua cor, como nos dominós de osso: dá para achar a pedra de longe. Todas passam de 4:1 no branco. */
const CORES = ['', '#e30613', '#312783', '#0b7a55', '#8a35b8', '#a86500', '#1f1960'];

/**
 * Uma pedra de dominó em pé, com `cima` e `baixo`. O tamanho vem de fora: é sempre o dobro de alta do que de larga. Para
 * deitar, gire o elemento.
 */
export function Pedra({ cima, baixo, className = '' }: { cima: number; baixo: number; className?: string }) {
  return (
    <svg viewBox="0 0 100 200" className={className} aria-hidden>
      <rect x="2.500" y="2.500" width="95" height="195" rx="17" fill="#fff" stroke="#1f1960" strokeOpacity=".4" strokeWidth="3" />
      <path d="M10 190.500h80" stroke="#1f1960" strokeOpacity=".14" strokeWidth="5" strokeLinecap="round" />
      <path d="M17 100h66" stroke="#1f1960" strokeOpacity=".4" strokeWidth="4" strokeLinecap="round" />
      <circle cx="50" cy="100" r="6" fill="#f2b705" stroke="#1f1960" strokeOpacity=".4" strokeWidth="2" />
      {[cima, baixo].map((n, metade) =>
        PONTOS[n].map(([x, y]) => <circle key={`${metade}-${x}-${y}`} cx={x} cy={y * 0.94 + 3 + metade * 100} r="9.500" fill={CORES[n]} />),
      )}
    </svg>
  );
}

/** As costas da pedra: os losangos das cartas, com o símbolo da Zenir. */
export function VersoPedra({ className = '' }: { className?: string }) {
  return (
    <span className={`pedra-verso ${className}`}>
      <SimboloZenir className="pedra-verso-simbolo" />
    </span>
  );
}
