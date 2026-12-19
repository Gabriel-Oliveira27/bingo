import { SimboloZenir } from '@/components/marca';
import { cartaDe, type Ficha } from '@/domain/jogos/zas';

/** O bloqueio: um círculo cortado. */
export function SimboloBloqueio() {
  return (
    <svg className="zas-simbolo" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" aria-hidden>
      <circle cx="12" cy="12" r="8.6" />
      <path d="M6 18 18 6" />
    </svg>
  );
}

/** O inverte: duas setas que voltam uma para a outra. */
export function SimboloInverte() {
  return (
    <svg className="zas-simbolo" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M5 14.5C5 9.3 8.6 7 15.5 7" />
      <path d="m12.6 3.8 3.4 3.2-3.4 3.2" />
      <path d="M19 9.5c0 5.2-3.6 7.5-10.5 7.5" />
      <path d="M11.4 20.2 8 17l3.4-3.2" />
    </svg>
  );
}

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
  const valor = c.tipo === 'numero' ? String(c.numero) : c.tipo === 'bloqueio' ? <SimboloBloqueio /> : c.tipo === 'inverte' ? <SimboloInverte /> : '+2';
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
