import { INDICE_LIVRE } from '@/domain/bingo';

/** Cartela em miniatura para o placar: vermelho = saiu e marcou, contorno = saiu e não marcou. */
export function MiniCartela({
  numeros,
  sorteados,
  marcados,
}: {
  numeros: number[];
  sorteados: ReadonlySet<number>;
  marcados: ReadonlySet<number>;
}) {
  return (
    <div className="mini" aria-hidden>
      {numeros.map((n, i) => (
        <i
          key={i}
          data-s={i === INDICE_LIVRE ? 'livre' : sorteados.has(n) ? (marcados.has(n) ? 'marcado' : 'saiu') : 'nao'}
        />
      ))}
    </div>
  );
}
