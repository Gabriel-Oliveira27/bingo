import { describe, expect, it } from 'vitest';
import { pertoDaVez } from '../[codigo]/perto-da-vez';

// Eu sou o 0; os outros, na ordem do jogo, de 1 a 9.
const OUTROS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

describe('quem aparece na mesa grande do celular', () => {
  it('quem acabou de jogar, quem joga e os dois seguintes', () => {
    expect(pertoDaVez(OUTROS, 5, 0)).toEqual([4, 5, 6, 7]);
    expect(pertoDaVez(OUTROS, 9, 0)).toEqual([8, 9, 1, 2]);
  });

  it('eu não entro na conta: na minha vez, quem jogou antes e os três depois de mim', () => {
    expect(pertoDaVez(OUTROS, 0, 0)).toEqual([9, 1, 2, 3]);
    // Logo depois de mim, quem jogou fui eu, e eu já apareço embaixo.
    expect(pertoDaVez(OUTROS, 1, 0)).toEqual([1, 2, 3, 4]);
  });

  it('quem só assiste vê a roda inteira; sem vez, os primeiros; mesa pequena, todos', () => {
    expect(pertoDaVez([0, 1, 2, 3, 4, 5], 0, null)).toEqual([5, 0, 1, 2]);
    expect(pertoDaVez(OUTROS, null, 0)).toEqual([1, 2, 3, 4]);
    expect(pertoDaVez([1, 2, 3], 2, 0)).toEqual([1, 2, 3]);
  });
});
