/**
 * Os desenhos dos jogos de passar o tempo: produtos da loja, enfeites de vidro e a bandeira. Todos com o mesmo contorno
 * cor de tinta e as cores da Zenir, para parecerem da mesma coleção. São decorativos: o nome fica no texto ou no rótulo.
 */

const TINTA = '#1f1960';
const AZUL = '#312783';
const LILAS = '#8a84c0';
const VERMELHO = '#e30613';
const OURO = '#f2b705';
const CLARO = '#ecebf6';

type Props = { className?: string };

/** Na mesma ordem de PRODUTOS (src/domain/jogos/casa-cheia.ts). */
const DESENHOS = [
  // Ventilador
  <>
    <path d="M32 42v13" />
    <rect x="19" y="54" width="26" height="5" rx="2.5" fill={AZUL} />
    <circle cx="32" cy="24" r="19" fill="#fff" />
    {[0, 120, 240].map((g) => (
      <path key={g} d="M32 24c-6-5-6-14 0-15.500c6 1 8 8 0 15.500z" fill={VERMELHO} strokeWidth={2} transform={`rotate(${g} 32 24)`} />
    ))}
    <circle cx="32" cy="24" r="3.200" fill={OURO} />
  </>,
  // Liquidificador
  <>
    <path d="M44 18h5.500c2 0 3 1.200 2.700 3l-1.700 11c-.3 2-1.600 3-3.500 3h-4" />
    <path d="M18 13h28l-4 31H22z" fill={CLARO} />
    <path d="M19.700 26c4-2.500 8 2 12.300 0s8-1 12.300 0L42 44H22z" fill={OURO} />
    <rect x="17" y="6.500" width="30" height="6.500" rx="2" fill={AZUL} />
    <path d="M21 44h22l4.500 14h-31z" fill={VERMELHO} />
    <circle cx="32" cy="51" r="2.800" fill="#fff" />
  </>,
  // Micro-ondas
  <>
    <path d="M13 50v4M51 50v4" />
    <rect x="5" y="14" width="54" height="36" rx="4" fill="#fff" />
    <rect x="10.500" y="20" width="31" height="24" rx="2.500" fill={AZUL} />
    <path d="M16 37l9-11M23 38l6-7" stroke="#fff" strokeOpacity=".7" />
    <circle cx="50.500" cy="25" r="3.600" fill={VERMELHO} />
    <path d="M47.500 35h6M47.500 41h6" />
  </>,
  // TV
  <>
    <path d="M22 57l4-9M42 57l-4-9" />
    <rect x="3.500" y="11" width="57" height="37" rx="3.500" fill={TINTA} />
    <g stroke="none">
      <rect x="7.500" y="15" width="49" height="29" rx="1" fill="#4a3fb0" />
      <circle cx="45" cy="23" r="4" fill={OURO} />
      <path d="M7.500 37c8-8 15-6 22-1s15 3 27-4v12h-49z" fill="#fff" />
      <path d="M18 34l5-11 5 11z" fill={VERMELHO} />
    </g>
  </>,
  // Fogão
  <>
    <path d="M15 17v-3.500h13V17M36 17v-3.500h13V17" />
    <rect x="10" y="17" width="44" height="41" rx="3.500" fill="#fff" />
    <path d="M10 27v-6.500a3.500 3.500 0 0 1 3.500-3.500h37a3.500 3.500 0 0 1 3.500 3.500V27z" fill={VERMELHO} />
    <g fill="#fff" stroke="none">
      {[18, 27, 37, 46].map((x) => (
        <circle key={x} cx={x} cy="22" r="2.200" />
      ))}
    </g>
    <path d="M18 32.500h28" />
    <rect x="17" y="38" width="30" height="14" rx="2.500" fill={OURO} />
  </>,
  // Lavadora
  <>
    <rect x="10" y="6" width="44" height="52" rx="4.500" fill="#fff" />
    <path d="M10 18h44" />
    <rect x="16" y="10" width="14" height="4.500" rx="1" fill={LILAS} stroke="none" />
    <circle cx="46" cy="12.200" r="2.600" fill={VERMELHO} stroke="none" />
    <circle cx="32" cy="37.500" r="14.500" fill={CLARO} />
    <circle cx="32" cy="37.500" r="9.500" fill={AZUL} />
    <path d="M22.800 37c3-2.600 6 2.600 9.200 0s6.200 2.600 9.200 0a9.400 9.400 0 0 1-18.400 0z" fill="#fff" stroke="none" />
  </>,
  // Geladeira
  <>
    <path d="M20 57v3.500M44 57v3.500" />
    <rect x="14" y="3.500" width="36" height="54" rx="5" fill={VERMELHO} />
    <path d="M14 23h36" />
    <path d="M21 11v6M21 30v11" stroke="#fff" strokeWidth={3.4} />
    <rect x="35" y="30" width="8" height="9" rx="1" fill={OURO} strokeWidth={1.800} transform="rotate(6 39 34)" />
  </>,
  // Sofá
  <>
    <path d="M13 52v5M51 52v5" />
    <path d="M11 40V21c0-4.500 3-7.500 7.500-7.500h27c4.500 0 7.500 3 7.500 7.500v19z" fill={AZUL} />
    <path d="M32 13.500V37" />
    <rect x="36" y="23" width="11" height="11" rx="2" fill={VERMELHO} transform="rotate(14 41.500 28.500)" />
    <rect x="11" y="36" width="42" height="13" rx="3" fill="#5a50b5" />
    <path d="M32 36v13" />
    <rect x="3.500" y="27" width="11.500" height="25" rx="5.500" fill={AZUL} />
    <rect x="49" y="27" width="11.500" height="25" rx="5.500" fill={AZUL} />
  </>,
  // Cama
  <>
    <path d="M9 52v6M55 52v6" />
    <path d="M7 40V16c0-4 2.500-6.500 6.500-6.500h37c4 0 6.500 2.500 6.500 6.500v24z" fill={OURO} />
    <rect x="11.500" y="23" width="18.500" height="13" rx="4.500" fill="#fff" />
    <rect x="34" y="23" width="18.500" height="13" rx="4.500" fill="#fff" />
    <path d="M4.500 36.500c0-2 1-3 3-3h49c2 0 3 1 3 3V52h-55z" fill={VERMELHO} />
    <path d="M4.500 40v-3.500c0-2 1-3 3-3h49c2 0 3 1 3 3V40z" fill="#fff" />
  </>,
  // Casa cheia
  <>
    <path d="M43 18V7h8v18" fill={LILAS} />
    <path d="M11 28h42v30H11z" fill="#fff" />
    <path d="M3.500 32L32 7l28.500 25z" fill={VERMELHO} />
    <path d="M8.500 27.700L32 7l23.500 20.700c-3.500 2-5-2.200-8.500-.2s-5-3-7.500-1-5 1-7.500-.8-5 2.800-7.500.8-5 3-7.500 1-5 2.200-8.500.5z" fill="#fff" />
    <rect x="16.500" y="37" width="9.500" height="9.500" rx="1" fill={OURO} />
    <rect x="38" y="37" width="9.500" height="9.500" rx="1" fill={OURO} />
    <path d="M28 58V46a4 4 0 0 1 8 0v12z" fill={AZUL} />
  </>,
  // Loja
  <>
    <path d="M7 24h50v34H7z" fill="#fff" />
    <rect x="11" y="3.500" width="42" height="17" rx="3" fill="#fff" />
    <ellipse cx="32" cy="12" rx="13" ry="5.800" fill={VERMELHO} stroke="none" transform="rotate(-14 32 12)" />
    <path d="M28 7.800h8.500l-5.200 7h4.800v2H27l5.300-7H28z" fill="#fff" stroke="none" />
    <path d="M4.500 31l3-10.500h49l3 10.500c0 2.800-2.500 4.500-5.500 4.500S48.500 34 48.500 31c0 3-2.500 4.500-5.500 4.500S37.500 34 37.500 31c0 3-2.500 4.500-5.500 4.500S26.500 34 26.500 31c0 3-2.500 4.500-5.500 4.500S15.500 34 15.500 31c0 3-2.500 4.500-5.500 4.500S4.500 33.800 4.500 31z" fill={VERMELHO} />
    <path d="M15.500 31l2-10.500h9.300l-.3 10.500c0 3-2.500 4.500-5.500 4.500S15.500 34 15.500 31zM37.500 31l-.3-10.500h9.300l2 10.500c0 3-2.500 4.500-5.500 4.500S37.500 34 37.500 31z" fill="#fff" strokeWidth={1.800} />
    <rect x="13" y="41" width="20" height="11" rx="1" fill={OURO} />
    <path d="M40 58V41h11v17z" fill={AZUL} />
  </>,
];

