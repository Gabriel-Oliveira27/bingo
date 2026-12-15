import { describe, expect, it } from 'vitest';
import { AUGE_APOS, avancarFogo, FOGO_APOS, forcaDoFogo, FUMACA_APOS, semFogo, type Fogo } from '../globo-fogo';

const QUADRO = 1 / 60;
const passar = (f: Fogo, segundos: number, noMaximo = true) => {
  for (let t = 0; t < segundos; t += QUADRO) avancarFogo(f, noMaximo, QUADRO);
};
const tipos = (f: Fogo) => new Set(f.particulas.map((p) => p.tipo));

describe('fumaça e fogo do embalo máximo', () => {
  it('nada antes da hora; depois a fumaça; e só então o fogo', () => {
    const f = semFogo();
    passar(f, FUMACA_APOS - 0.1);
    expect(f.particulas).toHaveLength(0);
    passar(f, 1);
    expect(tipos(f)).toEqual(new Set(['fumaca']));
    expect(forcaDoFogo(f)).toBe(0);
    passar(f, AUGE_APOS - FUMACA_APOS);
    expect(tipos(f)).toEqual(new Set(['fumaca', 'fogo', 'fagulha']));
    expect(forcaDoFogo(f)).toBe(1);
  });

  it('segurar por muito tempo não acumula partículas, e soltar apaga tudo', () => {
    const f = semFogo();
    passar(f, 60);
    expect(f.particulas.length).toBeLessThan(500);
    passar(f, 0.5, false);
    expect(forcaDoFogo(f)).toBe(0);
    passar(f, 3, false);
    expect(f).toEqual(semFogo());
  });

  it('girar rápido sem chegar ao máximo não esquenta', () => {
    const f = semFogo();
    passar(f, FOGO_APOS * 3, false);
    expect(f).toEqual(semFogo());
  });
});
