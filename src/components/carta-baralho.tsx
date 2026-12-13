import { letraDaCarta, naipeDe, valorDe, vermelha, type Carta, type Naipe } from '@/domain/jogos/paciencia';

/** Os naipes numa grade de 24. A tela desenha em SVG e a chuva de cartas da vitória usa os mesmos no canvas. */
export const DESENHO_NAIPE: Record<Naipe, string> = {
  copas: 'M12 21.500C5 16 1.500 12.300 1.500 8A5.300 5.300 0 0 1 12 6a5.300 5.300 0 0 1 10.500 2c0 4.300-3.500 8-10.500 13.500z',
  ouros: 'M12 1.200 20 12l-8 10.800L4 12z',
  paus: 'M12 1.800a4.900 4.900 0 0 0-4.300 7.300 4.900 4.900 0 1 0 2.900 7.800c-.2 2.200-.9 3.900-2.300 5.300h7.400c-1.400-1.400-2.100-3.100-2.300-5.300a4.900 4.900 0 1 0 2.900-7.800A4.900 4.900 0 0 0 12 1.800z',
  espadas: 'M12 1.500c6.200 5.300 10.300 8.700 10.300 12.700a4.900 4.900 0 0 1-8.900 2.800c.2 2.200.9 3.800 2.300 5.200H8.300c1.400-1.400 2.100-3 2.300-5.200a4.900 4.900 0 0 1-8.900-2.800c0-4 4.100-7.400 10.300-12.700z',
};

export function SimboloNaipe({ naipe, className = 'size-full' }: { naipe: Naipe; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d={DESENHO_NAIPE[naipe]} />
    </svg>
  );
}

/** As figuras são móveis: o rei tem a poltrona, a dama a penteadeira e o valete o abajur. Na cor do naipe. */
const FIGURAS: Record<number, React.ReactNode> = {
  11: (
    <>
      <path d="M11 30h42l5 13H6z" fill="#f2b705" fillOpacity=".55" stroke="none" />
      <path d="M32 30v25" />
      <path d="M21 7h22l10 23H11z" fill="currentColor" />
      <path d="M27 12l-4 13M37 12l4 13" stroke="#fff" strokeOpacity=".55" />
      <path d="M42 30v7" />
      <circle cx="42" cy="39" r="1.800" fill="#f2b705" />
      <path d="M20 59c0-3 5-5 12-5s12 2 12 5z" fill="currentColor" />
    </>
  ),
  12: (
    <>
      <path d="M12 50v9M52 50v9" />
      <path d="M22 34l-3 6M42 34l3 6" />
      <ellipse cx="32" cy="22" rx="13" ry="16" fill="currentColor" />
      <ellipse cx="32" cy="22" rx="8.800" ry="11.600" fill="#fff" stroke="none" />
      <path d="M27 24l6-9M31 27l5-7.500" strokeWidth={2} strokeOpacity=".4" />
      <path d="M32 6.500c-3-4-7-2-6 .5s4 1.500 6-.5c2 2 5 3 6 .5s-3-4.500-6-.5z" fill="#f2b705" />
      <rect x="7" y="40" width="50" height="11" rx="2.500" fill="currentColor" />
      <path d="M32 41v9" stroke="#fff" strokeOpacity=".55" />
      <g fill="#f2b705" stroke="none">
        <circle cx="20" cy="45.500" r="2" />
        <circle cx="44" cy="45.500" r="2" />
      </g>
    </>
  ),
  13: (
    <>
      <path d="M15 53v6.500M49 53v6.500" />
      <path d="M22 12.500l-2.500-9.500 6.500 4.500L32 1l6 6.500L44.500 3 42 12.500z" fill="#f2b705" />
      <path d="M13 46V23c0-6.500 4-10.500 10-10.500h18c6 0 10 4 10 10.500v23z" fill="currentColor" />
      {/* Costuras do encosto: linhas, e não botões, para a poltrona não parecer um rosto. */}
      <path d="M24 17.500v17M32 17.500v17M40 17.500v17" stroke="#fff" strokeOpacity=".6" strokeWidth={2} />
      <path d="M15 38h34v13H15z" fill="currentColor" stroke="#fff" strokeWidth={2} />
      <path d="M5 34.500a6 6 0 0 1 12 0V54H9a4 4 0 0 1-4-4zM59 34.500a6 6 0 0 0-12 0V54h8a4 4 0 0 0 4-4z" fill="currentColor" stroke="#fff" strokeWidth={2} />
    </>
  ),
};

/** A frente da carta. O tamanho vem do font-size: a carta tem 10em de largura (ver .carta em jogos.css). */
export function FrenteCarta({ carta }: { carta: Carta }) {
  const naipe = naipeDe(carta);
  const valor = valorDe(carta);
  return (
    <span className="carta-frente" data-vermelha={vermelha(carta)}>
      <span className="carta-canto">
        <b>{letraDaCarta(carta)}</b>
        <SimboloNaipe naipe={naipe} className="carta-canto-naipe" />
      </span>
      {FIGURAS[valor] ? (
        <svg viewBox="0 0 64 64" className="carta-figura" fill="none" stroke="currentColor" strokeWidth={2.600} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          {FIGURAS[valor]}
        </svg>
      ) : (
        <SimboloNaipe naipe={naipe} className={valor === 1 ? 'carta-as' : 'carta-naipe'} />
      )}
    </span>
  );
}

/** As costas: o papel de presente vermelho com o símbolo da Zenir no meio. */
export function VersoCarta() {
  return (
    <span className="carta-verso">
      {/* eslint-disable-next-line @next/next/no-img-element -- 52 cartas com a mesma imagem pequena: sem otimizador. */}
      <img src="/brand/zenir-simbolo.png" alt="" draggable={false} />
    </span>
  );
}
