import { describe, expect, it } from 'vitest';
import { assinaturaCartela, INDICE_LIVRE } from '../bingo';
import { cartelasAoAcaso, cenarioDeEmpate, confere, nomeDeMentira } from '../ensaio';
import { apurarPremios } from '../premios';

/** Sorteador com semente, para o teste dar sempre o mesmo. */
function comSemente(semente: number) {
  let s = semente;
  return (limite: number) => {
    s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff;
    return (s >> 8) % limite;
  };
}

/** As colunas da cartela, de cima para baixo, sem o centro livre. */
const colunas = (c: number[]) => [0, 1, 2, 3, 4].map((col) => [0, 1, 2, 3, 4].map((l) => c[l * 5 + col]).filter(Boolean));

describe('cenário de empate do ensaio', () => {
  it.each([2, 3])('qualquer bola seguinte empata %i cartelas na linha, e só elas', (juntas) => {
    const premios = ['linha', 'coluna', 'cheia'] as const;
    const cenario = cenarioDeEmpate({ juntas, premios: [...premios], sortear: comSemente(7 + juntas) });
    expect(cenario.bolas).toHaveLength(25);
    expect(cenario.empates.size).toBe(25);
    expect(cenario.cartelas).toHaveLength(25 * juntas);
    expect(confere(cenario, [...premios])).toBe(true);

    // Conferido de novo à mão, com uma bola qualquer.
    const [x, grupo] = [...cenario.empates][3];
    const lista = cenario.cartelas.map((numeros, i) => ({ id: String(i), numeros, desde: 0 }));
    const linha = apurarPremios(lista, new Map([...cenario.bolas, x].map((n, i) => [n, i + 1])), [...premios])[0];
    expect(linha).toMatchObject({ premio: 'linha', bola: 26, ganhador: null });
    expect(linha.empatados.sort()).toEqual(grupo.map(String).sort());
  });

  it('monta cartelas como as do jogo: todas diferentes, colunas em ordem e na faixa da letra, centro livre', () => {
    const { cartelas } = cenarioDeEmpate({ sortear: comSemente(42) });
    expect(new Set(cartelas.map(assinaturaCartela)).size).toBe(cartelas.length);
    for (const c of cartelas) {
      expect(c[INDICE_LIVRE]).toBe(0);
      colunas(c).forEach((col, i) => {
        expect(col).toEqual([...col].sort((a, b) => a - b));
        expect(col.every((n) => n > i * 10 && n <= (i + 1) * 10)).toBe(true);
      });
    }
  });

  it('só monta empate na linha', () => {
    expect(() => cenarioDeEmpate({ premios: ['cheia'] })).toThrow(/linha/);
  });
});

describe('cartelas e nomes de mentira', () => {
  it('cartelas ao acaso não se repetem', () => {
    const lista = cartelasAoAcaso(300);
    expect(new Set(lista.map(assinaturaCartela)).size).toBe(300);
  });

  it('nomes não se repetem', () => {
    const nomes = Array.from({ length: 700 }, (_, i) => nomeDeMentira(i));
    expect(new Set(nomes).size).toBe(700);
  });
});
