/**
 * Os desenhos dos jogos de passar o tempo: produtos da loja, minas e a bandeira. Todos com o mesmo contorno
 * cor de tinta e as mesmas cores, para parecerem da mesma coleção. São decorativos: o nome fica no texto ou no rótulo.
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
      <path key={g} d="M32 24c-6-5-6-14 0-15.5c6 1 8 8 0 15.5z" fill={VERMELHO} strokeWidth={2} transform={`rotate(${g} 32 24)`} />
    ))}
    <circle cx="32" cy="24" r="3.2" fill={OURO} />
  </>,
  // Liquidificador
  <>
    <path d="M44 18h5.5c2 0 3 1.2 2.7 3l-1.7 11c-.3 2-1.6 3-3.5 3h-4" />
    <path d="M18 13h28l-4 31H22z" fill={CLARO} />
    <path d="M19.7 26c4-2.5 8 2 12.3 0s8-1 12.3 0L42 44H22z" fill={OURO} />
    <rect x="17" y="6.5" width="30" height="6.5" rx="2" fill={AZUL} />
    <path d="M21 44h22l4.5 14h-31z" fill={VERMELHO} />
    <circle cx="32" cy="51" r="2.8" fill="#fff" />
  </>,
  // Micro-ondas
  <>
    <path d="M13 50v4M51 50v4" />
    <rect x="5" y="14" width="54" height="36" rx="4" fill="#fff" />
    <rect x="10.5" y="20" width="31" height="24" rx="2.5" fill={AZUL} />
    <path d="M16 37l9-11M23 38l6-7" stroke="#fff" strokeOpacity=".7" />
    <circle cx="50.5" cy="25" r="3.6" fill={VERMELHO} />
    <path d="M47.5 35h6M47.5 41h6" />
  </>,
  // TV
  <>
    <path d="M22 57l4-9M42 57l-4-9" />
    <rect x="3.5" y="11" width="57" height="37" rx="3.5" fill={TINTA} />
    <g stroke="none">
      <rect x="7.5" y="15" width="49" height="29" rx="1" fill="#4a3fb0" />
      <circle cx="45" cy="23" r="4" fill={OURO} />
      <path d="M7.5 37c8-8 15-6 22-1s15 3 27-4v12h-49z" fill="#fff" />
      <path d="M18 34l5-11 5 11z" fill={VERMELHO} />
    </g>
  </>,
  // Fogão
  <>
    <path d="M15 17v-3.5h13V17M36 17v-3.5h13V17" />
    <rect x="10" y="17" width="44" height="41" rx="3.5" fill="#fff" />
    <path d="M10 27v-6.5a3.5 3.5 0 0 1 3.5-3.5h37a3.5 3.5 0 0 1 3.5 3.5V27z" fill={VERMELHO} />
    <g fill="#fff" stroke="none">
      {[18, 27, 37, 46].map((x) => (
        <circle key={x} cx={x} cy="22" r="2.2" />
      ))}
    </g>
    <path d="M18 32.5h28" />
    <rect x="17" y="38" width="30" height="14" rx="2.5" fill={OURO} />
  </>,
  // Lavadora
  <>
    <rect x="10" y="6" width="44" height="52" rx="4.5" fill="#fff" />
    <path d="M10 18h44" />
    <rect x="16" y="10" width="14" height="4.5" rx="1" fill={LILAS} stroke="none" />
    <circle cx="46" cy="12.2" r="2.6" fill={VERMELHO} stroke="none" />
    <circle cx="32" cy="37.5" r="14.5" fill={CLARO} />
    <circle cx="32" cy="37.5" r="9.5" fill={AZUL} />
    <path d="M22.8 37c3-2.6 6 2.6 9.2 0s6.2 2.6 9.2 0a9.4 9.4 0 0 1-18.4 0z" fill="#fff" stroke="none" />
  </>,
  // Geladeira
  <>
    <path d="M20 57v3.5M44 57v3.5" />
    <rect x="14" y="3.5" width="36" height="54" rx="5" fill={VERMELHO} />
    <path d="M14 23h36" />
    <path d="M21 11v6M21 30v11" stroke="#fff" strokeWidth={3.4} />
    <rect x="35" y="30" width="8" height="9" rx="1" fill={OURO} strokeWidth={1.8} transform="rotate(6 39 34)" />
  </>,
  // Sofá
  <>
    <path d="M13 52v5M51 52v5" />
    <path d="M11 40V21c0-4.5 3-7.5 7.5-7.5h27c4.5 0 7.5 3 7.5 7.5v19z" fill={AZUL} />
    <path d="M32 13.5V37" />
    <rect x="36" y="23" width="11" height="11" rx="2" fill={VERMELHO} transform="rotate(14 41.5 28.5)" />
    <rect x="11" y="36" width="42" height="13" rx="3" fill="#5a50b5" />
    <path d="M32 36v13" />
    <rect x="3.5" y="27" width="11.5" height="25" rx="5.5" fill={AZUL} />
    <rect x="49" y="27" width="11.5" height="25" rx="5.5" fill={AZUL} />
  </>,
  // Cama
  <>
    <path d="M9 52v6M55 52v6" />
    <path d="M7 40V16c0-4 2.5-6.5 6.5-6.5h37c4 0 6.5 2.5 6.5 6.5v24z" fill={OURO} />
    <rect x="11.5" y="23" width="18.5" height="13" rx="4.5" fill="#fff" />
    <rect x="34" y="23" width="18.5" height="13" rx="4.5" fill="#fff" />
    <path d="M4.5 36.5c0-2 1-3 3-3h49c2 0 3 1 3 3V52h-55z" fill={VERMELHO} />
    <path d="M4.5 40v-3.5c0-2 1-3 3-3h49c2 0 3 1 3 3V40z" fill="#fff" />
  </>,
  // Casa cheia
  <>
    <path d="M43 18V7h8v18" fill={LILAS} />
    <path d="M11 28h42v30H11z" fill="#fff" />
    <path d="M3.5 32L32 7l28.5 25z" fill={VERMELHO} />
    <path d="M15 26.5h34M20.5 21h23M26.5 15.5h11" strokeWidth={1.6} strokeOpacity=".45" />
    <rect x="16.5" y="37" width="9.5" height="9.5" rx="1" fill={OURO} />
    <rect x="38" y="37" width="9.5" height="9.5" rx="1" fill={OURO} />
    <path d="M28 58V46a4 4 0 0 1 8 0v12z" fill={AZUL} />
  </>,
  // Loja
  <>
    <path d="M7 24h50v34H7z" fill="#fff" />
    <rect x="11" y="3.5" width="42" height="17" rx="3" fill="#fff" />
    <ellipse cx="32" cy="12" rx="13" ry="5.8" fill={VERMELHO} stroke="none" transform="rotate(-14 32 12)" />
    <path d="M28 7.8h8.5l-5.2 7h4.8v2H27l5.3-7H28z" fill="#fff" stroke="none" />
    <path d="M4.5 31l3-10.5h49l3 10.5c0 2.8-2.5 4.5-5.5 4.5S48.5 34 48.5 31c0 3-2.5 4.5-5.5 4.5S37.5 34 37.5 31c0 3-2.5 4.5-5.5 4.5S26.5 34 26.5 31c0 3-2.5 4.5-5.5 4.5S15.5 34 15.5 31c0 3-2.5 4.5-5.5 4.5S4.5 33.8 4.5 31z" fill={VERMELHO} />
    <path d="M15.5 31l2-10.5h9.3l-.3 10.5c0 3-2.5 4.5-5.5 4.5S15.5 34 15.5 31zM37.5 31l-.3-10.5h9.3l2 10.5c0 3-2.5 4.5-5.5 4.5S37.5 34 37.5 31z" fill="#fff" strokeWidth={1.8} />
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

/** Uma mina: bola de ferro com os pinos em volta. `apagada` tira o brilho vermelho, para quando ela foi desarmada. */
export function Mina({ apagada = false, className = 'size-full' }: Props & { apagada?: boolean }) {
  return (
    <svg viewBox="0 0 32 32" className={className} strokeLinecap="round" aria-hidden>
      <g stroke={LILAS} strokeWidth={3.2}>
        <path d="M16 3v26M3 16h26M6.8 6.8l18.4 18.4M25.2 6.8 6.8 25.2" />
      </g>
      <circle cx="16" cy="16" r="9.4" fill={TINTA} stroke={LILAS} strokeWidth={1.8} />
      <circle cx="16" cy="16" r="3.4" fill={apagada ? LILAS : VERMELHO} />
      <path d="M10.6 13.7a6.2 6.2 0 0 1 3-3" fill="none" stroke="#fff" strokeWidth={2} />
    </svg>
  );
}

