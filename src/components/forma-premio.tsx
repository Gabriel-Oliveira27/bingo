import { DESENHOS, type Premio, TODAS } from '@/domain/premios';

type Props = {
  premio: Premio;
  /** Tamanho e cores das casas, em classes. */
  casa?: string;
  cheia?: string;
  apagada?: string;
};

/** A cartela em miniatura com as casas do prêmio pintadas. */
export function FormaPremio({ premio, casa = 'size-3 rounded-[3px]', cheia = 'bg-vermelho', apagada = 'bg-azul-borda/35' }: Props) {
  const desenho = new Set(DESENHOS[premio][0]);
  return (
    <span className="grid flex-none grid-cols-5 gap-[0.2em]" aria-hidden>
      {TODAS.map((i) => (
        <i key={i} className={`${casa} ${desenho.has(i) ? cheia : apagada}`} />
      ))}
    </span>
  );
}
