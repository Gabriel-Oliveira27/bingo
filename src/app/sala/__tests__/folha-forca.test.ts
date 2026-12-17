import { describe, expect, it } from 'vitest';
import { palavras } from '@/domain/jogos/palavras';
import { caberNaFolha, pedacosDe, quantasLetras, quebrar } from '../[codigo]/folha-forca';

const textos = (palavra: string, largura: number) => quebrar([...palavra], largura)?.map((linha) => linha.map((p) => palavra.slice(p.de, p.ate)).join('|')) ?? null;

describe('a palavra na folha', () => {
  it('só muda de linha no espaço ou depois do hífen', () => {
    expect(pedacosDe([...'PÔR DO SOL']).map((p) => [p.de, p.ate, p.espaco])).toEqual([
      [0, 3, true],
      [4, 6, true],
      [7, 10, false],
    ]);
    expect(textos('PÔR DO SOL', 20)).toEqual(['PÔR|DO|SOL']);
    expect(textos('PÔR DO SOL', 7)).toEqual(['PÔR|DO', 'SOL']);
    expect(textos('GUARDA-ROUPA', 8)).toEqual(['GUARDA-', 'ROUPA']);
    expect(textos('GELADEIRA', 8)).toBeNull();
  });

  it('do celular pequeno ao monitor, toda palavra da lista cabe num tamanho que dá para ler', () => {
    for (const { palavra } of palavras()) {
      const casas = [...palavra];
      for (const [largura, altura, menor] of [
        [270, 90, 14],
        [330, 130, 18],
        [420, 70, 20],
        [620, 220, 34],
      ]) {
        const { lado, linhas } = caberNaFolha(casas, largura, altura);
        expect(lado, `${palavra} em ${largura}x${altura}`).toBeGreaterThanOrEqual(menor);
        expect(linhas.flat().reduce((n, p) => n + p.ate - p.de + (p.espaco ? 1 : 0), 0)).toBe(casas.length);
      }
    }
  });

  it('conta só as letras', () => {
    expect(quantasLetras([null, 'A', '-', null, ' ', null])).toBe(4);
  });
});
