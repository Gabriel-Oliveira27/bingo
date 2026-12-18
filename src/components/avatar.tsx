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

/*
 * Os tons tirados das cores da marca que os desenhos novos usam (sombras, luzes, fundos). Ficam com nome para que, na
 * versão de outra marca, a troca seja só aqui.
 */
const AZUL_FUNDO = '#211a63';
const AZUL_NOITE = '#2b2470';
const AZUL_LILAS = '#6f67b8';
const AZUL_BORDA = '#8a84c0';
const AZUL_APAGADO = '#cbc7e6';
const AZUL_SUAVE = '#d9d6ee';
const TINTA_FUNDO = '#120e3d';
const VERMELHO_ESCURO = '#b0040e';
const ROSA = '#fdecec';
const ROSA_SOMBRA = '#f3c4c8';
const OURO_ESCURO = '#d49e00';
const OURO_SOMBRA = '#c99400';
const OURO_LUZ = '#ffcf3a';
const OURO_CLARO = '#f6d77d';
const CEU = '#cfe0f7';
const CEU_SOMBRA = '#a9c2e6';
const VIDRO = '#7fc4f2';

/** Arredonda para duas casas, para o SVG não levar números com quinze. */
const n = (v: number) => +v.toFixed(2);

/**
 * A sombra de um círculo ou de uma elipse: a lua do lado de baixo, à direita, que sobra quando a mesma forma anda `s` para
 * o alto à esquerda (de onde vem a luz).
 */
function sombra(cx: number, cy: number, rx: number, ry: number, s: number) {
  const a = s / rx;
  const b = s / ry;
  const d = Math.hypot(a, b);
  const h = Math.sqrt(1 - (d * d) / 4);
  const ponto = (lado: number) => `${n(cx + (-a / 2 + (lado * h * b) / d) * rx)} ${n(cy + (-b / 2 - (lado * h * a) / d) * ry)}`;
  return `M${ponto(1)}A${rx} ${ry} 0 1 1 ${ponto(-1)}A${rx} ${ry} 0 0 0 ${ponto(1)}z`;
}

/** Um brilho de quatro pontas. */
const brilho = (x: number, y: number, r: number) =>
  `M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}z`;

/** Um ponto do círculo, no ângulo em graus (no sentido do relógio, a partir da direita). */
const noCirculo = (cx: number, cy: number, r: number, g: number) =>
  `${n(cx + r * Math.cos((g * Math.PI) / 180))} ${n(cy + r * Math.sin((g * Math.PI) / 180))}`;

/** Um pedaço de anel, de um ângulo a outro (até meia volta). */
const setor = (cx: number, cy: number, fora: number, dentro: number, de: number, ate: number) =>
  `M${noCirculo(cx, cy, fora, de)}A${fora} ${fora} 0 0 1 ${noCirculo(cx, cy, fora, ate)}L${noCirculo(cx, cy, dentro, ate)}A${dentro} ${dentro} 0 0 0 ${noCirculo(cx, cy, dentro, de)}z`;

