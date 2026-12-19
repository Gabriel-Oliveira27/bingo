import { SimboloZenir } from '@/components/marca';
import { cartaDe, type Ficha } from '@/domain/jogos/zas';

/**
 * A frente de uma carta do Zás, no molde do baralho da casa (10em de largura, ver .carta em jogos.css): o valor em dois
 * cantos, como no baralho, e grande no meio. O coringa e o +4 são brancos, com a roda das quatro cores.
 */
export function FrenteZas({ ficha }: { ficha: Ficha }) {
  const c = cartaDe(ficha);
  if (c.tipo === 'coringa' || c.tipo === 'mais4')
    return (
      <span className="carta-frente zas-frente" data-coringa>
        <span className="carta-canto">
          {c.tipo === 'mais4' && <b>+4</b>}
          <span className="zas-roda-mini" />
        </span>
        <span className="zas-roda">{c.tipo === 'mais4' ? <b>+4</b> : <SimboloZenir className="zas-roda-simbolo" />}</span>
      </span>
    );
  const valor = c.tipo === 'mais2' ? '+2' : String(c.numero);
  // O 6 e o 9 ganham um traço embaixo: de cabeça para baixo, um vira o outro.
  const traco = c.tipo === 'numero' && (c.numero === 6 || c.numero === 9);
  return (
    <span className="carta-frente zas-frente" data-zas={c.cor}>
      <span className="carta-canto">
        <b data-traco={traco}>{valor}</b>
      </span>
      <b className="zas-valor" data-traco={traco}>
        {valor}
      </b>
      <span className="carta-canto zas-canto-baixo" aria-hidden>
        <b data-traco={traco}>{valor}</b>
      </span>
    </span>
  );
}
