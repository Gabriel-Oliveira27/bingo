/*
 * O esqueleto das telas que ainda estão chegando (vindo da Central Z): blocos no formato da tela que vai abrir, com um
 * brilho que corre por eles, para nada pular quando o conteúdo chega. Parado para quem pediu menos movimento.
 */

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');
const vezes = (n: number) => Array.from({ length: n }, (_, i) => i);

/** Um bloco no lugar de um texto, número, cartão ou botão. `escuro`: sobre o azul. */
export function Osso({ className, escuro = false }: { className?: string; escuro?: boolean }) {
  const arredondado = /(^|\s)rounded/.test(className ?? '');
  return <span aria-hidden className={cx('block', escuro ? 'esqueleto-brilho-escuro' : 'esqueleto-brilho', !arredondado && 'rounded-[8px]', className)} />;
}

/** A tela que está chegando. Leitores de tela ouvem só o `texto`. */
export function Esqueleto({ texto = 'Carregando…', className, children }: { texto?: string; className?: string; children: React.ReactNode }) {
  return (
    <div role="status" aria-busy="true" className={className}>
      <span className="sr-only">{texto}</span>
      {children}
    </div>
  );
}

/** Linhas de uma lista: o círculo do avatar, o nome e a linha de baixo. */
export function OssoLista({ quantas = 5, className }: { quantas?: number; className?: string }) {
  const larguras = ['w-48', 'w-40', 'w-56', 'w-36', 'w-44'];
  return (
    <div className={cx('grid divide-y-2 divide-azul-claro', className)}>
      {vezes(quantas).map((i) => (
        <div key={i} className="flex items-center gap-3 py-3">
          <Osso className="size-10 flex-none rounded-full" />
          <div className="grid flex-1 gap-2">
            <Osso className={cx('h-4', larguras[i % larguras.length])} />
            <Osso className="h-3 w-64 max-w-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Cartões de jogo: a capa e o texto. */
export function OssoCartoes({ quantos = 5, className }: { quantos?: number; className?: string }) {
  return (
    <div className={cx('cartoes', className)}>
      {vezes(quantos).map((i) => (
        <div key={i} className="overflow-hidden rounded-[20px] border-2 border-azul-claro">
          <Osso className="aspect-[8/5] w-full rounded-none" />
          <div className="grid gap-2 p-3">
            <Osso className="h-5 w-24" />
            <Osso className="h-3 w-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Pílulas de abas ou filtros. */
export function OssoAbas({ quantas = 4, className }: { quantas?: number; className?: string }) {
  const larguras = ['w-20', 'w-24', 'w-16', 'w-28'];
  return (
    <div className={cx('flex flex-wrap gap-2', className)}>
      {vezes(quantas).map((i) => (
        <Osso key={i} className={cx('h-9 rounded-full', larguras[i % larguras.length])} />
      ))}
    </div>
  );
}