/** Um produto da loja. `nivel` conta de 1, como no jogo. */
export function Produto({ nivel, className = 'size-full' }: Props & { nivel: number }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" stroke={TINTA} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {DESENHOS[nivel - 1]}
    </svg>
  );
}

const VIDROS = [
  { cor: VERMELHO, faixa: '#fff' },
  { cor: OURO, faixa: VERMELHO },
  { cor: AZUL, faixa: OURO },
  { cor: '#fff', faixa: VERMELHO },
];

/** Enfeite de árvore: a bola de vidro com a tampinha dourada. `cor` escolhe entre quatro. */
export function Enfeite({ cor = 0, className = 'size-full' }: Props & { cor?: number }) {
  const v = VIDROS[cor % VIDROS.length];
  return (
    <svg viewBox="0 0 32 32" className={className} stroke={TINTA} strokeWidth={1.600} strokeLinejoin="round" aria-hidden>
      <circle cx="16" cy="4" r="2.200" fill="none" />
      <circle cx="16" cy="19" r="10.800" fill={v.cor} />
      <path d="M5.600 16.200l3.500 3.400 3.450-3.400 3.450 3.400 3.450-3.400 3.450 3.400 3.500-3.400a10.800 10.800 0 0 1 0 5.800l-3.500 3.200-3.450-3.200-3.450 3.200-3.450-3.200-3.450 3.200-3.500-3.200a10.800 10.800 0 0 1 0-5.800z" fill={v.faixa} stroke="none" />
      <circle cx="16" cy="19" r="10.800" fill="none" />
      <path d="M9.500 14.500a8 8 0 0 1 3.500-3.300" fill="none" stroke="#fff" strokeWidth={2} strokeLinecap="round" />
      <rect x="12.700" y="5.700" width="6.600" height="3.900" rx="1" fill={OURO} />
    </svg>
  );
}

