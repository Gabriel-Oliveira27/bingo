import Link from 'next/link';
import { NOME_SITE } from '@/domain/site';

/** O símbolo da central: o direcional de um controle com a bola no centro. A cruz usa a cor do texto em volta. */
export function Simbolo({ className = '', style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 48 48" className={`flex-none ${className}`} style={style} aria-hidden>
      <path
        fill="currentColor"
        d="M20 2h8a5 5 0 0 1 5 5v6a2 2 0 0 0 2 2h6a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5h-6a2 2 0 0 0-2 2v6a5 5 0 0 1-5 5h-8a5 5 0 0 1-5-5v-6a2 2 0 0 0-2-2H7a5 5 0 0 1-5-5v-8a5 5 0 0 1 5-5h6a2 2 0 0 0 2-2V7a5 5 0 0 1 5-5z"
      />
      <circle cx="24" cy="24" r="9.500" fill="#e30613" />
    </svg>
  );
}

type Props = {
  /** Altura do símbolo, em px da raiz de 16 (cresce junto com a letra nos monitores grandes). */
  altura?: number;
  link?: boolean;
  /** Para onde a marca leva. */
  inicio?: string;
  /** 'linha': tudo numa linha, para barras. 'bloco': o nome em duas linhas, para telas de entrada. */
  forma?: 'linha' | 'bloco';
  /** Some com o nome nas telas estreitas, onde a barra é curta. */
  nomeCurto?: boolean;
};

/** A marca do site. O símbolo da Zenir continua no centro da cartela do bingo, que segue o PDF. */
export function Marca({ altura = 24, link = true, inicio = '/', forma = 'linha', nomeCurto = false }: Props) {
  const [primeira, ...resto] = NOME_SITE.split(' ');
  const rem = (n: number) => `${n / 16}rem`;
  const conteudo = (
    <>
      <Simbolo style={{ width: rem(altura), height: rem(altura) }} />
      <span
        className={`font-black tracking-[-0.015em] whitespace-nowrap ${nomeCurto ? 'max-md:sr-only' : ''}`}
        style={{ fontSize: rem(altura * (forma === 'bloco' ? 0.47 : 0.8)), lineHeight: forma === 'bloco' ? 1.06 : 1 }}
      >
        {/* O espaço fica também antes da quebra: sem ele, leitores de tela juntam as palavras. */}
        {primeira} {forma === 'bloco' && <br />}
        {resto.join(' ')}
      </span>
    </>
  );
  const classe = 'inline-flex flex-none items-center';
  const style = { gap: rem(altura * (forma === 'bloco' ? 0.24 : 0.38)) };
  return link ? (
    <Link href={inicio} aria-label={`${NOME_SITE}: ir para o início`} className={classe} style={style}>
      {conteudo}
    </Link>
  ) : (
    <span className={classe} style={style}>
      {conteudo}
    </span>
  );
}