/** Um anel inteiro (pintar com fillRule="evenodd"). */
const anel = (cx: number, cy: number, fora: number, dentro: number) =>
  [fora, dentro].map((r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`).join('');

/**
 * Arte de pixel: cada camada pinta, numa cor, as casas do mapa marcadas com uma das letras dela. Uma camada é um caminho
 * só, para não abrir fresta entre as casas quando o desenho fica pequeno.
 */
function pixels(mapa: string[], x: number, y: number, lado: number, camadas: [string, string][]) {
  return camadas.map(([letras, cor]) => {
    let d = '';
    mapa.forEach((linha, j) =>
      [...linha].forEach((c, i) => {
        if (letras.includes(c)) d += `M${n(x + i * lado)} ${n(y + j * lado)}h${lado}v${lado}h${-lado}z`;
      }),
    );
    return <path key={letras} d={d} fill={cor} />;
  });
}

/** O Z da marca, centrado no quadro. */
const Z = 'M25.5 24.5h13v3.6l-7.9 7.8h7.9v3.6h-13v-3.6l7.9-7.8h-7.9z';

const CORACAO = ['..oo.oo..', '.oxxoxxo.', 'oxbxxxxso', 'oxxxxxxso', '.oxxxxso.', '..oxxso..', '...oso...', '....o....'];
const Z_PIXEL = ['#####', '...#.', '..#..', '.#...', '#####'];

const CARTUCHO = 'M21 13h22a3 3 0 0 1 3 3v29h-3v5H21v-5h-3V16a3 3 0 0 1 3-3z';
const FOGUETE = 'M32 9C38 13 40 20 40 27V42H24V27C24 20 26 13 32 9z';
const TRAJE = 'M17 52v-3a9 9 0 0 1 9-9h12a9 9 0 0 1 9 9v3z';
const BICO = 'M33 15.5C42 13.5 51 16 55 24.5C49 23 41 24.5 33.5 26.5z';
const CASCO = 'M15 37C15 20 22 12 32 12S49 20 49 37v4.5a4 4 0 0 1-4 4H19a4 4 0 0 1-4-4z';
const ONDA = 'M0 45Q4 42.5 8 45T16 45T24 45T32 45T40 45T48 45T56 45T64 45';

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

  /* Mascotes */
  robo: {
    fundo: OURO,
    desenho: (
      <>
        <ellipse cx="32" cy="53.5" rx="14" ry="2.6" fill={OURO_SOMBRA} />
        <path d="M32 15v-4.5" stroke={TINTA} strokeWidth="2" strokeLinecap="round" />
        <circle cx="32" cy="8.8" r="2.8" fill={VERMELHO} />
        <circle cx="31.1" cy="7.9" r=".9" fill="#fff" opacity=".8" />
        <rect x="11.5" y="22" width="5" height="10" rx="2" fill={VERMELHO} />
        <rect x="47.5" y="22" width="5" height="10" rx="2" fill={VERMELHO_ESCURO} />
        <rect x="16" y="42.5" width="5" height="8" rx="2.5" fill={TINTA} />
        <rect x="43" y="42.5" width="5" height="8" rx="2.5" fill={TINTA} />
        <rect x="27.5" y="37" width="9" height="5" fill={TINTA} />
        <rect x="20" y="41" width="24" height="11.5" rx="4" fill={AZUL} />
        <path d="M37 41h3a4 4 0 0 1 4 4v3.5a4 4 0 0 1-4 4h-3z" fill={TINTA} />
        <circle cx="26" cy="46.8" r="1.7" fill={VERMELHO} />
        <circle cx="31.5" cy="46.8" r="1.7" fill={OURO} />
        <rect x="15" y="14" width="34" height="25" rx="7" fill="#fff" />
        <path d="M44 14.3A7 7 0 0 1 49 21v11a7 7 0 0 1-5 6.7z" fill={AZUL_SUAVE} />
        <rect x="19.5" y="18.5" width="25" height="16" rx="4" fill={TINTA} />
        <rect x="24" y="22.5" width="4.5" height="5.5" rx="1.2" fill={OURO} />
        <rect x="35.5" y="22.5" width="4.5" height="5.5" rx="1.2" fill={OURO} />
        <path d="M27.5 30.5q4.5 3 9 0" stroke={OURO} strokeWidth="2" fill="none" strokeLinecap="round" />
        <path d="M21.8 25v-2.3a2 2 0 0 1 2-2h2.8" stroke="#fff" strokeWidth="1.3" fill="none" strokeLinecap="round" opacity=".4" />
      </>
    ),
  },
  astronauta: {
    fundo: TINTA,
    desenho: (
      <>
        <path d={brilho(13, 19, 2.6)} fill="#fff" />
        <circle cx="51" cy="14" r="1.1" fill="#fff" />
        <path d={brilho(52, 42, 2.4)} fill={OURO} />
        <circle cx="12" cy="40" r=".9" fill="#fff" />
        <g fill={TINTA_FUNDO} transform="translate(2.5 2.5)">
          <circle cx="32" cy="27" r="15" />
          <path d={TRAJE} />
        </g>
        <path d={TRAJE} fill="#fff" />
        <path d="M38 40a9 9 0 0 1 9 9v3h-5v-3c0-4-1.4-7-4-9z" fill={AZUL_APAGADO} />
        <rect x="34" y="45.5" width="6" height="3.6" rx=".8" fill={VERMELHO} />
        <circle cx="28" cy="47.3" r="1.3" fill={OURO} />
        <rect x="22.5" y="39.5" width="19" height="4" rx="2" fill={AZUL} />
        <rect x="14" y="22.5" width="4.5" height="9" rx="2" fill={VERMELHO} />
        <rect x="45.5" y="22.5" width="4.5" height="9" rx="2" fill={VERMELHO_ESCURO} />
        <circle cx="32" cy="27" r="15" fill="#fff" />
        <path d={sombra(32, 27, 15, 15, 2.5)} fill={AZUL_APAGADO} />
        <rect x="20" y="19" width="24" height="15" rx="7.5" fill={OURO_ESCURO} />
        <rect x="20" y="19" width="22.3" height="13.3" rx="6.65" fill={OURO} />
        <path d="M24 25.5a5.5 5.5 0 0 1 4.6-4" stroke="#fff" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        <circle cx="38.5" cy="29" r=".9" fill="#fff" />
      </>
    ),
  },
  gato: {
    fundo: VERMELHO,
    desenho: (
      <>
        <ellipse cx="33" cy="53" rx="15" ry="3" fill={VERMELHO_ESCURO} />
        <path d="M17 31l1.5-17.5L30 23z" fill={TINTA} />
        <path d="M47 31l-1.5-17.5L34 23z" fill={TINTA} />
        <path d="M20 26.5l.8-9 5.7 5z" fill={AZUL} />
        <path d="M44 26.5l-.8-9-5.7 5z" fill={AZUL} />
        <ellipse cx="32" cy="36" rx="16" ry="13.5" fill={TINTA} />
        <path d={sombra(32, 36, 16, 13.5, 2.5)} fill={TINTA_FUNDO} />
        <path d="M14.2 32C14.2 15 49.8 15 49.8 32" stroke="#fff" strokeWidth="3" fill="none" />
        <rect x="10.5" y="26.5" width="7.5" height="12" rx="3.5" fill={OURO} />
        <rect x="46" y="26.5" width="7.5" height="12" rx="3.5" fill={OURO_ESCURO} />
        <ellipse cx="25.5" cy="35" rx="3.8" ry="4.2" fill={OURO} />
        <ellipse cx="38.5" cy="35" rx="3.8" ry="4.2" fill={OURO} />
        <ellipse cx="25.5" cy="35.3" rx="1.3" ry="3.3" fill={TINTA} />
        <ellipse cx="38.5" cy="35.3" rx="1.3" ry="3.3" fill={TINTA} />
        <circle cx="24.3" cy="33.3" r=".9" fill="#fff" />
        <circle cx="37.3" cy="33.3" r=".9" fill="#fff" />
        <path d="M30.3 40.6h3.4L32 42.5z" fill={ROSA} stroke={ROSA} strokeWidth=".8" strokeLinejoin="round" />
        <path d="M32 42.5v1.2m0 0q-1.6 1.6-3.4.5m3.4-.5q1.6 1.6 3.4.5" stroke={AZUL_BORDA} strokeWidth="1" fill="none" strokeLinecap="round" />
        <path d="M22 41.5l-7.5-1.2M22 43.5l-7.2 1.6M42 41.5l7.5-1.2M42 43.5l7.2 1.6" stroke={AZUL_SUAVE} strokeWidth="1" strokeLinecap="round" />
      </>
    ),
  },
  coruja: {
    fundo: AZUL_NOITE,
    desenho: (
      <>
        <circle cx="48" cy="20" r="6.5" fill={OURO} />
        <circle cx="51" cy="17.5" r="5.6" fill={AZUL_NOITE} />
        <circle cx="12" cy="24" r="1" fill="#fff" />
        <circle cx="52" cy="37" r="1.1" fill="#fff" />
        <circle cx="19" cy="10" r=".9" fill="#fff" />
        <path d="M12 47.5Q30 44.5 48 47.5" stroke={OURO_SOMBRA} strokeWidth="3.4" strokeLinecap="round" fill="none" />
        <path d="M41 46.3l4.5-4" stroke={OURO_SOMBRA} strokeWidth="2" strokeLinecap="round" />
        <path d="M17.5 24l.5-11.5 7 6z" fill={AZUL_BORDA} />
        <path d="M40.5 24l-.5-11.5-7 6z" fill={AZUL_LILAS} />
        <ellipse cx="29" cy="31.5" rx="14" ry="15.5" fill={AZUL_BORDA} />
        <path d={sombra(29, 31.5, 14, 15.5, 2.5)} fill={AZUL_LILAS} />
        <path d="M15.5 31c-1 8 2 14 7.5 16-3-5.5-3.5-11-7.5-16z" fill={AZUL} />
        <path d="M42.5 31c1 8-2 14-7.5 16 3-5.5 3.5-11 7.5-16z" fill={TINTA} />
        <ellipse cx="29" cy="39" rx="7.5" ry="7" fill={CLARO} />
        <path
          d="M25 37.5l1.5 1.5 1.5-1.5M30 37.5l1.5 1.5 1.5-1.5M27.5 41.5l1.5 1.5 1.5-1.5"
          stroke={AZUL_BORDA}
          strokeWidth="1.1"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {[23.5, 34.5].map((x) => (
          <g key={x}>
            <circle cx={x} cy="27.5" r="5.6" fill="#fff" />
            <circle cx={x} cy="27.5" r="3.6" fill={OURO} />
            <circle cx={x} cy="27.5" r="2" fill={TINTA} />
            <circle cx={x - 1} cy="26.4" r=".8" fill="#fff" />
          </g>
        ))}
        <path d="M27.3 31.5h3.4L29 35z" fill={OURO} />
        <ellipse cx="25" cy="46.5" rx="2.3" ry="1.3" fill={OURO} />
        <ellipse cx="33" cy="46.5" rx="2.3" ry="1.3" fill={OURO} />
      </>
    ),
  },
  tucano: {
    fundo: CLARO,
    desenho: (
      <>
        <path d="M20.5 44l-3 10.5H23l2.5-9.5z" fill={TINTA} />
        <ellipse cx="25" cy="35" rx="10" ry="13" fill={TINTA} transform="rotate(12 25 35)" />
        <circle cx="27" cy="21" r="9" fill={TINTA} />
        <ellipse cx="31" cy="27.5" rx="4.5" ry="6" fill="#fff" transform="rotate(-20 31 27.5)" />
        <path d="M17 30c-1.5 8 1 14.5 7 17 2.5-6 1.5-13-7-17z" fill={AZUL} />
        <ellipse cx="28.5" cy="45.5" rx="3.2" ry="2" fill={VERMELHO} />
        <path d={BICO} fill={OURO} />
        <path d="M33.3 22.8C41 21.6 49.5 21.8 55 24.5C49 23 41 24.5 33.5 26.5z" fill={OURO_ESCURO} />
        <path d="M51.14 19.23C52.69 20.63 54 22.38 55 24.5C53.8 24.2 52.52 24.02 51.18 23.94z" fill={VERMELHO} />
        <path d="M36 16.6c3-.9 6-1.1 9-.6" stroke="#fff" strokeWidth="1.3" fill="none" strokeLinecap="round" opacity=".6" />
        <circle cx="29.5" cy="19" r="3" fill={VIDRO} />
        <circle cx="29.7" cy="19" r="1.6" fill={TINTA} />
        <circle cx="29.1" cy="18.4" r=".6" fill="#fff" />
        <path d="M12 48Q32 45.5 52 48.5" stroke={OURO_SOMBRA} strokeWidth="3.4" strokeLinecap="round" fill="none" />
        <path d="M24.5 45.6v2.8M27.5 45.8v2.8" stroke={TINTA} strokeWidth="1.8" strokeLinecap="round" />
      </>
    ),
  },
  onca: {
    fundo: AZUL,
    desenho: (
      <>
        <ellipse cx="33" cy="53" rx="15" ry="3" fill={AZUL_FUNDO} />
        <circle cx="19.5" cy="20" r="6" fill={OURO} />
        <circle cx="44.5" cy="20" r="6" fill={OURO_ESCURO} />
        <circle cx="20" cy="20.5" r="3.3" fill={TINTA} />
        <circle cx="44" cy="20.5" r="3.3" fill={TINTA} />
        <ellipse cx="32" cy="34" rx="17" ry="15" fill={OURO} />
        <path d={sombra(32, 34, 17, 15, 2.8)} fill={OURO_ESCURO} />
        <ellipse cx="24" cy="24.5" rx="4.5" ry="2.2" fill={OURO_LUZ} transform="rotate(-30 24 24.5)" />
        {[
          [32, 22.8, 10],
          [26, 25.6, 70],
          [38.2, 25.2, 40],
        ].flatMap(([x, y, g]) =>
          [0, 120, 240].map((v) => {
            const a = ((g + v) * Math.PI) / 180;
            return <circle key={`${x}-${v}`} cx={n(x + 1.6 * Math.cos(a))} cy={n(y + 1.6 * Math.sin(a))} r=".85" fill={TINTA} />;
          }),
        )}
        {[
          [18.5, 34, 1.3],
          [19.5, 39.5, 1.1],
          [45.5, 34, 1.3],
          [44.5, 39.5, 1.1],
        ].map(([x, y, r]) => (
          <circle key={x} cx={x} cy={y} r={r} fill={TINTA} />
        ))}
        <ellipse cx="28" cy="41" rx="5" ry="4" fill="#fff" />
        <ellipse cx="36" cy="41" rx="5" ry="4" fill="#fff" />
        <path d="M28.6 36.5h6.8c.6 0 .9.6.5 1.1l-3.1 3a1.1 1.1 0 0 1-1.6 0l-3.1-3c-.4-.5-.1-1.1.5-1.1z" fill={VERMELHO_ESCURO} />
        <path d="M32 40.5v2m0 0q-2 2-4 .6m4-.6q2 2 4 .6" stroke={TINTA} strokeWidth="1.1" fill="none" strokeLinecap="round" />
        <ellipse cx="25" cy="31.5" rx="2.6" ry="3" fill={TINTA} />
        <ellipse cx="39" cy="31.5" rx="2.6" ry="3" fill={TINTA} />
        <circle cx="24.2" cy="30.4" r=".9" fill="#fff" />
        <circle cx="38.2" cy="30.4" r=".9" fill="#fff" />
      </>
    ),
  },
  pinguim: {
    fundo: CEU,
    desenho: (
      <>
        <ellipse cx="32" cy="53" rx="14" ry="2.8" fill={CEU_SOMBRA} />
        <ellipse cx="26.5" cy="51.5" rx="4.2" ry="2" fill={OURO} />
        <ellipse cx="37.5" cy="51.5" rx="4.2" ry="2" fill={OURO_ESCURO} />
        <path d="M19 32c-5.5 4-6.5 10-5.5 14 3.5-1.5 6-5.5 7-10z" fill={TINTA} />
        <path d="M45 32c5.5 4 6.5 10 5.5 14-3.5-1.5-6-5.5-7-10z" fill={TINTA_FUNDO} />
        <ellipse cx="32" cy="34" rx="14" ry="17" fill={TINTA} />
        <path d={sombra(32, 34, 14, 17, 2.5)} fill={TINTA_FUNDO} />
        <ellipse cx="24.5" cy="22.5" rx="3.2" ry="1.7" fill={AZUL} transform="rotate(-40 24.5 22.5)" />
        <ellipse cx="32" cy="40" rx="9.5" ry="10.5" fill="#fff" />
        <circle cx="27.8" cy="28.5" r="5.4" fill="#fff" />
        <circle cx="36.2" cy="28.5" r="5.4" fill="#fff" />
        <path d={sombra(32, 40, 9.5, 10.5, 2)} fill={AZUL_SUAVE} />
        <circle cx="28" cy="28.5" r="1.9" fill={TINTA} />
        <circle cx="36" cy="28.5" r="1.9" fill={TINTA} />
        <circle cx="27.4" cy="27.8" r=".7" fill="#fff" />
        <circle cx="35.4" cy="27.8" r=".7" fill="#fff" />
        <circle cx="24.8" cy="32.4" r="1.6" fill={VERMELHO} opacity=".25" />
        <circle cx="39.2" cy="32.4" r="1.6" fill={VERMELHO} opacity=".25" />
        <path d="M29.4 31.6l2.6-1.2 2.6 1.2-2.6 3z" fill={OURO} />
        <path d="M18.6 37c6.4 3.5 20.4 3.5 26.8 0v4.2c-6.4 3.5-20.4 3.5-26.8 0z" fill={VERMELHO} />
        <path d="M36.5 41.5l4.5-.2 1 8.2-4 .5z" fill={VERMELHO_ESCURO} />
        <path d="M37.4 46.5l4.2-.3M37.7 48.5l4.1-.4" stroke={OURO} strokeWidth="1.1" />
      </>
    ),
  },

  /* Arcade */
  ficha: {
    fundo: TINTA,
    desenho: (
      <>
        <circle cx="34.5" cy="34.5" r="19" fill={TINTA_FUNDO} />
        <circle cx="32" cy="32" r="19" fill={OURO} />
        <path d={sombra(32, 32, 19, 19, 2.6)} fill={OURO_ESCURO} />
        <circle cx="32" cy="32" r="14" fill="none" stroke={OURO_SOMBRA} strokeWidth="1.5" />
        <path d={Z} fill={OURO_SOMBRA} transform="translate(.9 .9)" />
        <path d={Z} fill={TINTA} />
        <path d="M16.5 26.4A16.5 16.5 0 0 1 26.4 16.5" stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round" opacity=".8" />
      </>
    ),
  },
  fliperama: {
    fundo: OURO_CLARO,
    desenho: (
      <>
        <ellipse cx="33" cy="53.5" rx="16" ry="2.6" fill={OURO_SOMBRA} />
        <path d="M42 12h2a2 2 0 0 1 2 2v39h-4z" fill={TINTA} />
        <rect x="19" y="12" width="25" height="41.5" rx="2" fill={AZUL} />
        <rect x="19" y="12" width="2.2" height="41.5" rx="1.1" fill="#fff" opacity=".18" />
        <rect x="17.5" y="8.5" width="29" height="8" rx="2" fill={VERMELHO} />
        <rect x="42" y="8.5" width="4.5" height="8" rx="2" fill={VERMELHO_ESCURO} />
        <path d="M20 11h10" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" opacity=".55" />
        <rect x="21" y="19" width="20" height="15" rx="2" fill={TINTA} />
        <rect x="22.5" y="20.5" width="17" height="12" rx="1" fill={TINTA_FUNDO} />
        {pixels(Z_PIXEL, 27, 22.5, 1.6, [['#', OURO]])}
        <rect x="23.8" y="21.8" width="1.2" height="1.2" fill="#fff" />
        <rect x="37" y="30" width="1.2" height="1.2" fill={VERMELHO} />
        <path d="M16 36h31l3 5.5H13z" fill={AZUL_BORDA} />
        <rect x="13" y="41.5" width="37" height="3" rx="1" fill={TINTA} />
        <path d="M22 39.5v-4.5" stroke={TINTA} strokeWidth="1.4" strokeLinecap="round" />
        <circle cx="22" cy="34.2" r="2.3" fill={VERMELHO} />
        <circle cx="21.3" cy="33.5" r=".7" fill="#fff" opacity=".85" />
        <ellipse cx="31" cy="38.8" rx="1.9" ry="1.1" fill={OURO} />
        <ellipse cx="36" cy="38.8" rx="1.9" ry="1.1" fill={VERMELHO} />
        <ellipse cx="41" cy="38.8" rx="1.9" ry="1.1" fill="#fff" />
        <rect x="27.5" y="46.5" width="8" height="5.5" rx="1" fill={TINTA} />
        <rect x="29.6" y="47.8" width="1.2" height="2.8" rx=".5" fill={VERMELHO} />
        <rect x="32.2" y="47.8" width="1.2" height="2.8" rx=".5" fill={VERMELHO} />
      </>
    ),
  },
  joystick: {
    fundo: CLARO,
    desenho: (
      <>
        <ellipse cx="32.5" cy="51.5" rx="19" ry="2.8" fill={AZUL_APAGADO} />
        <path d="M13 40h38v6a3 3 0 0 1-3 3H16a3 3 0 0 1-3-3z" fill={TINTA} />
        <path d="M17 33h30l4 7H13z" fill={AZUL} />
        <ellipse cx="38.5" cy="37" rx="2.8" ry="1.5" fill={OURO_SOMBRA} />
        <ellipse cx="38.5" cy="36.2" rx="2.8" ry="1.5" fill={OURO} />
        <ellipse cx="45" cy="37" rx="2.8" ry="1.5" fill={VERMELHO_ESCURO} />
        <ellipse cx="45" cy="36.2" rx="2.8" ry="1.5" fill={VERMELHO} />
        <ellipse cx="25" cy="36.5" rx="5" ry="1.8" fill={TINTA} />
        <rect x="23.6" y="20" width="2.8" height="16.5" fill={AZUL_SUAVE} />
        <rect x="25" y="20" width="1.4" height="16.5" fill={AZUL_BORDA} />
        <circle cx="25" cy="17" r="8.5" fill={VERMELHO} />
        <path d={sombra(25, 17, 8.5, 8.5, 2)} fill={VERMELHO_ESCURO} />
        <ellipse cx="22" cy="13.8" rx="2.6" ry="1.7" fill="#fff" opacity=".9" transform="rotate(-35 22 13.8)" />
      </>
    ),
  },
  cartucho: {
    fundo: OURO,
    desenho: (
      <g transform="rotate(-12 32 32)">
        <path d={CARTUCHO} fill={OURO_SOMBRA} transform="translate(3 3)" />
        <path d={CARTUCHO} fill={AZUL} />
        <path d="M43 13a3 3 0 0 1 3 3v29h-3z" fill={TINTA} />
        <path d="M22 16.5h20M22 19.5h20" stroke={TINTA} strokeWidth="1.3" strokeLinecap="round" />
        <rect x="21" y="23" width="21" height="18" rx="1.6" fill="#fff" />
        <path d="M22.6 23h17.8a1.6 1.6 0 0 1 1.6 1.6v2.9H21v-2.9a1.6 1.6 0 0 1 1.6-1.6z" fill={VERMELHO} />
        <rect x="22.5" y="29" width="18" height="10.5" fill={VIDRO} />
        <circle cx="35.5" cy="32.5" r="2.6" fill={OURO} />
        <path d="M22.5 39.5l5.5-6.5 3.5 4 3-3.5 6 6z" fill={TINTA} />
        <rect x="24" y="44" width="15" height="1.8" rx=".9" fill={TINTA} />
        <path d="M19.6 43V16.5a2 2 0 0 1 1.6-2" stroke="#fff" strokeWidth="1.3" fill="none" strokeLinecap="round" opacity=".35" />
      </g>
    ),
  },
  fita: {
    fundo: VERMELHO,
    desenho: (
      <g transform="rotate(-10 32 32)">
        <rect x="15.5" y="22.5" width="38" height="25" rx="3" fill={VERMELHO_ESCURO} />
        <rect x="13" y="20" width="38" height="25" rx="3" fill={TINTA} />
        <rect x="16" y="23" width="32" height="13" rx="1.5" fill="#fff" />
        <path d="M17.5 23h29a1.5 1.5 0 0 1 1.5 1.5v2H16v-2a1.5 1.5 0 0 1 1.5-1.5z" fill={OURO} />
        <rect x="21" y="28" width="22" height="6.5" rx="3.25" fill={TINTA_FUNDO} />
        {[26, 38].map((x) => (
          <g key={x}>
            <circle cx={x} cy="31.25" r="2.4" fill="#fff" />
            <circle cx={x} cy="31.25" r="1" fill={TINTA} />
          </g>
        ))}
        <path d="M20 45l2.5-5h19l2.5 5z" fill={AZUL} />
        <circle cx="25.5" cy="42.6" r="1" fill={TINTA_FUNDO} />
        <circle cx="38.5" cy="42.6" r="1" fill={TINTA_FUNDO} />
        {[
          [15.2, 22.2],
          [48.8, 22.2],
          [15.2, 42.8],
          [48.8, 42.8],
        ].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r=".8" fill={AZUL_BORDA} />
        ))}
        <path d="M14.8 37V23a2 2 0 0 1 2-2h8" stroke="#fff" strokeWidth="1.2" fill="none" strokeLinecap="round" opacity=".3" />
      </g>
    ),
  },
  vida: {
    fundo: ROSA,
    desenho: (
      <>
        {pixels(CORACAO, 17, 17, 4, [['oxsb', ROSA_SOMBRA]])}
        {pixels(CORACAO, 14, 14, 4, [
          ['oxsb', TINTA],
          ['xsb', VERMELHO],
          ['s', VERMELHO_ESCURO],
          ['b', '#fff'],
        ])}
      </>
    ),
  },
  foguete: {
    fundo: AZUL_NOITE,
    desenho: (
      <>
        <path d={brilho(18, 19, 3.2)} fill="#fff" />
        <circle cx="27" cy="11" r="1.1" fill="#fff" />
        <path d={brilho(47, 44, 2.8)} fill={OURO} />
        <circle cx="53" cy="33" r="1" fill="#fff" />
        <circle cx="13" cy="48" r=".9" fill="#fff" />
        <g transform="rotate(40 32 32)">
          <path d="M27 44.5Q32 59 37 44.5z" fill={OURO} />
          <path d="M29.3 44.5Q32 53.5 34.7 44.5z" fill="#fff" />
          <path d="M24 33l-7.5 9.5V47l7.5-4.5z" fill={VERMELHO} />
          <path d="M40 33l7.5 9.5V47L40 42.5z" fill={VERMELHO_ESCURO} />
          <rect x="27" y="41.5" width="10" height="3.5" rx="1" fill={TINTA} />
          <path d={FOGUETE} fill="#fff" />
          <path d="M32 9c6 4 8 11 8 18v15h-4.5V27c0-7-1-13.5-3.5-18z" fill={AZUL_APAGADO} />
          <rect x="24" y="35.5" width="16" height="2.4" fill={VERMELHO} />
          <rect x="35.5" y="35.5" width="4.5" height="2.4" fill={VERMELHO_ESCURO} />
          <path d="M32 9C35.18 11.12 37.24 14.08 38.47 17.44H25.53C26.76 14.08 28.82 11.12 32 9z" fill={VERMELHO} />
          <path d="M32 9C35.18 11.12 37.24 14.08 38.47 17.44H35.2C34.7 14.4 33.6 11.6 32 9z" fill={VERMELHO_ESCURO} />
          <circle cx="32" cy="27" r="4.6" fill={TINTA} />
          <circle cx="32" cy="27" r="3.2" fill={VIDRO} />
          <circle cx="30.9" cy="25.9" r="1" fill="#fff" />
        </g>
      </>
    ),
  },

  /* Do Jogo Pixel */
  capacete: {
    fundo: OURO_CLARO,
    desenho: (
      <>
        <ellipse cx="32" cy="50.5" rx="17" ry="2.8" fill={OURO_SOMBRA} />
        <path d={CASCO} fill="#fff" />
        <path d="M41 13.9c5.2 3.4 8 11.4 8 23.1v4.5a4 4 0 0 1-4 4h-3c2-6 2.5-21-1-31.6z" fill={AZUL_SUAVE} />
        <path d="M29 12.4q3-.8 6 0V25h-6z" fill={VERMELHO} />
        <path d="M33 12.1q1 .1 2 .3V25h-2z" fill={VERMELHO_ESCURO} />
        <path d="M20 25h24a2 2 0 0 1 2 2v7c0 5-4 8-9 8H27c-5 0-9-3-9-8v-7a2 2 0 0 1 2-2z" fill={TINTA} />
        <path d="M21.5 29.5h9" stroke={AZUL} strokeWidth="3" strokeLinecap="round" />
        <path d="M22 29.5h3" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity=".85" />
        <path d="M48.5 37.5c0 5-3.5 7.5-9 7.5" stroke={TINTA} strokeWidth="1.8" fill="none" strokeLinecap="round" />
        <ellipse cx="38" cy="45" rx="2.6" ry="1.8" fill={TINTA} />
      </>
    ),
  },
  boia: {
    fundo: AZUL,
    desenho: (
      <>
        <path d={anel(34.5, 31.5, 17, 9.5)} fill={AZUL_FUNDO} fillRule="evenodd" />
        <path d={anel(32, 29, 17, 9.5)} fill="#fff" fillRule="evenodd" />
        {[45, 135, 225, 315].map((g) => (
          <path key={g} d={setor(32, 29, 17, 9.5, g - 21, g + 21)} fill={VERMELHO} />
        ))}
        <path d={sombra(32, 29, 17, 17, 2.6)} fill={TINTA} opacity=".22" />
        <path d="M18.4 22.2A15 15 0 0 1 25.2 15.6" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" opacity=".55" />
        <path d={`${ONDA}V64H0z`} fill={VIDRO} />
        <path d={ONDA} stroke="#fff" strokeWidth="1.5" fill="none" opacity=".8" />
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
