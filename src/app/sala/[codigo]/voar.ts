import { semMovimento } from '../../jogos/partida';

/** Quanto a peça leva da mão até a mesa. O impacto, o som e o grito contam com isto. */
export const VOO_MS = 580;

type Opcoes = {
  atraso?: number;
  duracao?: number;
  /** Sai virada para baixo e vira no caminho. O elemento precisa de um filho com a classe `vira`. */
  vira?: boolean;
  /** Graus que a peça gira até pousar. */
  giro?: number;
  /** Quanto ela sobe no meio do caminho, em vezes o próprio tamanho. */
  arco?: number;
};

/**
 * O elemento já está no lugar dele; aqui ele aparece como se viesse de `de`: sobe, cresce como quem chega perto dos olhos,
 * vira e pousa. Como o destino é o próprio lugar, ele termina certo mesmo que a mesa se mexa no meio.
 */
export function voar(el: HTMLElement, de: DOMRect, { atraso = 0, duracao = VOO_MS, vira = false, giro = 0, arco = 0.5 }: Opcoes = {}) {
  if (semMovimento()) return;
  const r = el.getBoundingClientRect();
  if (!r.width || !de.width) return;
  // Dentro da mesa do dominó, que aproxima e afasta, um pixel daqui vale mais ou menos na tela.
  const escala = el.offsetWidth ? r.width / el.offsetWidth : 1;
  const dx = (de.left + de.width / 2 - r.left - r.width / 2) / escala;
  const dy = (de.top + de.height / 2 - r.top - r.height / 2) / escala;
  const tamanho = Math.min(2.2, Math.max(0.35, Math.sqrt((de.width * de.height) / (r.width * r.height))));
  const tempo = { duration: duracao, delay: atraso, fill: 'backwards' as const };
  const sobe = (Math.max(r.width, r.height) / escala) * arco;
  el.animate(
    [
      { translate: `${dx}px ${dy}px`, scale: tamanho, zIndex: 400, easing: 'cubic-bezier(0.3, 0, 0.5, 1)' },
      { translate: `${dx * 0.42}px ${dy * 0.42 - sobe}px`, scale: Math.max(1.3, (1 + tamanho) * 0.7), zIndex: 400, offset: 0.5, easing: 'cubic-bezier(0.5, 0, 0.9, 0.6)' },
      { translate: '0 0', scale: 1.06, zIndex: 400, offset: 0.9, easing: 'ease-out' },
      { translate: '0 0', scale: 1, zIndex: 400 },
    ],
    tempo,
  );
  if (giro) el.animate([{ transform: `rotate(${giro}deg)` }, { transform: 'rotate(0deg)', offset: 0.9 }, { transform: 'rotate(0deg)' }], { ...tempo, easing: 'ease-out', composite: 'add' });
  if (vira) el.querySelector('.vira')?.animate([{ transform: 'rotateY(180deg)' }, { transform: 'rotateY(180deg)', offset: 0.18 }, { transform: 'rotateY(0deg)', offset: 0.72 }, { transform: 'rotateY(0deg)' }], tempo);
}

/** O lugar na tela do elemento marcado, dentro da sala. */
export const ondeEsta = (seletor: string) => document.querySelector(`.sala ${seletor}`)?.getBoundingClientRect() ?? null;
const naTela = (seletor: string) => {
  const r = ondeEsta(seletor);
  return r?.width ? r : null;
};
/**
 * De onde sai a peça de outra pessoa: a última do leque ou, se era a última mesmo, o lugar dela. Na mesa grande do celular,
 * quem não aparece joga do botão que mostra o resto.
 */
export const maoDe = (lugar: number) => naTela(`[data-mao="${lugar}"] > :last-child`) ?? naTela(`[data-lugar="${lugar}"]`) ?? naTela('.assentos-mais');
