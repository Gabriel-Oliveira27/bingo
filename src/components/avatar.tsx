import { corDasIniciais, iniciais, NOME_AVATAR, type Avatar as ChaveAvatar } from '@/domain/avatares';

const AZUL = '#312783';
const TINTA = '#1f1960';
const VERMELHO = '#e30613';
const OURO = '#f2b705';
const CLARO = '#ecebf6';

/** Os pontos de uma estrela de cinco pontas. */
function pontasDaEstrela(cx: number, cy: number, fora: number, dentro: number) {
  return Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 ? dentro : fora;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    return `${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`;
  });
}
const estrela = (cx: number, cy: number, fora: number, dentro: number) => pontasDaEstrela(cx, cy, fora, dentro).join(' ');
/** A metade esquerda da estrela, a que pega a luz. */
const ESTRELA_LUZ = (() => {
  const p = pontasDaEstrela(32, 32, 19, 8);
  return [p[0], p[9], p[8], p[7], p[6], p[5], '32,32'].join(' ');
})();

const ESPADA = 'M12 2C9 6 4 9 4 13a4 4 0 0 0 7 2.6V17l-2 4h6l-2-4v-1.4A4 4 0 0 0 20 13c0-4-5-7-8-11z';

/**
 * Cada desenho num quadro de 64: o fundo é uma cor da marca, a peça tem uma sombra chapada embaixo e uma luz no alto à
 * esquerda. Ficam nítidos de 28 a 120 pixels.
 */
