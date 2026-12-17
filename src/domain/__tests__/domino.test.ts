import { describe, expect, it } from 'vitest';
import { BATIDAS, carroca, darDomino, escolherPedra, jogarPedra, ladosDe, pedraDe, PEDRAS, pontasDe, somaDe, verDomino, type Domino } from '../jogos/domino';

/** Uma partida montada à mão. */
function partida(parcial: Partial<Domino> & { maos: number[][] }): Domino {
  return { monte: [], mesa: [], saida: 0, vez: 0, abertura: null, duplas: false, lances: [], fim: null, ...parcial };
}
const naMesa = (a: number, b: number) => ({ pedra: pedraDe(a, b), esquerda: a, direita: b });
const jogar = (p: Domino, lugar: number, pedra: number, ponta: string = 'direita') => {
  const r = jogarPedra(p, lugar, pedra, ponta);
  if (typeof r === 'string') throw new Error(r);
  return r;
};

describe('dominó', () => {
  it('tem 28 pedras diferentes, sete delas carroças', () => {
    expect(PEDRAS).toHaveLength(28);
    expect(new Set(PEDRAS.map(String)).size).toBe(28);
    expect(PEDRAS.filter((_, p) => carroca(p))).toHaveLength(7);
    expect(pedraDe(6, 2)).toBe(pedraDe(2, 6));
    expect(ladosDe(pedraDe(6, 2))).toEqual([2, 6]);
  });

  it('dá sete para cada um e o resto vai para o monte', () => {
    for (const [pessoas, monte] of [[2, 14], [3, 7], [4, 0]]) {
      const p = darDomino(pessoas, false, null);
      expect(p.maos.map((m) => m.length)).toEqual(Array(pessoas).fill(7));
      expect(p.monte).toHaveLength(monte);
      expect(new Set([...p.maos.flat(), ...p.monte]).size).toBe(28);
      expect(p.maos.every((m) => m.filter(carroca).length < 5)).toBe(true);
    }
  });

  it('a primeira rodada abre com a maior carroça, e só com ela', () => {
    const p = darDomino(4, false, null);
    expect(p.abertura).toBe(pedraDe(6, 6));
    expect(p.maos[p.vez]).toContain(pedraDe(6, 6));
    const outra = p.maos[p.vez].find((x) => x !== p.abertura)!;
    expect(jogarPedra(p, p.vez, outra, 'direita')).toBe('A rodada abre com a maior carroça.');
    expect(verDomino(p, p.vez).cabem).toEqual([{ pedra: pedraDe(6, 6), pontas: ['direita'] }]);
    // Da segunda em diante abre quem ganhou, com o que quiser.
    const segunda = darDomino(4, false, 2);
    expect(segunda.vez).toBe(2);
    expect(verDomino(segunda, 2).cabem).toHaveLength(7);
  });

  it('a pedra vira para encaixar, nas duas pontas', () => {
    let p = partida({ maos: [[pedraDe(1, 3), pedraDe(0, 0)], [pedraDe(5, 2), pedraDe(0, 1)]], mesa: [naMesa(2, 3)] });
    p = jogar(p, 0, pedraDe(1, 3));
    expect(p.mesa.at(-1)).toEqual({ pedra: pedraDe(1, 3), esquerda: 3, direita: 1 });
    p = jogar(p, 1, pedraDe(5, 2), 'esquerda');
    expect(p.mesa[0]).toEqual({ pedra: pedraDe(2, 5), esquerda: 5, direita: 2 });
    expect(p.saida).toBe(1);
  });

  it('recusa fora da vez, pedra de outro e pedra que não encaixa', () => {
    const p = partida({ maos: [[pedraDe(1, 1), pedraDe(3, 6)], [pedraDe(5, 2), pedraDe(0, 1)]], mesa: [naMesa(2, 3)] });
    expect(jogarPedra(p, 1, pedraDe(5, 2), 'esquerda')).toBe('Ainda não é a sua vez.');
    expect(jogarPedra(p, 0, pedraDe(5, 2), 'esquerda')).toBe('Essa pedra não está na sua mão.');
    expect(jogarPedra(p, 0, pedraDe(1, 1), 'direita')).toBe('Essa pedra não encaixa em nenhuma ponta.');
    expect(jogarPedra(p, 0, 'x', 'direita')).toBe('Essa pedra não está na sua mão.');
  });

  it('com duas pontas possíveis, pede para escolher', () => {
    const p = partida({ maos: [[pedraDe(2, 3), pedraDe(0, 0)], [pedraDe(3, 5), pedraDe(0, 1)]], mesa: [naMesa(2, 3)].map((x) => ({ ...x, pedra: pedraDe(6, 6) })) });
    expect(pontasDe(p, pedraDe(2, 3))).toEqual(['esquerda', 'direita']);
    expect(jogarPedra(p, 0, pedraDe(2, 3), undefined)).toBe('Escolha em que ponta a pedra vai.');
    expect(typeof jogarPedra(p, 0, pedraDe(2, 3), 'esquerda')).toBe('object');
  });

  it('quem não tem o que jogar compra até ter; sem monte, passa', () => {
    const p = partida({
      maos: [[pedraDe(3, 4), pedraDe(0, 0)], [pedraDe(5, 5)], [pedraDe(4, 6), pedraDe(6, 6)]],
      mesa: [naMesa(2, 3)],
      // O último do monte é o primeiro a sair.
      monte: [pedraDe(1, 1), pedraDe(0, 4), pedraDe(5, 6)],
    });
    const comprou = jogar(p, 0, pedraDe(3, 4));
    expect(comprou.vez).toBe(1);
    expect(comprou.maos[1]).toEqual([pedraDe(5, 5), pedraDe(5, 6), pedraDe(0, 4)]);
    expect(comprou.lances.at(-1)).toMatchObject({ tipo: 'comprou', lugar: 1, quantas: 2 });

    const passou = jogar({ ...p, monte: [] }, 0, pedraDe(3, 4));
    expect(passou.vez).toBe(2);
    expect(passou.lances.at(-1)).toMatchObject({ tipo: 'passou', lugar: 1 });
  });

  it('a batida vale conforme a última pedra', () => {
    const bater = (a: number, b: number, mesa: [number, number]) =>
      jogar(partida({ maos: [[pedraDe(a, b)], [pedraDe(6, 6)]], mesa: [{ pedra: pedraDe(0, 0), esquerda: mesa[0], direita: mesa[1] }] }), 0, pedraDe(a, b)).fim;
    expect(bater(3, 4, [1, 4])).toMatchObject({ lugar: 0, batida: 'simples', pontos: 1, somas: [0, 12] });
    expect(bater(4, 4, [1, 4])).toMatchObject({ batida: 'carroca', pontos: 2 });
    expect(bater(1, 4, [1, 4])).toMatchObject({ batida: 'la-e-lo', pontos: 3 });
    expect(bater(4, 4, [4, 4])).toMatchObject({ batida: 'cruzada', pontos: BATIDAS.cruzada.pontos });
  });

  it('com o jogo fechado leva a menor mão; empate não dá ponto', () => {
    const maos = [[pedraDe(3, 4), pedraDe(0, 1)], [pedraDe(5, 5)], [pedraDe(0, 2)]];
    expect(jogar(partida({ maos, mesa: [naMesa(4, 3)].map((x) => ({ ...x, pedra: pedraDe(4, 4) })) }), 0, pedraDe(3, 4), 'direita').fim).toMatchObject({ lugar: 0, batida: null, pontos: 1, somas: [1, 10, 2] });
    const empate = [[pedraDe(3, 4), pedraDe(0, 2)], [pedraDe(5, 5)], [pedraDe(1, 1)]];
    expect(jogar(partida({ maos: empate, mesa: [{ pedra: pedraDe(4, 4), esquerda: 4, direita: 3 }] }), 0, pedraDe(3, 4), 'direita').fim).toMatchObject({ lugar: null, pontos: 0 });
  });

  it('em duplas, o jogo fechado soma as mãos dos dois parceiros', () => {
    const maos = [[pedraDe(3, 4), pedraDe(0, 0)], [pedraDe(0, 1)], [pedraDe(5, 6)], [pedraDe(0, 2)]];
    const fim = jogar(partida({ maos, duplas: true, mesa: [{ pedra: pedraDe(4, 4), esquerda: 4, direita: 3 }] }), 0, pedraDe(3, 4), 'direita').fim;
    expect(fim).toMatchObject({ lugar: 1, batida: null });
  });

  it('partidas do computador terminam, sem perder nem repetir pedra', () => {
    for (let i = 0; i < 150; i++) {
      const pessoas = 2 + (i % 3);
      let p = darDomino(pessoas, pessoas === 4 && i % 2 === 0, i % 4 ? null : 1);
      for (let lance = 0; !p.fim; lance++) {
        if (lance >= 28) throw new Error('a partida não termina');
        const { pedra, ponta } = escolherPedra(p, p.vez);
        p = jogar(p, p.vez, pedra, ponta);
        const todas = [...p.maos.flat(), ...p.monte, ...p.mesa.map((x) => x.pedra)];
        const encaixa = p.mesa.every((x, k) => k === 0 || x.esquerda === p.mesa[k - 1].direita);
        if (todas.length !== 28 || new Set(todas).size !== 28 || !encaixa) throw new Error(`mesa quebrada: ${JSON.stringify(p)}`);
      }
      expect(p.fim.somas).toEqual(p.maos.map(somaDe));
    }
  });
});
