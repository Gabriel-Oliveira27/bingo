import Link from 'next/link';
import { NOME_SITE } from '@/domain/site';

/** O símbolo da Zenir: a elipse vermelha com o Z. Vai direto sobre o azul ou o branco; sobre vermelho, use numa placa clara. */
export function SimboloZenir({ className = '', style }: { className?: string; style?: React.CSSProperties }) {
  // eslint-disable-next-line @next/next/no-img-element -- imagem pequena e repetida (costas das cartas): sem otimizador.
  return <img src="/brand/zenir-simbolo.png" alt="" width={241} height={137} draggable={false} className={`flex-none ${className}`} style={style} />;
}

/** O logotipo inteiro, "zenir móveis e eletros", na placa branca que ele pede sobre fundo escuro. */
export function PlacaZenir({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-block rounded-[10px] bg-white px-3 py-2 ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- mesma imagem pequena em todo lugar: sem otimizador. */}
      <img src="/brand/zenir-horizontal.png" alt="Zenir móveis e eletros" width={454} height={113} className="h-[1.75em] w-auto" />
    </span>
  );
}

/** O logotipo no pé das páginas claras. */
export function RodapeZenir() {
  return (
    <footer className="mt-auto flex items-center gap-5 pt-12">
      <span aria-hidden className="h-0.5 flex-1 rounded-full bg-azul-claro" />
      <PlacaZenir className="p-0! text-xl" />
      <span aria-hidden className="h-0.5 flex-1 rounded-full bg-azul-claro" />
    </footer>
  );
}

type Props = {
  /** Altura do símbolo, em px da raiz de 16 (cresce junto com a letra nos monitores grandes). */
  altura?: number;
  link?: boolean;
  /** Para onde a marca leva. */
  inicio?: string;
  /** 'linha': para barras. 'bloco': maior, para telas de entrada (um nome de duas palavras quebra em duas linhas). */
  forma?: 'linha' | 'bloco';
  /** Some com o nome nas telas estreitas, onde a barra é curta. */
  nomeCurto?: boolean;
};

/** O nome do site, com o Z do fim em amarelo, puxando o Z da Zenir que vem ao lado. */
function Nome({ texto }: { texto: string }) {
  if (!texto.endsWith('Z')) return texto;
  return (
    <>
      {texto.slice(0, -1)}
      <span className="text-ouro">Z</span>
    </>
  );
}

/** A marca do site: o símbolo da Zenir e o nome do site. */
export function Marca({ altura = 24, link = true, inicio = '/', forma = 'linha', nomeCurto = false }: Props) {
  const [primeira, ...resto] = NOME_SITE.split(' ');
  const duasLinhas = forma === 'bloco' && resto.length > 0;
  const rem = (n: number) => `${n / 16}rem`;
  const conteudo = (
    <>
      <SimboloZenir style={{ height: rem(altura), width: 'auto' }} />
      <span
        className={`font-black tracking-[-0.015em] whitespace-nowrap ${nomeCurto ? 'max-md:sr-only' : forma === 'linha' ? 'max-[22rem]:sr-only' : ''}`}
        style={{ fontSize: rem(altura * (duasLinhas ? 0.47 : forma === 'bloco' ? 0.66 : 0.8)), lineHeight: duasLinhas ? 1.06 : 1 }}
      >
        {/* O espaço fica também antes da quebra: sem ele, leitores de tela juntam as palavras. */}
        {duasLinhas ? (
          <>
            {primeira} <br />
            <Nome texto={resto.join(' ')} />
          </>
        ) : (
          <Nome texto={NOME_SITE} />
        )}
      </span>
    </>
  );
  const classe = 'inline-flex flex-none items-center';
  const style = { gap: rem(altura * (forma === 'bloco' ? 0.24 : 0.38)) };
  return link ? (
    <Link href={inicio} aria-label={`Zenir, ${NOME_SITE}: ir para o início`} className={classe} style={style}>
      {conteudo}
    </Link>
  ) : (
    <span className={classe} style={style}>
      {conteudo}
    </span>
  );
}
