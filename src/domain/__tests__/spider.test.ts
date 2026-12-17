import { describe, expect, it } from 'vitest';
import { indiceNaipe, valorDe } from '../jogos/baralho';
import { cartaDe, darSpider, DIFICULDADES, dica, distribuir, faltaEncher, ganhou, grupoDa, melhorDestino, mesaValida, mover, podeMover, type MesaSpider } from '../jogos/spider';

/** Com quatro naipes, a ficha é naipe × 13 + valor − 1 (a segunda cópia fica 52 adiante). */
const COPAS = 0;
const PAUS = 26;
const carta = (naipe: number, valor: number) => naipe + valor - 1;
const fila = (naipe: number, de: number, ate: number) => Array.from({ length: de - ate + 1 }, (_, i) => carta(naipe, de - i));

function mesa(colunas: { cartas: number[]; fechadas?: number }[], resto: Partial<MesaSpider> = {}): MesaSpider {
  return {
    naipes: 4,
    monte: [],
    prontas: [],
    jogadas: 0,
    ...resto,
    colunas: Array.from({ length: 10 }, (_, i) => ({ cartas: colunas[i]?.cartas ?? [], fechadas: colunas[i]?.fechadas ?? 0 })),
  };
}

/** Sorteio que sempre dá no mesmo, para uma partida poder ser repetida. */
function comSemente(semente: number) {
  return (limite: number) => {
    semente = (semente * 48271) % 2147483647;
    return semente % limite;
  };
}

