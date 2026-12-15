'use client';

import { INDICE_LIVRE, LETRAS } from '@/domain/bingo';

type Props = {
  numeros: number[];
  /** Números com o carimbo do marcador. */
  marcados?: ReadonlySet<number>;
  /** Na conferência: números que já saíram (os não marcados ganham contorno). */
  sorteados?: ReadonlySet<number>;
  /** Na conferência: em que bola cada número saiu (aparece no canto da célula). */
  ordens?: ReadonlyMap<number, number>;
  /** Índices da grade com borda dourada (o grupo que deu BINGO). */
  destaque?: ReadonlySet<number>;
  /** Números tocados que acabaram de sair no telão e estão a caminho do histórico (contorno tracejado). */
  aguardando?: ReadonlySet<number>;
  /** Número que deve tremer (tentou marcar um que não saiu). */
  tremendo?: number | null;
  bloqueada?: boolean;
  /** Se passado, as células viram botões (tela do jogador). */
  aoTocar?: (numero: number) => void;
  /** O símbolo do centro também vira botão: cinco toques abrem a marcação automática. */
  aoTocarCentro?: () => void;
};

const letraDaCasa = (i: number) => LETRAS[i % 5];

/**
 * A cartela do Bingo de Natal, desenhada igual ao PDF: topo vermelho com "Bingo / de natal", abas azuis com as letras e
 * células rosadas com os números em Montserrat Black; o centro tem o símbolo da Zenir.
 * Para leitor de tela: na versão de tocar, cada número é um botão "B 7" com estado pressionado; na de conferir, um
 * resumo em texto substitui a grade.
 */
export function Cartela(props: Props) {
  const { numeros, marcados, sorteados, ordens, destaque, aguardando, tremendo, bloqueada, aoTocar, aoTocarCentro } = props;
  const tocavel = !!aoTocar;
  const resumo = tocavel
    ? null
    : numeros
        .map((n, i) => {
          if (i === INDICE_LIVRE) return null;
          const o = ordens?.get(n);
          return `${letraDaCasa(i)} ${n}${o ? `, saiu na ${o}ª bola` : ''}${marcados?.has(n) ? ', marcado' : ''}`;
        })
        .filter(Boolean)
        .join('; ');

  return (
    <div className="cartela" data-bloqueada={bloqueada ?? false}>
      <div className="cartela-topo" aria-hidden>
        <div className="cartela-titulo">Bingo</div>
        <div className="cartela-subtitulo">de natal</div>
      </div>
      {resumo && <p className="sr-only">Cartela: {resumo}.</p>}
      <div
        className="cartela-grade"
        role={tocavel ? 'group' : undefined}
        aria-label={tocavel ? 'Sua cartela' : undefined}
        aria-hidden={tocavel ? undefined : true}
      >
        {LETRAS.map((l) => (
          <div key={l} className="cartela-letra" aria-hidden>
            {l}
          </div>
        ))}
        {numeros.map((n, i) => {
          if (i === INDICE_LIVRE) {
            // eslint-disable-next-line @next/next/no-img-element
            const simbolo = <img src="/brand/zenir-simbolo.png" alt="" draggable={false} />;
            return aoTocarCentro ? (
              <button
                key="livre"
                type="button"
                className="cartela-celula cartela-livre"
                aria-label="Centro livre. Cinco toques seguidos abrem a marcação automática."
                onClick={aoTocarCentro}
              >
                {simbolo}
              </button>
            ) : (
              <div key="livre" className="cartela-celula cartela-livre" data-destaque={destaque?.has(i) ?? false} aria-hidden>
                {simbolo}
              </div>
            );
          }
          const marcada = marcados?.has(n) ?? false;
          const ordem = ordens?.get(n);
          const comum = {
            className: 'cartela-celula',
            'data-marcada': marcada,
            'data-saiu': sorteados?.has(n) ?? false,
            'data-tremer': tremendo === n,
            'data-destaque': destaque?.has(i) ?? false,
            'data-aguardando': aguardando?.has(n) ?? false,
          } as const;
          const miolo = (
            <>
              {marcada && <i className="cartela-carimbo" />}
              {ordem && marcada && <small className="cartela-ordem">{ordem}ª</small>}
              <span>{n}</span>
            </>
          );
          return tocavel ? (
            <button
              key={n}
              type="button"
              {...comum}
              disabled={bloqueada}
              aria-pressed={marcada}
              aria-label={`${letraDaCasa(i)} ${n}`}
              onClick={() => aoTocar(n)}
            >
              {miolo}
            </button>
          ) : (
            <div key={n} {...comum}>
              {miolo}
            </div>
          );
        })}
      </div>
    </div>
  );
}
