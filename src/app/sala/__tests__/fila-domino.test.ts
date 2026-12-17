import { describe, expect, it } from 'vitest';
import { darDomino, escolherPedra, jogarPedra, type NaMesa } from '@/domain/jogos/domino';
import { caixaDa, disporFila, limitesDa, meiaLarguraPara, type PedraNaFila } from '../[codigo]/fila-domino';

const FOLGA = 1e-9;
function sobrepoe(a: PedraNaFila, b: PedraNaFila) {
  const [p, q] = [caixaDa(a), caixaDa(b)];
  return p.x0 < q.x1 - FOLGA && q.x0 < p.x1 - FOLGA && p.y0 < q.y1 - FOLGA && q.y0 < p.y1 - FOLGA;
}
/** O centro da metade `cima` (ou `baixo`) da pedra, depois do giro. */
function metade(p: PedraNaFila, qual: 'cima' | 'baixo') {
  const r = (p.giro * Math.PI) / 180;
  const y = qual === 'cima' ? -0.5 : 0.5;
  return { x: p.x - y * Math.sin(r), y: p.y + y * Math.cos(r) };
}

/** Uma rodada inteira jogada pelo computador. */
function jogarTudo(pessoas: number) {
  let p = darDomino(pessoas, false, null);
  while (!p.fim) {
    const { pedra, ponta } = escolherPedra(p, p.vez);
    p = jogarPedra(p, p.vez, pedra, ponta) as typeof p;
  }
  return p;
}

describe('a fila do dominó na mesa', () => {
  it('nenhuma pedra fica por cima de outra nem sai da largura, em qualquer partida', () => {
    for (let i = 0; i < 120; i++) {
      const { mesa, saida } = jogarTudo(2 + (i % 3));
      const meia = 5 + (i % 12);
      const fila = disporFila(mesa, saida, meia);
      expect(fila.map((p) => p.pedra)).toEqual(mesa.map((p) => p.pedra));
      expect(fila.some((a, k) => fila.slice(k + 1).some((b) => sobrepoe(a, b)))).toBe(false);
      const l = limitesDa(fila);
      expect(Math.max(-l.x0, l.x1)).toBeLessThanOrEqual(meia + FOLGA);
    }
  });

  it('cada pedra encosta na vizinha pela metade do mesmo número', () => {
    for (let i = 0; i < 60; i++) {
      const { mesa, saida } = jogarTudo(4);
      const fila = disporFila(mesa, saida, 6);
      for (let k = saida + 1; k < fila.length; k++) {
        const [antes, esta] = [fila[k - 1], fila[k]];
        expect(esta.cima).toBe(mesa[k].esquerda);
        const de = k - 1 === saida || antes.cima !== antes.baixo ? metade(antes, 'baixo') : { x: antes.x, y: antes.y };
        const para = metade(esta, 'cima');
        // Carroça atravessada encosta pelo meio: os centros ficam a uma meia pedra, ou a uma e pouco na curva.
        expect(Math.hypot(de.x - para.x, de.y - para.y)).toBeLessThanOrEqual(1.5 + FOLGA);
      }
      for (let k = saida - 1; k >= 0; k--) expect(fila[k].cima).toBe(mesa[k].direita);
    }
  });

  it('uma pedra nova não muda as outras de lugar', () => {
    const { mesa, saida } = jogarTudo(4);
    const inteira = disporFila(mesa, saida, 7);
    const antes = disporFila(mesa.slice(0, -1) as NaMesa[], Math.min(saida, mesa.length - 2), 7);
    if (saida < mesa.length - 1) expect(inteira.slice(0, -1)).toEqual(antes);
  });

  it('mesa deitada usa fila comprida; em pé, fila estreita', () => {
    expect(meiaLarguraPara(1200, 400)).toBeGreaterThan(meiaLarguraPara(340, 340));
    expect(meiaLarguraPara(340, 600)).toBeLessThanOrEqual(meiaLarguraPara(340, 340));
  });
});
