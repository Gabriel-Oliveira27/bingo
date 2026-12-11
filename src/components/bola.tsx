import { letraDo } from '@/domain/bingo';

type Props = {
  numero: number | null;
  /** Total de bolas do evento (define a letra). */
  total?: number;
  /** Tamanho em qualquer unidade CSS (ex.: '6rem', '40vmin'). */
  tamanho?: string;
  /** Bolas pequenas mostram só o número. */
  pequena?: boolean;
  className?: string;
};

/** Bola de bingo: esfera branca com aro vermelho, letra da coluna e número. */
export function Bola({ numero, total = 50, tamanho = '6rem', pequena, className = '' }: Props) {
  return (
    <div className={`bola ${className}`} data-pequena={pequena ?? false} style={{ '--tam': tamanho } as React.CSSProperties}>
      <div className="bola-miolo">
        {numero ? (
          <>
            <span className="bola-letra">{letraDo(numero, total)}</span>
            <span className="bola-numero">{numero}</span>
          </>
        ) : (
          <span className="bola-numero" aria-hidden>
            ·
          </span>
        )}
      </div>
    </div>
  );
}
