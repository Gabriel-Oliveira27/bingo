import { describe, expect, it } from 'vitest';
import { casaValida, DIRECOES, empurrar, novaCasa, PRODUTOS, temJogada, type Casa, type Direcao } from '../jogos/casa-cheia';

/** Monta a casa a partir dos níveis em ordem de linha (0 = vazio). */
function casa(niveis: number[]): Casa {
  const pecas = niveis.flatMap((nivel, lugar) => (nivel ? [{ id: lugar + 1, nivel, lugar }] : []));
  return { pecas, juntadas: [], pontos: 0, jogadas: 0, proximoId: 17 };
}

/** Os níveis depois da jogada, sem a peça que foi sorteada. */
function niveis(c: Casa | null) {
  const saida = Array.from({ length: 16 }, () => 0);
  for (const p of c?.pecas ?? []) if (p.nova !== 'sorteada') saida[p.lugar] = p.nivel;
  return saida;
}

const VAZIAS = Array.from({ length: 12 }, () => 0);

describe('casa cheia', () => {
  it('começa com duas peças', () => {
    const c = novaCasa();
    expect(c.pecas).toHaveLength(2);
    expect(casaValida(c)).toBe(true);
  });

  it('junta os iguais uma vez só por jogada, a partir da parede', () => {
    expect(niveis(empurrar(casa([1, 1, 1, 1, ...VAZIAS]), 'esquerda')).slice(0, 4)).toEqual([2, 2, 0, 0]);
    expect(niveis(empurrar(casa([1, 1, 1, 0, ...VAZIAS]), 'esquerda')).slice(0, 4)).toEqual([2, 1, 0, 0]);
    expect(niveis(empurrar(casa([1, 1, 1, 0, ...VAZIAS]), 'direita')).slice(0, 4)).toEqual([0, 0, 1, 2]);
    expect(niveis(empurrar(casa([1, 1, 2, 0, ...VAZIAS]), 'esquerda')).slice(0, 4)).toEqual([2, 2, 0, 0]);
  });

  it('anda nas quatro direções', () => {
    const c = casa([0, 0, 0, 0, 0, 3, 0, 0, 0, 0, 0, 0, 0, 3, 0, 0]);
    const onde = (d: Direcao) => niveis(empurrar(c, d)).indexOf(4);
    expect(onde('cima')).toBe(1);
    expect(onde('baixo')).toBe(13);
    expect(niveis(empurrar(c, 'esquerda'))[4]).toBe(3);
    expect(niveis(empurrar(c, 'direita'))[15]).toBe(3);
  });

  it('soma os pontos e guarda as duas que se juntaram, para a animação', () => {
    const c = empurrar(casa([4, 0, 0, 4, ...VAZIAS]), 'esquerda')!;
    expect(c.pontos).toBe(32);
    expect(c.juntadas.map((p) => [p.id, p.lugar])).toEqual([
      [1, 0],
      [4, 0],
    ]);
    expect(casaValida(c)).toBe(true);
  });

  it('jogada que não mexe nada não conta', () => {
    expect(empurrar(casa([1, 2, 1, 2, ...VAZIAS]), 'esquerda')).toBeNull();
    expect(empurrar(casa([1, 2, 1, 2, ...VAZIAS]), 'cima')).toBeNull();
  });

  it('duas lojas não se juntam', () => {
    expect(empurrar(casa([PRODUTOS.length, PRODUTOS.length, 0, 0, ...VAZIAS]), 'esquerda')).toBeNull();
  });

  it('sabe quando acabou', () => {
    const xadrez = [1, 2, 1, 2, 2, 1, 2, 1, 1, 2, 1, 2, 2, 1, 2, 1];
    expect(temJogada(casa(xadrez))).toBe(false);
    expect(temJogada(casa([...xadrez.slice(0, 15), 2]))).toBe(true);
    // Os dois 3 são seguidos na conta, mas estão em linhas diferentes.
    expect(temJogada(casa([1, 2, 1, 3, 3, 1, 2, 1, 1, 2, 1, 2, 2, 1, 2, 1]))).toBe(false);
  });

  it('uma partida inteira mantém a casa válida', () => {
    let c = novaCasa();
    while (temJogada(c)) {
      const nova = DIRECOES.map((d) => empurrar(c, d)).find(Boolean);
      expect(nova).toBeTruthy();
      c = nova!;
      expect(casaValida(c)).toBe(true);
    }
  });
});
