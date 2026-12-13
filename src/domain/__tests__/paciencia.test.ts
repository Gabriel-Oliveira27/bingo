import { describe, expect, it } from 'vitest';
import {
  comprar,
  darCartas,
  dica,
  ganhou,
  grupoDa,
  melhorDestino,
  mesaValida,
  mover,
  passoFinal,
  podeMover,
  podeTerminar,
  type Mesa,
} from '../jogos/paciencia';

const COPAS = 0;
const OUROS = 13;
const PAUS = 26;
const ESPADAS = 39;
/** Carta pelo valor: carta(COPAS, 13) é o rei de copas. */
const carta = (naipe: number, valor: number) => naipe + valor - 1;

/** Mesa com só algumas cartas; as outras colunas ficam vazias. */
function mesa(parcial: Partial<Mesa>): Mesa {
  const colunas = Array.from({ length: 7 }, (_, i) => parcial.colunas?.[i] ?? { cartas: [], fechadas: 0 });
  return { compra: 1, monte: [], descarte: [], bases: [[], [], [], []], jogadas: 0, ...parcial, colunas };
}
const aberta = (...cartas: number[]) => ({ cartas, fechadas: 0 });

describe('paciência', () => {
  it('dá 28 cartas nas colunas, só a ponta aberta, e 24 no monte', () => {
    const m = darCartas(1);
    expect(m.colunas.map((c) => c.cartas.length)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(m.colunas.map((c) => c.fechadas)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(m.monte).toHaveLength(24);
    expect(mesaValida(m)).toBe(true);
  });

  it('compra de uma e de três, e o descarte volta na mesma ordem', () => {
    const um = darCartas(1);
    expect(comprar(um)!.descarte).toEqual([um.monte.at(-1)]);
    const tres = darCartas(3);
    expect(comprar(tres)!.descarte).toEqual(tres.monte.slice(-3).reverse());
    let m = tres;
    for (let i = 0; i < 9; i++) m = comprar(m)!;
    expect(m.monte).toEqual(tres.monte);
    expect(m.descarte).toEqual([]);
    expect(comprar(mesa({}))).toBeNull();
  });

  it('nas colunas, desce alternando as cores; no vazio, só rei', () => {
    const m = mesa({ colunas: [aberta(carta(COPAS, 8)), aberta(carta(PAUS, 7)), aberta(carta(OUROS, 7)), aberta(carta(ESPADAS, 13))] });
    expect(podeMover(m, carta(PAUS, 7), { tipo: 'coluna', n: 0 })).toBe(true);
    expect(podeMover(m, carta(OUROS, 7), { tipo: 'coluna', n: 0 })).toBe(false);
    expect(podeMover(m, carta(COPAS, 8), { tipo: 'coluna', n: 1 })).toBe(false);
    expect(podeMover(m, carta(PAUS, 7), { tipo: 'coluna', n: 5 })).toBe(false);
    expect(podeMover(m, carta(ESPADAS, 13), { tipo: 'coluna', n: 5 })).toBe(true);
  });

  it('leva o grupo junto e vira a carta que ficou na ponta', () => {
    const m = mesa({ colunas: [{ cartas: [carta(COPAS, 2), carta(ESPADAS, 9), carta(OUROS, 8)], fechadas: 1 }, aberta(carta(COPAS, 10))] });
    expect(grupoDa(m, carta(COPAS, 2))).toEqual([]);
    const depois = mover(m, carta(ESPADAS, 9), { tipo: 'coluna', n: 1 })!;
    expect(depois.colunas[0]).toEqual(aberta(carta(COPAS, 2)));
    expect(depois.colunas[1].cartas).toEqual([carta(COPAS, 10), carta(ESPADAS, 9), carta(OUROS, 8)]);
    // A mesa de antes continua como estava: é ela que o desfazer mostra.
    expect(m.colunas[0].cartas).toHaveLength(3);
  });

  it('a base sobe do ás, uma carta por vez, e a carta pode voltar dela', () => {
    const m = mesa({ descarte: [carta(PAUS, 1)], colunas: [aberta(carta(COPAS, 3), carta(PAUS, 2)), aberta(carta(OUROS, 3))] });
    expect(podeMover(m, carta(PAUS, 2), { tipo: 'base', n: 2 })).toBe(false);
    const um = mover(m, carta(PAUS, 1), { tipo: 'base', n: 2 })!;
    const dois = mover(um, carta(PAUS, 2), { tipo: 'base', n: 2 })!;
    expect(dois.bases[2]).toEqual([carta(PAUS, 1), carta(PAUS, 2)]);
    expect(mover(dois, carta(PAUS, 2), { tipo: 'coluna', n: 1 })!.bases[2]).toEqual([carta(PAUS, 1)]);
  });

  it('o toque prefere a base e não passeia com o rei entre colunas vazias', () => {
    const m = mesa({ colunas: [aberta(carta(ESPADAS, 1)), aberta(carta(COPAS, 2)), aberta(carta(COPAS, 13))] });
    expect(melhorDestino(m, carta(ESPADAS, 1))).toEqual({ tipo: 'base', n: 3 });
    expect(melhorDestino(m, carta(COPAS, 13))).toBeNull();
  });

  it('a dica acha a carta escondida no monte e avisa quando não há saída', () => {
    const colunas = [aberta(carta(COPAS, 5))];
    expect(dica(mesa({ colunas, monte: [carta(PAUS, 4), carta(OUROS, 9)] }))).toEqual({ tipo: 'comprar' });
    expect(dica(mesa({ colunas, monte: [carta(PAUS, 9), carta(OUROS, 9)] }))).toBeNull();
    // Comprando de três, a do meio nunca fica na ponta.
    expect(dica(mesa({ colunas, compra: 3, monte: [carta(PAUS, 9), carta(PAUS, 4), carta(OUROS, 9)] }))).toBeNull();
  });

  it('com tudo aberto, termina sozinho e sempre ganha', () => {
    let terminadas = 0;
    for (let vez = 0; vez < 200; vez++) {
      let m = darCartas(1);
      for (let i = 0; i < 400 && !podeTerminar(m) && !ganhou(m); i++) {
        const d = dica(m);
        if (!d) break;
        m = (d.tipo === 'comprar' ? comprar(m) : mover(m, d.carta, d.destino))!;
        expect(mesaValida(m)).toBe(true);
      }
      if (!podeTerminar(m)) continue;
      for (let i = 0; i < 2000 && !ganhou(m); i++) m = passoFinal(m)!;
      expect(ganhou(m)).toBe(true);
      terminadas++;
    }
    expect(terminadas).toBeGreaterThan(10);
  });

  it('recusa mesa guardada que veio quebrada', () => {
    const m = darCartas(1);
    expect(mesaValida(null)).toBe(false);
    expect(mesaValida({ ...m, monte: m.monte.slice(1) })).toBe(false);
    expect(mesaValida({ ...m, monte: [...m.monte.slice(1), m.monte[1]] })).toBe(false);
  });
});
