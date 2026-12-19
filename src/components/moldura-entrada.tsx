import Image from 'next/image';
import Link from 'next/link';
import controle from '@/app/entrar/controle.webp';
import { CAPA_BINGO, capaDe } from '@/app/capas';
import { CHAVES_JOGOS } from '@/domain/catalogo';
import type { ItemVitrine } from '@/domain/site';
import { Icone } from './icones';
import { NomeDoJogo } from './nomes-dos-jogos';
import { Marca } from './marca';

type Props = {
  titulo: string;
  descricao?: React.ReactNode;
  /** O formulário, ou o aviso. */
  children: React.ReactNode;
  /** Embaixo do cartão, sobre o azul: o acesso como convidado. */
  depois?: React.ReactNode;
};

/**
 * A parede de capas: o bingo e os jogos do catálogo, em três colunas de quatro. Cada coluna leva capas seguidas da lista, e
 * as que sobram voltam do começo na última coluna: nenhuma se repete na mesma coluna. Cada coluna anda sem parar (a
 * primeira e a terceira sobem, a do meio desce) e por isso leva as suas quatro capas três vezes: andar um terço deixa tudo
 * no mesmo lugar, e a volta não se vê.
 */
const CAPAS: { chave: ItemVitrine; capa: React.ReactNode }[] = [{ chave: 'bingo', capa: CAPA_BINGO.capa }, ...CHAVES_JOGOS.map((c) => ({ chave: c, capa: capaDe(c).capa }))];
const COLUNAS = [0, 1, 2].map((col) => [0, 1, 2, 3].map((lin) => CAPAS[(col * 4 + lin) % CAPAS.length]));

/**
 * A moldura das telas de entrada (login, convite e primeiro acesso). O azul da marca vai de borda a borda; a imagem são
 * as capas dos próprios jogos da central, numa parede inclinada que anda devagar, com o controle boiando na frente; o
 * cartão branco tem a sombra chapada do azul escuro. No celular o cartão vem primeiro e a parede fica embaixo, numa faixa.
 * A fita do topo segue o clima do site. Quem pediu menos movimento vê tudo parado.
 */
export function MolduraEntrada({ titulo, descricao, children, depois }: Props) {
  return (
    <div className="entrada no-vermelho">
      <header className="entrada-topo">
        <div className="fita h-2!" />
        <div className="entrada-marca">
          <Marca altura={46} link={false} forma="bloco" />
        </div>
      </header>
      <main className="entrada-meio">
        <section aria-labelledby="t-entrada" className="entrada-acesso">
          <div className="entrada-cartao no-claro">
            <h1 id="t-entrada" tabIndex={-1} className="text-[clamp(2rem,3.2vw,2.6rem)] leading-[1.05] font-black tracking-[-0.02em] text-azul">
              {titulo}
            </h1>
            {descricao && <p className="mt-2 leading-relaxed text-tinta/80">{descricao}</p>}
            <div className="mt-6">{children}</div>
          </div>
          {depois}
        </section>
        <div aria-hidden className="entrada-mural">
          <div className="entrada-parede">
            {COLUNAS.map((coluna, i) => (
              <div key={i} className="entrada-coluna">
                <div className="entrada-trilho">
                  {[...coluna, ...coluna, ...coluna].map((c, j) => (
                    <div key={`${c.chave}-${j}`} className="entrada-capa">
                      <div className="capa-moldura relative">{c.capa}</div>
                      <p className="entrada-capa-nome">
                        <NomeDoJogo item={c.chave} />
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <Image src={controle} alt="" priority sizes="(min-width: 64rem) 28rem, 13rem" className="entrada-controle" />
        </div>
      </main>
    </div>
  );
}

/** O botão "Jogar como convidado", embaixo do cartão: os jogos abertos a quem não tem usuário. */
export function AcessoConvidado({ href, jogos }: { href: string; jogos: string[] }) {
  return (
    <Link href={href} className="entrada-convidado">
      <span className="grid size-11 flex-none place-items-center rounded-full bg-white text-azul">
        <Icone nome="controle" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-lg leading-tight font-extrabold">Jogar como convidado</span>
        <span className="mt-0.5 block text-sm text-white/85">
          {new Intl.ListFormat('pt-BR').format(jogos)}, sem precisar de usuário.
        </span>
      </span>
      <Icone nome="direita" className="size-5 flex-none" />
    </Link>
  );
}
