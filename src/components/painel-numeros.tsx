import { LETRAS, porColuna } from '@/domain/bingo';

type Props = {
  sorteados: ReadonlySet<number>;
  total: number;
  ultimo?: number | null;
  /** Fundo onde o painel está: faixa vermelha do telão, palco azul (revisão) ou tela clara. */
  tom?: 'vermelho' | 'azul' | 'claro';
};

const TONS = {
  vermelho: { apagado: 'bg-black/20 text-white/85', aceso: 'bg-white text-vermelho' },
  azul: { apagado: 'bg-white/10 text-white/80', aceso: 'bg-white text-vermelho' },
  claro: { apagado: 'bg-rosa text-azul/70', aceso: 'bg-vermelho text-white' },
} as const;

/**
 * Painel com todos os números, uma linha por letra. Os que saíram acendem e o último fica dourado.
 * O tamanho dos números acompanha a largura do painel (cqw), então ele fica legível tanto na central quanto na TV.
 */
export function PainelNumeros({ sorteados, total, ultimo, tom = 'claro' }: Props) {
  const faixa = porColuna(total);
  const { apagado, aceso } = TONS[tom];
  const fonte = `max(0.6rem, ${(46 / (faixa + 1.4)).toFixed(2)}cqw)`;
  const colunas = { gridTemplateColumns: `1.4fr repeat(${faixa}, minmax(0, 1fr))` };
  return (
    <div style={{ containerType: 'inline-size' }}>
      <p className="sr-only">
        {sorteados.size === 0
          ? 'Nenhuma bola sorteada ainda.'
          : `Saíram ${sorteados.size} de ${total} bolas${ultimo ? `; a última foi o ${ultimo}` : ''}.`}
      </p>
      <div className="grid gap-[0.6cqw]" role="table" aria-label="Painel de números" style={{ fontSize: fonte }}>
        {LETRAS.map((l, c) => (
          <div key={l} role="row" className="grid gap-[0.6cqw]" style={colunas}>
            <span role="rowheader" className="aba grid place-items-center">
              {l}
            </span>
            {Array.from({ length: faixa }, (_, i) => {
              const n = c * faixa + i + 1;
              const saiu = sorteados.has(n);
              const eUltimo = n === ultimo;
              return (
                <span
                  key={n}
                  role="cell"
                  aria-label={`${n}${eUltimo ? ', a última' : saiu ? ', saiu' : ''}`}
                  className={`grid aspect-square place-items-center rounded-[18%] font-extrabold tabular-nums transition-colors ${
                    eUltimo ? 'bg-ouro text-tinta' : saiu ? aceso : apagado
                  }`}
                >
                  {n}
                </span>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
