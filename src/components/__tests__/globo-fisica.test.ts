import { describe, expect, it } from 'vitest';
import { ARRASTE_MAX, assentar, empilhar, GIRO, GIRO_EMBALO, GIRO_PARADO, PAREDE, passo, PASSO, planejarGiro, raioDaBola, sorteCom } from '../globo-fisica';

const numeros = (total: number) => Array.from({ length: total }, (_, i) => i + 1);

describe('globo segurado no embalo', () => {
  it.each([50, 100])('%i bolas no embalo máximo: nenhuma sai da gaiola e elas não grudam na parede', (total) => {
    const r = raioDaBola(total);
    const bolas = empilhar(numeros(total), r);
    const sorte = sorteCom(7);
    assentar(bolas, r, 0.5);
    let contraAGaiola = 0;
    const n = Math.round(4 / PASSO);
    for (let i = 0; i < n; i++) {
      passo(bolas, r, GIRO_EMBALO, PASSO, sorte);
      for (const b of bolas) {
        expect(Math.hypot(b.x, b.y, b.z)).toBeLessThanOrEqual(PAREDE - r + 1e-9);
        if (i >= n / 2) contraAGaiola += Math.hypot(b.vx, b.vy + ARRASTE_MAX * b.z, b.vz - ARRASTE_MAX * b.y);
      }
    }
    expect(contraAGaiola / (n / 2) / total).toBeGreaterThan(0.6);
  });
});

describe('planejarGiro', () => {
  const casos = [GIRO_PARADO, 2, GIRO_EMBALO].flatMap((w0) => [2, 3, 10].flatMap((s) => Object.values(GIRO).map((v) => [w0, s, v] as const)));

  it.each(casos)('a partir de %f rad/s, em %i s, a %f rad/s: sem tranco, e para com uma boca para baixo', (w0, segundos, velocidade) => {
    const ang0 = 1.234;
    const plano = planejarGiro(segundos, ang0, w0, velocidade, sorteCom(3));
    expect(plano.em(0).w).toBeCloseTo(w0, 5);
    expect(plano.em(0).ang).toBeCloseTo(ang0, 5);
    const quadro = 1 / 60;
    for (let t = 0; t < segundos; t += quadro) {
      const [a, b] = [plano.em(t), plano.em(t + quadro)];
      expect(Math.abs(b.w - a.w)).toBeLessThan(0.45);
      expect(b.ang).toBeGreaterThanOrEqual(a.ang - 1e-9); // nunca volta para trás
      expect(b.ang - a.ang).toBeLessThan((GIRO_EMBALO + 1) * quadro);
    }
    const fim = plano.em(segundos);
    expect(fim.w).toBe(0);
    expect(Math.abs(Math.sin(fim.ang))).toBeLessThan(1e-9);
  });
});