const DESENHOS: Record<ChaveAvatar, { fundo: string; desenho: React.ReactNode }> = {
  bola: {
    fundo: AZUL,
    desenho: (
      <>
        <ellipse cx="33" cy="53" rx="15" ry="3.5" fill="#211a63" />
        <circle cx="32" cy="31" r="19" fill="#fff" />
        <path d="M45.4 17.6A19 19 0 0 1 32 50 19 19 0 0 1 17.4 43.2 19 19 0 0 0 45.4 17.6z" fill="#d9d6ee" />
        <circle cx="32" cy="31" r="10.5" fill={VERMELHO} />
        <circle cx="32" cy="31" r="7" fill="#fff" />
        <text x="32" y="35" textAnchor="middle" fontSize="11" fontWeight="900" fill={TINTA} fontFamily="Arial, sans-serif">
          7
        </text>
        <ellipse cx="24" cy="20" rx="5" ry="3" fill="#fff" opacity=".9" transform="rotate(-35 24 20)" />
      </>
    ),
  },
  domino: {
    fundo: OURO,
    desenho: (
      <g transform="rotate(-18 32 32)">
        <rect x="25" y="16" width="18" height="38" rx="4" fill="#c99400" />
        <rect x="22" y="12" width="18" height="38" rx="4" fill="#fff" stroke={TINTA} strokeWidth="1.6" />
        <path d="M25 31h12" stroke={TINTA} strokeWidth="1.6" strokeLinecap="round" />
        {[
          [26.5, 17],
          [31, 21.5],
          [35.5, 26],
          [26.5, 36],
          [35.5, 36],
          [26.5, 45],
          [35.5, 45],
        ].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="2.1" fill={TINTA} />
        ))}
      </g>
    ),
  },
  as: {
    fundo: VERMELHO,
    desenho: (
      <g transform="rotate(9 32 32)">
        <rect x="22" y="15" width="24" height="35" rx="3.5" fill="#b0040e" />
        <rect x="19" y="12" width="24" height="35" rx="3.5" fill="#fff" />
        <text x="22.5" y="20.5" fontSize="7.5" fontWeight="900" fill={TINTA} fontFamily="Arial, sans-serif">
          A
        </text>
        <path d={ESPADA} fill={TINTA} transform="translate(21.2 21) scale(.82)" />
      </g>
    ),
  },
  coroa: {
    fundo: TINTA,
    desenho: (
      <>
        <ellipse cx="32" cy="51" rx="17" ry="3" fill="#120e3d" />
        <path d="M15 44l-2-19 10 8 9-13 9 13 10-8-2 19z" fill={OURO} />
        <path d="M32 20l9 13 10-8-2 19H32z" fill="#d49e00" />
        <rect x="15" y="43" width="34" height="6" rx="2" fill="#d49e00" />
        {[
          [13, 25],
          [32, 19],
          [51, 25],
        ].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="3.2" fill={OURO} />
        ))}
        <circle cx="32" cy="37" r="3.4" fill={VERMELHO} />
        <circle cx="31" cy="36" r="1.1" fill="#fff" opacity=".8" />
      </>
    ),
  },
  helicoptero: {
    fundo: '#2b2470',
    desenho: (
      <>
        {[
          [14, 8],
          [48, 12],
          [20, 50],
          [52, 44],
        ].map(([x, y]) => (
          <path key={x} d={`M${x} ${y}l-2 6`} stroke="#6f67b8" strokeWidth="1.6" strokeLinecap="round" />
        ))}
        <path d="M13 22h34" stroke={CLARO} strokeWidth="3" strokeLinecap="round" />
        <rect x="29" y="22" width="3" height="6" fill={CLARO} />
        <path d="M40 33h12l2-5" stroke={CLARO} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <ellipse cx="30" cy="35" rx="13" ry="8.5" fill="#fff" />
        <path d="M17.5 36.5a13 8.5 0 0 0 25 0z" fill="#cfcbea" />
        <path d="M21 33a9 6 0 0 1 9-5.5v6z" fill="#7fc4f2" />
        <path d="M21 46h19M25 43v3M35 43v3" stroke={CLARO} strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="54" cy="28" r="2" fill={VERMELHO} />
      </>
    ),
  },
  bandeira: {
    fundo: '#f6d77d',
    desenho: (
      <>
        {[0, 1, 2, 3].flatMap((i) => [0, 1, 2, 3].map((j) => ((i + j) % 2 ? <rect key={`${i}${j}`} x={i * 16} y={j * 16} width="16" height="16" fill="#efc95a" /> : null)))}
        <ellipse cx="31" cy="50" rx="11" ry="2.6" fill="#c9a23c" />
        <rect x="22" y="45" width="16" height="5" rx="2.5" fill={TINTA} />
        <path d="M29 47V15" stroke={TINTA} strokeWidth="3" strokeLinecap="round" />
        <path d="M30.5 15l16 7.5-16 7.5z" fill={VERMELHO} />
        <path d="M30.5 22.5l16 0-16 7.5z" fill="#b0040e" />
      </>
    ),
  },
  casa: {
    fundo: '#cfe0f7',
    desenho: (
      <>
        <ellipse cx="32" cy="52" rx="19" ry="3" fill="#a9c2e6" />
        <rect x="18" y="30" width="28" height="21" fill="#fff" />
        <rect x="32" y="30" width="14" height="21" fill="#e8e6f5" />
        <rect x="40" y="16" width="5" height="10" fill="#b0040e" />
        <path d="M12 32L32 15l20 17z" fill={VERMELHO} />
        <path d="M32 15l20 17H32z" fill="#b0040e" />
        <rect x="28.5" y="39" width="7" height="12" rx="1" fill={AZUL} />
        <rect x="20.5" y="35" width="6" height="6" rx="1" fill="#7fc4f2" />
        <rect x="38" y="35" width="6" height="6" rx="1" fill="#7fc4f2" />
      </>
    ),
  },
  trofeu: {
    fundo: AZUL,
    desenho: (
      <>
        <ellipse cx="32" cy="52" rx="13" ry="2.6" fill="#211a63" />
        <path d="M22 21h-5c0 7 3.5 10.5 8 10.5M42 21h5c0 7-3.5 10.5-8 10.5" stroke={OURO} strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d="M21 15h22v8c0 9-4.5 14.5-11 14.5S21 32 21 23z" fill={OURO} />
        <path d="M32 15h11v8c0 9-4.5 14.5-11 14.5z" fill="#d49e00" />
        <rect x="29.5" y="37" width="5" height="7" fill="#d49e00" />
        <rect x="23" y="43" width="18" height="7" rx="2" fill={OURO} />
        <path d="M25 18v5c0 3 1 6 3 8" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" opacity=".75" />
      </>
    ),
  },
  estrela: {
    fundo: VERMELHO,
    desenho: (
      <>
        <polygon points={estrela(34.5, 35, 19, 8)} fill="#b0040e" />
        <polygon points={estrela(32, 32, 19, 8)} fill={OURO} />
        <polygon points={ESTRELA_LUZ} fill="#ffcf3a" />
      </>
    ),
  },
  controle: {
    fundo: OURO,
    desenho: (
      <>
        <ellipse cx="32" cy="50" rx="20" ry="3" fill="#c99400" />
        <path d="M19 22h26c6 0 9 4 10 10l1.5 8c.8 4.5-4 7-7 4l-5-5H19.5l-5 5c-3 3-7.8.5-7-4L9 32c1-6 4-10 10-10z" fill={TINTA} />
        <path d="M19 22h26c6 0 9 4 10 10l.6 3.4C52 30 46 28 32 28s-20 2-23.6 7.4L9 32c1-6 4-10 10-10z" fill="#2c2580" />
        <path d="M20 28v10M15 33h10" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" />
        <circle cx="43" cy="30.5" r="2.8" fill={VERMELHO} />
        <circle cx="49" cy="35.5" r="2.8" fill="#fff" />
        <circle cx="43" cy="40" r="2.8" fill="#fff" />
      </>
    ),
  },
  letra: {
    fundo: '#ffffff',
    desenho: (
      <>
        {[8, 16, 24, 32, 40, 48, 56].map((p) => (
          <path key={p} d={`M${p} 0v64M0 ${p}h64`} stroke="#dedcf0" strokeWidth="1" />
        ))}
        <text x="32" y="43" textAnchor="middle" fontSize="34" fontWeight="900" fill={VERMELHO} fontFamily="Arial Black, Arial, sans-serif">
          A
        </text>
        <path d="M19 50h26" stroke={TINTA} strokeWidth="3.4" strokeLinecap="round" />
      </>
    ),
  },
  mina: {
    fundo: CLARO,
    desenho: (
      <>
        <ellipse cx="32" cy="52" rx="13" ry="2.6" fill="#cbc7e6" />
        {Array.from({ length: 8 }, (_, i) => {
          const a = (i * Math.PI) / 4;
          return (
            <path
              key={i}
              d={`M${(32 + 9 * Math.cos(a)).toFixed(2)} ${(33 + 9 * Math.sin(a)).toFixed(2)}L${(32 + 17 * Math.cos(a)).toFixed(2)} ${(33 + 17 * Math.sin(a)).toFixed(2)}`}
              stroke={TINTA}
              strokeWidth="3.4"
              strokeLinecap="round"
            />
          );
        })}
        <circle cx="32" cy="33" r="11.5" fill={TINTA} />
        <path d="M40.1 24.9A11.5 11.5 0 0 1 23.9 41.1 11.5 11.5 0 0 0 40.1 24.9z" fill="#120e3d" />
        <circle cx="28" cy="29" r="3.2" fill="#fff" opacity=".85" />
      </>
    ),
  },
};