describe('spider', () => {
  it('dá 54 cartas em dez colunas, só a ponta aberta, e 50 no monte', () => {
    for (const naipes of DIFICULDADES) {
      const m = darSpider(naipes);
      expect(m.colunas.map((c) => c.cartas.length)).toEqual([6, 6, 6, 6, 5, 5, 5, 5, 5, 5]);
      expect(m.colunas.every((c) => c.fechadas === c.cartas.length - 1)).toBe(true);
      expect(m.monte).toHaveLength(50);
      expect(mesaValida(m)).toBe(true);
    }
  });

  it('cada dificuldade usa a quantidade certa de naipes, com oito sequências completas', () => {
    for (const naipes of DIFICULDADES) {
      const cartas = Array.from({ length: 104 }, (_, f) => cartaDe(f, naipes));
      expect(new Set(cartas.map(indiceNaipe)).size).toBe(naipes);
      for (let v = 1; v <= 13; v++) expect(cartas.filter((c) => valorDe(c) === v)).toHaveLength(8);
    }
  });

  it('aceita qualquer naipe, mas só cartas do mesmo naipe andam juntas', () => {
    const m = mesa([{ cartas: [carta(COPAS, 9), carta(COPAS, 8), carta(PAUS, 7)] }, { cartas: [carta(PAUS, 8)] }, { cartas: [carta(PAUS, 9)] }]);
    expect(grupoDa(m, carta(COPAS, 8))).toEqual([]);
    expect(grupoDa(m, carta(PAUS, 7))).toEqual([carta(PAUS, 7)]);
    const depois = mover(m, carta(PAUS, 7), 1)!;
    expect(depois.colunas[1].cartas).toEqual([carta(PAUS, 8), carta(PAUS, 7)]);
    // Agora o 9 e o 8 de copas andam juntos, e o grupo de paus cabe no 9 de paus.
    expect(grupoDa(depois, carta(COPAS, 9))).toHaveLength(2);
    expect(podeMover(depois, carta(PAUS, 8), 2)).toBe(true);
    expect(podeMover(depois, carta(PAUS, 8), 0)).toBe(false);
  });

  it('a sequência do rei ao ás sai da mesa e vira a carta de baixo', () => {
    const m = mesa([{ cartas: [carta(PAUS, 4), ...fila(COPAS, 13, 2)], fechadas: 1 }, { cartas: [carta(PAUS, 5), carta(COPAS, 1)] }]);
    const depois = mover(m, carta(COPAS, 1), 0)!;
    expect(depois.prontas).toEqual([fila(COPAS, 13, 1)]);
    expect(depois.colunas[0]).toEqual({ cartas: [carta(PAUS, 4)], fechadas: 0 });
    expect(m.prontas).toHaveLength(0);
    // A tela mostra a sequência inteira na coluna antes de ela sair.
    const antes = mover(m, carta(COPAS, 1), 0, false)!;
    expect(antes.prontas).toHaveLength(0);
    expect(antes.colunas[0].cartas).toEqual([carta(PAUS, 4), ...fila(COPAS, 13, 1)]);
    expect(antes.jogadas).toBe(depois.jogadas);
  });

  it('o monte dá uma carta para cada coluna e não sai com coluna vazia', () => {
    const m = darSpider(1);
    const depois = distribuir(m)!;
    expect(depois.monte).toHaveLength(40);
    expect(depois.colunas.map((c) => c.cartas.length)).toEqual([7, 7, 7, 7, 6, 6, 6, 6, 6, 6]);
    expect(mesaValida(depois)).toBe(true);

    const comVaga = { ...m, colunas: m.colunas.map((c, i) => (i === 3 ? { cartas: [], fechadas: 0 } : c)) };
    expect(faltaEncher(comVaga)).toBe(true);
    expect(distribuir(comVaga)).toBeNull();
  });

  it('com menos cartas que colunas, o monte sai mesmo com vagas', () => {
    const m = mesa([{ cartas: fila(COPAS, 5, 3) }], { monte: fila(PAUS, 10, 1) });
    expect(faltaEncher(m)).toBe(false);
    expect(distribuir(m)).not.toBeNull();
  });

  it('o toque prefere o mesmo naipe, e uma coluna inteira não troca de vaga', () => {
    const m = mesa([{ cartas: [carta(COPAS, 6)] }, { cartas: [carta(PAUS, 7)] }, { cartas: [carta(COPAS, 7)] }]);
    expect(melhorDestino(m, carta(COPAS, 6))).toBe(2);
    expect(melhorDestino(m, carta(COPAS, 7))).toBeNull();
  });

  it('a dica junta o naipe antes de qualquer coisa, depois vira cartas, depois distribui', () => {
    const junta = mesa([{ cartas: [carta(PAUS, 2), carta(COPAS, 6)], fechadas: 1 }, { cartas: [carta(PAUS, 7)] }, { cartas: [carta(COPAS, 7)] }]);
    expect(dica(junta)).toEqual({ tipo: 'mover', carta: carta(COPAS, 6), para: 2 });
    // Dez colunas cheias e nada encaixa: só o monte.
    const parada = mesa(
      Array.from({ length: 10 }, (_, i) => ({ cartas: [carta(i < 5 ? COPAS : PAUS, 2 * (i % 5) + 2)] })),
      { monte: Array.from({ length: 10 }, (_, i) => 52 + i) },
    );
    expect(dica(parada)).toEqual({ tipo: 'distribuir' });
    expect(dica({ ...parada, monte: [] })).toBeNull();
  });

  it('seguir as dicas nunca quebra a mesa e sempre encontra o fim', () => {
    let vitorias = 0;
    for (let partida = 0; partida < 12; partida++) {
      let m = darSpider(1, comSemente(partida + 1));
      for (let i = 0; i < 500 && !ganhou(m); i++) {
        const d = dica(m);
        if (!d) break;
        const nova = d.tipo === 'distribuir' ? distribuir(m) : mover(m, d.carta, d.para);
        if (!nova || !mesaValida(nova)) throw new Error(`a dica quebrou a mesa: ${JSON.stringify(d)}`);
        m = nova;
      }
      if (ganhou(m)) vitorias++;
    }
    // Só para saber que dá para ganhar: com um naipe, seguir as dicas às cegas já vence algumas.
    expect(vitorias).toBeGreaterThan(0);
  }, 30_000);

  it('recusa uma mesa guardada quebrada', () => {
    const m = darSpider(2);
    for (const x of [null, {}, { ...m, naipes: 3 }, { ...m, monte: m.monte.slice(1) }, { ...m, prontas: [[1, 2, 3]] }, { ...m, colunas: m.colunas.slice(1) }])
      expect(mesaValida(x)).toBe(false);
  });
});
