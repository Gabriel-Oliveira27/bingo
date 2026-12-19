import Link from 'next/link';
import { Icone, type NomeIcone } from '@/components/icones';
import { resumoDe, type ItemVitrine, type Site } from '@/domain/site';
import { CAPA_BINGO, capaDe, tituloDoCartao } from './capas';

/** O selo no canto da capa: o "Novo", o recado do jogo ou, em amarelo, o "Destaque da semana". */
export type SeloCartao = { texto: string; curto?: string; icone?: NomeIcone; tipo?: 'semana' } | null;

type Props = {
  jogos: ItemVitrine[];
  /** De onde vêm o nome e o resumo de cada jogo. */
  site: Pick<Site, 'nomes' | 'resumos'>;
  className?: string;
  /** O selo de cada jogo (ou nenhum). */
  selo?: (jogo: ItemVitrine) => SeloCartao;
  /** O bingo fora do destaque, num cartão pequeno: para onde ele leva. Null: só avisa que se entra pelo QR code. */
  linkBingo?: string | null;
};

/**
 * Os jogos, com a capa de cada um: no início e na página do convidado. A grade escolhe sozinha quantos cabem por linha; no
 * celular são dois lado a lado, só com a capa e o título. Os cartões entram um depois do outro.
 */
export function CartoesJogos({ jogos, site, className = '', selo, linkBingo = null }: Props) {
  return (
    <ul className={`cartoes em-sequencia ${className}`}>
      {jogos.map((chave) => {
        const { capa } = chave === 'bingo' ? CAPA_BINGO : capaDe(chave);
        const titulo = tituloDoCartao(chave, site.nomes);
        const resumo =
          chave !== 'bingo' ? resumoDe(site, chave) : linkBingo ? 'Globo no telão, cartelas no celular ou impressas.' : 'Para jogar, leia o QR code da tela do evento.';
        const s = selo?.(chave) ?? null;
        const miolo = (
          <>
            <div className="capa-moldura relative" aria-hidden>
              {capa}
              {s && (
                <span className="cartao-selo" data-tipo={s.tipo}>
                  {s.icone && <Icone nome={s.icone} className="size-3.5 flex-none" />}
                  {s.curto ? (
                    <>
                      <span className="cartao-selo-longo">{s.texto}</span>
                      <span className="cartao-selo-curto">{s.curto}</span>
                    </>
                  ) : (
                    s.texto
                  )}
                </span>
              )}
            </div>
            <div className="cartao-texto">
              {s && <span className="sr-only">{s.texto}: </span>}
              {titulo}
              <span className="cartao-resumo">{resumo}</span>
            </div>
          </>
        );
        const href = chave === 'bingo' ? linkBingo : `/jogos/${chave}`;
        return (
          <li key={chave}>
            {href ? (
              <Link href={href} className="cartao no-vermelho" data-tipo={s?.tipo}>
                {miolo}
              </Link>
            ) : (
              <div className="cartao no-vermelho" data-tipo={s?.tipo}>
                {miolo}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
