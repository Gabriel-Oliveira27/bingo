import { describe, expect, it } from 'vitest';
import {
  assinaturaCartela,
  avaliarCartela,
  compararPlacar,
  gerarCartela,
  INDICE_LIVRE,
  letraDo,
  padroesValidos,
  semMarcar,
  sortearNumero,
  totalValido,
} from '../bingo';
import { calcularEstatisticas } from '../estatisticas';

// Primeira cartela da página 1 do PDF, em ordem de linha.
const CARTELA_PDF = [2, 15, 22, 31, 41, 5, 17, 28, 32, 43, 6, 18, 0, 33, 46, 8, 19, 29, 39, 48, 10, 20, 30, 40, 50];

const ordem = (nums: number[]) => new Map(nums.map((n, i) => [n, i + 1]));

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

describe('padroesValidos', () => {
  it('filtra o que não é padrão', () => {
    expect(padroesValidos(['cheia', 'xis', 'linha'])).toEqual(['linha', 'cheia']);
    expect(padroesValidos('cheia')).toEqual([]);
  });
});

describe('avaliarCartela', () => {
  it('cartela cheia só ganha com os 24 números', () => {
    const quase = CARTELA_PDF.filter((n) => n && n !== 50);
    expect(avaliarCartela(CARTELA_PDF, ordem(quase), ['cheia'])).toMatchObject({
      acertos: 23,
      faltam: 1,
      numerosFaltando: [50],
      ganhou: false,
    });
    expect(avaliarCartela(CARTELA_PDF, ordem([...quase, 7, 50]), ['cheia'])).toMatchObject({
      ganhou: true,
      ganhouNaBola: 25,
    });
  });

  it('linha deitada vale com o centro livre', () => {
    expect(avaliarCartela(CARTELA_PDF, ordem([6, 18, 33, 46]), ['linha'])).toMatchObject({
      ganhou: true,
      ganhouNaBola: 4,
      padrao: 'linha',
    });
  });

  it('coluna não conta quando só linha está valendo', () => {
    const colunaB = [2, 5, 6, 8, 10];
    expect(avaliarCartela(CARTELA_PDF, ordem(colunaB), ['linha']).ganhou).toBe(false);
    expect(avaliarCartela(CARTELA_PDF, ordem(colunaB), ['linha', 'coluna'])).toMatchObject({ ganhou: true, padrao: 'coluna' });
  });

  it('quatro cantos', () => {
    expect(avaliarCartela(CARTELA_PDF, ordem([2, 41, 10, 50]), ['cantos'])).toMatchObject({ ganhou: true, padrao: 'cantos' });
  });

  it('mostra o que falta no padrão mais adiantado', () => {
    expect(avaliarCartela(CARTELA_PDF, ordem([2, 15, 22]), ['linha', 'diagonal'])).toMatchObject({
      faltam: 2,
      numerosFaltando: [31, 41],
      ganhou: false,
    });
  });
});

describe('compararPlacar', () => {
  it('ganhador mais cedo vem primeiro, depois quem falta menos', () => {
    const lista = [
      { ganhou: false, ganhouNaBola: null, faltam: 3, acertos: 5 },
      { ganhou: true, ganhouNaBola: 30, faltam: 0, acertos: 24 },
      { ganhou: false, ganhouNaBola: null, faltam: 1, acertos: 4 },
      { ganhou: true, ganhouNaBola: 28, faltam: 0, acertos: 24 },
    ].sort(compararPlacar);
    expect(lista.map((p) => p.ganhouNaBola ?? p.faltam)).toEqual([28, 30, 1, 3]);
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

describe('calcularEstatisticas', () => {
  it('conta quem ficou na trave no momento do primeiro BINGO', () => {
    const outra = [1, 11, 21, 31, 42, 3, 12, 23, 33, 44, 4, 13, 0, 34, 45, 7, 14, 24, 35, 47, 9, 16, 25, 36, 49];
    const cartelas = [
      { id: 'a', nome: 'Ana', numeros: CARTELA_PDF, marcados: [6, 18] },
      { id: 'b', nome: 'Bia', numeros: outra, marcados: [] },
    ];
    // Ana completa a linha do meio na 4ª bola; Bia tem 4, 13, 34 e falta o 45 na linha do meio dela.
    const bolas = [6, 18, 33, 46, 4, 13, 34];
    const e = calcularEstatisticas(cartelas, bolas, ['linha'], 50);
    expect(e.momento).toBe(4);
    expect(e.distribuicao).toEqual([
      { faltam: 0, pessoas: 1 },
      { faltam: 4, pessoas: 1 },
    ]);
    expect(e.naTrave).toEqual([]);
    expect(e.bolaDeOuro).toEqual({ numero: 45, pessoas: 1 });
    expect(e.porLetra.find((l) => l.letra === 'G')?.bolas).toBe(2);
    expect(e.atencao).toBe(0.25); // Ana marcou 2 de 4, Bia 0 de 3
  });
});
