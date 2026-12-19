/** O boneco da forca, riscado à caneta. Cada parte tem a cor de quem errou. Só desenho. */

/** Na ordem em que entram: cabeça, corpo, braços e pernas. O traço é torto de propósito: é à mão livre. */
const TRACOS = [
  'M141 44C154 43 163 52 162 65C161 77 152 85 140 85C128 85 119 76 119 64C119 52 128 43 144 44.500',
  'M140 86Q144 112 140 144',
  'M141 99Q124 108 112 127',
  'M141 99Q158 107 169 128',
  'M140 144Q130 164 119 186',
  'M140 144Q153 163 164 185',
];
const ARMACAO = ['M14 208Q62 203 108 208', 'M48 207Q44 110 49 14', 'M40 17Q96 12 150 17', 'M49 55L86 16', 'M140 16Q142 30 140.500 43'];

type Cara = 'calma' | 'nervosa' | 'feliz' | 'fim';

const CARAS: Record<Cara, React.ReactNode> = {
  calma: <path d="M133 61v.01M148 61v.01M134 73Q140 75 147 72.500" />,
  nervosa: <path d="M132 60a1.500 2 0 1 0 .01 0M148 60a1.500 2 0 1 0 .01 0M135 75Q138 71 141 74.500T147 74" />,
  feliz: <path d="M130 61q3-4 6 0M145 61q3-4 6 0M132 70Q140 80 149 70" />,
  fim: <path d="M129 57l7 7M136 57l-7 7M144 57l7 7M151 57l-7 7M134 76.500Q140 71 147 76.500" />,
};

type Props = {
  /** A caneta de quem riscou cada parte. */
  partes: number[];
  /** Quantas das últimas estão sendo riscadas agora. */
  novas?: number;
  /** Alguém acertou a palavra: ele se salvou. */
  salvo?: boolean;
  className?: string;
};

export function Boneco({ partes, novas = 0, salvo = false, className = '' }: Props) {
  const completo = partes.length === TRACOS.length;
  const cara: Cara = completo ? 'fim' : salvo ? 'feliz' : partes.length >= 4 ? 'nervosa' : 'calma';
  return (
    <svg viewBox="4 4 176 212" className={`boneco ${className}`} role="img" aria-label={`Boneco da forca: ${partes.length} de ${TRACOS.length} partes`}>
      <g className="boneco-armacao">
        {ARMACAO.slice(0, 4).map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
      <g className="boneco-corpo" data-completo={completo}>
        <path className="boneco-corda" d={ARMACAO[4]} />
        {partes.map((caneta, i) => (
          <path key={i} d={TRACOS[i]} pathLength={1} data-caneta={caneta % 10} data-nova={i >= partes.length - novas} style={{ '--i': i - (partes.length - novas) } as React.CSSProperties} />
        ))}
        {partes.length > 0 && (
          <g key={cara} className="boneco-cara" data-caneta={partes[0] % 10} data-nova={novas > 0 && (partes.length === novas || completo)}>
            {CARAS[cara]}
          </g>
        )}
      </g>
    </svg>
  );
}