/** A mina que explodiu: o clarão e os pedaços. */
export function MinaExplodida({ className = 'size-full' }: Props) {
  return (
    <svg viewBox="0 0 32 32" className={className} stroke={TINTA} strokeWidth={1.4} strokeLinejoin="round" aria-hidden>
      <path d="M16 .8l3.4 7.3 7-3.8-2.2 7.6 7 3.3-6.9 3.6 3 7.3-7.5-2.4L16 31.2l-3.8-7.5-7.5 2.4 3-7.3L.8 15.2l7-3.3-2.2-7.6 7 3.8z" fill={VERMELHO} />
      <path d="M16 8l2 4.2 4.4-1.5-1.7 4.3 3.5 2.3-4.2 1.3.4 4.4L16 20l-4.4 3 .4-4.4-4.2-1.3 3.5-2.3-1.7-4.3 4.4 1.5z" fill={OURO} />
      <circle cx="16" cy="16" r="2.6" fill="#fff" stroke="none" />
    </svg>
  );
}

/** A bandeira de marcar uma casa. */
export function Bandeira({ className = 'size-full' }: Props) {
  return (
    <svg viewBox="0 0 32 32" className={className} stroke={TINTA} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M11 5l15.5 6L11 17z" fill={VERMELHO} />
      <path d="M11 4v24M7 28h8" fill="none" strokeWidth={2.6} />
    </svg>
  );
}