type Props = {
  avatar: ChaveAvatar | null;
  /** O nome de quem é: dá as iniciais de quem não escolheu, e o texto para o leitor de tela. */
  nome: string;
  /** Em pixels. */
  tamanho?: number;
  className?: string;
  /** Diz o que é para o leitor de tela. Sem isso, fica escondido: em geral o nome já está escrito ao lado. */
  rotulo?: boolean;
};

/** O avatar de alguém, redondo: o desenho que escolheu no perfil ou, sem isso, as iniciais numa cor tirada do nome. */
export function Avatar({ avatar, nome, tamanho = 40, className = '', rotulo = false }: Props) {
  const a11y = rotulo ? { role: 'img', 'aria-label': avatar ? `${nome}: ${NOME_AVATAR[avatar]}` : nome } : { 'aria-hidden': true };
  if (!avatar) {
    const cor = corDasIniciais(nome);
    const letras = iniciais(nome);
    return (
      <svg viewBox="0 0 64 64" width={tamanho} height={tamanho} className={`flex-none rounded-full ${className}`} {...a11y}>
        <circle cx="32" cy="32" r="32" fill={cor.fundo} />
        <text
          x="32"
          y="32"
          dy=".36em"
          textAnchor="middle"
          fontSize={letras.length > 1 ? 24 : 28}
          fontWeight="800"
          fill={cor.letra}
          fontFamily="var(--font-montserrat), Arial, sans-serif"
        >
          {letras}
        </text>
      </svg>
    );
  }
  const { fundo, desenho } = DESENHOS[avatar];
  // O recorte redondo é do CSS: um <clipPath> precisaria de um id único por avatar na página.
  return (
    <svg viewBox="0 0 64 64" width={tamanho} height={tamanho} style={{ clipPath: 'circle(50%)' }} className={`flex-none rounded-full ${className}`} {...a11y}>
      <rect width="64" height="64" fill={fundo} />
      {desenho}
    </svg>
  );
}
