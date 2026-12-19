import Link from 'next/link';
import { Icone, type NomeIcone } from '@/components/icones';
import { nomeDe, resumoDe, type ItemVitrine, type Secao, type Site } from '@/domain/site';
import { CAPA_BINGO, capaDe } from './capas';
import { Carrossel } from './carrossel';
import { CartoesJogos } from './cartoes-jogos';

type Props = {
  site: Site;
  /** O que esta pessoa vê: os jogos desligados (e, para o convidado, os que não foram abertos a ele) ficam de fora. */
  mostra: (item: ItemVitrine) => boolean;
  /** O cartão grande do bingo, para quando ele está em destaque. */
  bingo?: React.ReactNode;
  /** O bingo nas outras seções, num cartão pequeno: para onde ele leva (null: só avisa do QR code). */
  linkBingo?: string | null;
  /** Ao lado do destaque, na tela larga: o ranking. */
  lado?: React.ReactNode;
};

type Textos = Pick<Site, 'nomes' | 'resumos'>;
const resumoDoItem = (site: Textos, i: ItemVitrine, linkBingo: string | null) =>
  i !== 'bingo' ? resumoDe(site, i) : linkBingo ? 'Globo no telão, cartelas no celular ou impressas.' : 'Para jogar, leia o QR code da tela do evento.';
const linkDe = (i: ItemVitrine, linkBingo: string | null) => (i === 'bingo' ? linkBingo : `/jogos/${i}`);

/** O título de uma seção, com o ícone num círculo; à direita, um link opcional. */
function TituloSecao({ id, icone, texto, link }: { id: string; icone: NomeIcone; texto: string; link?: { href: string; rotulo: string } }) {
  return (
    <div className="mb-3 flex items-center gap-3">
      <span className="grid size-8 flex-none place-items-center rounded-full bg-azul-claro text-vermelho">
        <Icone nome={icone} className="size-4.5" />
      </span>
      <h2 id={id} className="flex-1 text-lg font-extrabold text-azul">
        {texto}
      </h2>
      {link && (
        <Link href={link.href} className="flex items-center gap-1 text-sm font-bold text-vermelho hover:underline">
          {link.rotulo}
          <Icone nome="abaixo" className="size-4" />
        </Link>
      )}
    </div>
  );
}

/** Os selos do destaque: o amarelo, de todos, e o recado do jogo (Administrar › Tela inicial), se tiver. */
export function SelosDestaque({ recado }: { recado?: string }) {
  return (
    <span className="flex flex-wrap gap-1.5">
      <span className="destaque-selo">
        <Icone nome="estrela" className="size-3.5" />
        Em destaque
      </span>
      {recado && <span className="destaque-selo destaque-recado">{recado}</span>}
    </span>
  );
}

/** Um jogo em destaque no cartão grande: a capa, o nome, o resumo e o botão de jogar. */
function DestaqueJogo({ item, site, linkBingo, recado }: { item: ItemVitrine; site: Textos; linkBingo: string | null; recado?: string }) {
  const href = linkDe(item, linkBingo);
  return (
    <article className="destaque-cartao no-vermelho">
      <div className="destaque-imagem capa-moldura relative" aria-hidden>
        {item === 'bingo' ? CAPA_BINGO.capa : capaDe(item).capa}
      </div>
      <div className="destaque-texto">
        <SelosDestaque recado={recado} />
        <h2 className="destaque-nome">{nomeDe(site, item)}</h2>
        <p className="destaque-resumo">{resumoDoItem(site, item, linkBingo)}</p>
      </div>
      <div className="destaque-acoes">
        {href && (
          <Link href={href} className="botao botao-vermelho">
            <Icone nome="jogar" />
            {item === 'bingo' ? 'Abrir o bingo' : 'Jogar agora'}
          </Link>
        )}
      </div>
    </article>
  );
}

/**
 * A tela inicial, com o que Administrar › Tela inicial pôs em cada seção. Em cima, o carrossel do "Em destaque" e o
 * ranking ao lado; no meio, os novos jogos, abertos pelo "Destaque da semana" (o mesmo cartão, com outro selo); embaixo,
 * "Jogos adicionados". Seção vazia não aparece. Um jogo com recado (Novas fases, Retrô) mostra o recado no lugar do selo.
 */
export function Vitrine({ site, mostra, bingo, linkBingo = null, lado }: Props) {
  const itens = (s: Secao) => site.vitrine[s].filter(mostra);
  const destaque = itens('destaque');
  const semana = itens('semana').slice(0, 1);
  const novos = [...semana, ...itens('novos')];
  const adicionados = itens('adicionados');
  // Cada cartão leva a chave pelo carrossel, que os embrulha um a um.
  const slides = destaque.map((i) => (i === 'bingo' && bingo ? bingo : <DestaqueJogo key={i} item={i} site={site} linkBingo={linkBingo} recado={site.selos[i]} />));
  const selo = (i: ItemVitrine) =>
    semana.includes(i) ? { texto: 'Destaque da semana', curto: 'Da semana', icone: 'raio' as const, tipo: 'semana' as const } : { texto: site.selos[i] ?? 'Novo' };

  return (
    <>
      {(slides.length > 0 || lado) && (
        <div className="inicio-topo" data-com-lado={slides.length > 0 && Boolean(lado)}>
          {slides.length > 0 && <Carrossel slides={slides} nomes={destaque.map((i) => nomeDe(site, i))} />}
          {lado}
        </div>
      )}
      {novos.length > 0 && (
        <section aria-labelledby="t-novos" className="inicio-secao">
          <TituloSecao
            id="t-novos"
            icone="estrela"
            texto="Novos jogos"
            link={adicionados.length > 0 ? { href: '#t-adicionados', rotulo: 'Mais jogos' } : undefined}
          />
          <CartoesJogos jogos={novos} site={site} selo={selo} linkBingo={linkBingo} />
        </section>
      )}
      {adicionados.length > 0 && (
        <section aria-labelledby="t-adicionados" className="inicio-secao scroll-mt-6">
          <TituloSecao id="t-adicionados" icone="controle" texto="Jogos adicionados" />
          <CartoesJogos jogos={adicionados} site={site} selo={(i) => (site.selos[i] ? { texto: site.selos[i] } : null)} linkBingo={linkBingo} />
        </section>
      )}
    </>
  );
}