/** O mesmo enfeite, em cacos. */
export function EnfeiteQuebrado({ className = 'size-full' }: Props) {
  return (
    <svg viewBox="0 0 32 32" className={className} stroke={TINTA} strokeWidth={1.600} strokeLinejoin="round" aria-hidden>
      <g fill={VERMELHO}>
        <path d="M5.500 18l4.200 2.300 2.500-3.800 3.600 4 3.300-4.300 2.300 4 4.700-2.700A10.800 10.800 0 0 1 5.500 18z" />
        <path d="M6 11.500l5-3-.8 5.300z" />
        <path d="M22.500 6.500l5 2.500-4.500 3.500z" />
        <path d="M14 12l3.500-3 1.500 4z" fill="#fff" />
      </g>
      <rect x="1.500" y="3.500" width="6.600" height="3.900" rx="1" fill={OURO} transform="rotate(-28 5 5)" />
      <path d="M27 15l3.500 1M26 4.500l2-2.500M15 5.500V2.500" strokeLinecap="round" />
    </svg>
  );
}

/** A bandeira fincada na neve. */
export function Bandeira({ className = 'size-full' }: Props) {
  return (
    <svg viewBox="0 0 32 32" className={className} stroke={TINTA} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M11 5l15.500 6L11 17z" fill={VERMELHO} />
      <path d="M11 4v24M7 28h8" fill="none" strokeWidth={2.600} />
    </svg>
  );
}
