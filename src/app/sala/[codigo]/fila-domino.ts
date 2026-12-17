import type { NaMesa } from '@/domain/jogos/domino';

/**
 * Onde cada pedra da mesa fica. A fila sai da primeira pedra para os dois lados e, quando a largura acaba, desce (à direita)
 * ou sobe (à esquerda) e volta, como se faz numa mesa pequena. Medidas em meias pedras: cada pedra tem 1 por 2. Só contas,
 * sem React.
 */

export type PedraNaFila = {
  pedra: number;
  /** Os números, com a pedra em pé: `cima` é o lado que encosta na pedra anterior. */
  cima: number;
  baixo: number;
  /** Centro. */
  x: number;
  y: number;
  /** Graus: 0 em pé, −90 deitada com o `cima` para a esquerda. */
  giro: number;
};

type Elo = { pedra: number; entra: number; sai: number };

/**
 * Um braço da fila, começando para a direita e dobrando para baixo. As carroças ficam atravessadas, e nunca na dobra:
 * antes de cada curva sobra lugar para uma. `inicio`: onde termina a primeira pedra.
 */
function braco(elos: Elo[], inicio: number, meiaLargura: number): PedraNaFila[] {
  let [x, y, para] = [inicio, 0, 1];
  let novaLinha = false;
  return elos.map(({ pedra, entra, sai }) => {
    const base = { pedra, cima: entra, baixo: sai };
    if (entra === sai) {
      // Logo depois da curva ela fica em pé embaixo da outra: a linha desce meia pedra a mais.
      if (novaLinha) y += 0.5;
      novaLinha = false;
      x += para;
      return { ...base, x: x - para / 2, y, giro: 0 };
    }
    if (para * x + 2 <= meiaLargura - 2 || novaLinha) {
      novaLinha = false;
      x += 2 * para;
      return { ...base, x: x - para, y, giro: -90 * para };
    }
    const naCurva = { ...base, x: x + para / 2, y: y + 0.5, giro: 0 };
    x += para;
    y += 2;
    para = -para;
    novaLinha = true;
    return naCurva;
  });
}

/** A mesa inteira. `saida`: o índice da pedra que abriu a rodada. */
export function disporFila(mesa: NaMesa[], saida: number, meiaLargura: number): PedraNaFila[] {
  if (!mesa.length) return [];
  const primeira = mesa[saida];
  const dobrada = primeira.esquerda === primeira.direita;
  const direita = mesa.slice(saida + 1).map((p) => ({ pedra: p.pedra, entra: p.esquerda, sai: p.direita }));
  const esquerda = mesa
    .slice(0, saida)
    .reverse()
    .map((p) => ({ pedra: p.pedra, entra: p.direita, sai: p.esquerda }));
  const inicio = dobrada ? 0.5 : 1;
  return [
    // O braço da esquerda é o da direita girado meia volta.
    ...braco(esquerda, inicio, meiaLargura)
      .map((p) => ({ ...p, x: -p.x, y: -p.y, giro: p.giro + 180 }))
      .reverse(),
    { pedra: primeira.pedra, cima: primeira.esquerda, baixo: primeira.direita, x: 0, y: 0, giro: dobrada ? 0 : -90 },
    ...braco(direita, inicio, meiaLargura),
  ];
}

/** O retângulo que uma pedra ocupa. */
export function caixaDa({ x, y, giro }: PedraNaFila) {
  const deitada = giro % 180 !== 0;
  const [l, a] = deitada ? [2, 1] : [1, 2];
  return { x0: x - l / 2, x1: x + l / 2, y0: y - a / 2, y1: y + a / 2 };
}
export function limitesDa(fila: PedraNaFila[]) {
  const caixas = fila.map(caixaDa);
  return {
    x0: Math.min(...caixas.map((c) => c.x0)),
    x1: Math.max(...caixas.map((c) => c.x1)),
    y0: Math.min(...caixas.map((c) => c.y0)),
    y1: Math.max(...caixas.map((c) => c.y1)),
  };
}

/** Uma fila comprida e comum, para escolher a largura antes de a partida crescer. */
const EXEMPLO: NaMesa[] = Array.from({ length: 23 }, (_, i) => ({ pedra: i, esquerda: 0, direita: i % 4 === 3 ? 0 : 1 }));

/**
 * A meia largura que deixa as pedras maiores quando a mesa enche. Depende só do espaço, e não das pedras que já saíram:
 * assim nenhuma muda de lugar no meio da rodada, só o conjunto se afasta.
 */
export function meiaLarguraPara(largura: number, altura: number) {
  let melhor = { meia: 5, escala: 0 };
  for (let meia = 5; meia <= 24; meia++) {
    const l = limitesDa(disporFila(EXEMPLO, 11, meia));
    const escala = Math.min(largura / (l.x1 - l.x0), altura / (l.y1 - l.y0));
    if (escala > melhor.escala) melhor = { meia, escala };
  }
  return melhor.meia;
}
