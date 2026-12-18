import { describe, expect, it } from 'vitest';
import {
  assinaturaCartela,
  centroLivre,
  ehCentro,
  gerarCartela,
  INDICE_LIVRE,
  lerCentro,
  letraDo,
  nomeDoCentro,
  semMarcar,
  sortearNumero,
  totalValido,
} from '../bingo';
import { avaliarPremio } from '../premios';

// Primeira cartela da página 1 do PDF, em ordem de linha.
const CARTELA_PDF = [2, 15, 22, 31, 41, 5, 17, 28, 32, 43, 6, 18, 0, 33, 46, 8, 19, 29, 39, 48, 10, 20, 30, 40, 50];

describe('gerarCartela', () => {
  for (const total of [50, 75, 100]) {
    it(`segue as regras do PDF com ${total} bolas`, () => {
      for (let vez = 0; vez < 150; vez++) {
        const g = gerarCartela(total);
        expect(g).toHaveLength(25);
        expect(g[INDICE_LIVRE]).toBe(0);
        for (let c = 0; c < 5; c++) {
          const coluna = [0, 1, 2, 3, 4].map((l) => g[l * 5 + c]).filter(Boolean);
          expect(coluna).toEqual([...coluna].sort((a, b) => a - b));
          for (const n of coluna) expect(letraDo(n, total)).toBe('BINGO'[c]);
          expect(new Set(coluna).size).toBe(coluna.length);
        }
      }
    });
  }
});

describe('gerarCartela com número no centro', () => {
  for (const total of [50, 75, 100]) {
    it(`tem 25 números, 5 em cada coluna, com ${total} bolas`, () => {
      for (let vez = 0; vez < 150; vez++) {
        const g = gerarCartela(total, undefined, false);
        expect(g).toHaveLength(25);
        expect(g.every((n) => n > 0)).toBe(true);
        expect(new Set(g).size).toBe(25);
        for (let c = 0; c < 5; c++) {
          const coluna = [0, 1, 2, 3, 4].map((l) => g[l * 5 + c]);
          expect(coluna).toEqual([...coluna].sort((a, b) => a - b));
          for (const n of coluna) expect(letraDo(n, total)).toBe('BINGO'[c]);
        }
        expect(assinaturaCartela(g).split('-')).toHaveLength(25);
      }
    });
  }

  it('a linha do meio só fecha quando o número do centro sai', () => {
    const g = gerarCartela(50, undefined, false);
    const meio = g.slice(10, 15);
    const semCentro = new Map(meio.filter((n) => n !== g[INDICE_LIVRE]).map((n, i) => [n, i + 1]));
    expect(avaliarPremio(g, semCentro, 'linha')).toMatchObject({ faltam: 1, numerosFaltando: [g[INDICE_LIVRE]] });
    const todas = new Map([...semCentro, [g[INDICE_LIVRE], 5]]);
    expect(avaliarPremio(g, todas, 'linha')).toMatchObject({ faltam: 0, bola: 5 });
  });

  it('com casa livre, a mesma linha fecha com quatro números', () => {
    const g = gerarCartela(50);
    const meio = new Map(g.slice(10, 15).filter(Boolean).map((n, i) => [n, i + 1]));
    expect(avaliarPremio(g, meio, 'linha')).toMatchObject({ faltam: 0, bola: 4 });
  });
});

describe('centro da cartela', () => {
  it('aceita o símbolo, em branco, número e qualquer avatar da lista', () => {
    for (const c of ['simbolo', 'branco', 'numero', 'avatar:robo', 'avatar:bola']) expect(ehCentro(c)).toBe(true);
    for (const c of ['', 'avatar:', 'avatar:dragao', 'Simbolo', 'numero ', null, 12]) expect(ehCentro(c)).toBe(false);
  });

  it('o que está gravado e não vale vira o símbolo', () => {
    expect(lerCentro('avatar:onca')).toBe('avatar:onca');
    expect(lerCentro('avatar:dragao')).toBe('simbolo');
    expect(lerCentro(undefined)).toBe('simbolo');
  });

  it('só o número tira a casa livre', () => {
    expect(['simbolo', 'branco', 'avatar:robo'].every((c) => centroLivre(lerCentro(c)))).toBe(true);
    expect(centroLivre('numero')).toBe(false);
  });

  it('tem nome para o registro', () => {
    expect(nomeDoCentro('simbolo')).toBe('símbolo da Zenir');
    expect(nomeDoCentro('numero')).toBe('número');
    expect(nomeDoCentro('avatar:robo')).toBe('avatar (Robô)');
  });
});

describe('totalValido', () => {
  it('aceita de 50 a 100, de 5 em 5', () => {
    expect([50, 55, 75, 100].every(totalValido)).toBe(true);
    expect([45, 52, 105, 50.5].some(totalValido)).toBe(false);
  });
});

describe('letraDo', () => {
  it('separa as faixas conforme o total', () => {
    expect([1, 10, 11, 20, 21, 30, 31, 40, 41, 50].map((n) => letraDo(n, 50)).join('')).toBe('BBIINNGGOO');
    expect([15, 16, 75].map((n) => letraDo(n, 75)).join('')).toBe('BIO');
  });
});

describe('sortearNumero', () => {
  it('nunca repete e acaba em null', () => {
    const saiu: number[] = [];
    for (let i = 0; i < 75; i++) {
      const n = sortearNumero(saiu, 75)!;
      expect(n).toBeGreaterThanOrEqual(1);
      expect(n).toBeLessThanOrEqual(75);
      expect(saiu).not.toContain(n);
      saiu.push(n);
    }
    expect(sortearNumero(saiu, 75)).toBeNull();
  });
});

describe('assinaturaCartela', () => {
  it('ignora o centro e a ordem', () => {
    expect(assinaturaCartela([3, 0, 1, 2])).toBe('1-2-3');
  });
});

describe('semMarcar', () => {
  it('só conta o que saiu há mais tempo que a folga', () => {
    const liberadas = new Map([
      [2, 0],
      [15, 9_000],
      [22, 0],
    ]);
    expect(semMarcar(CARTELA_PDF, [22], liberadas, 10_000, 5_000)).toEqual([2]);
  });
});
