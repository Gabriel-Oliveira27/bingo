import { describe, expect, it } from 'vitest';
import { numerosQueFecham } from '../estatisticas';
import { etapaDoEvento, nomeDaTecla, problemaNaTecla } from '../jogo';
import type { Premio } from '../premios';

describe('teclas do telão', () => {
  it('aceita as comuns e as do passador de slides', () => {
    for (const t of ['Space', 'Enter', 'PageDown', 'KeyA', 'Digit3', 'Numpad0', 'ArrowRight', 'F2']) expect(problemaNaTecla(t)).toBeNull();
  });
  it('recusa as que têm outro uso, modificadores e lixo', () => {
    for (const t of ['Escape', 'Tab', 'KeyR', 'F5', 'F11', 'ShiftLeft', 'ControlLeft', '', '<script>', null, 5])
      expect(problemaNaTecla(t)).toBeTruthy();
  });
  it('dá nomes legíveis', () => {
    expect(nomeDaTecla('Space')).toBe('Espaço');
    expect(nomeDaTecla('KeyQ')).toBe('Q');
    expect(nomeDaTecla('Digit7')).toBe('7');
  });
});

describe('etapa do evento', () => {
  const base = { encerrado: false, inscricoesAbertas: false, rodada: 1, bolas: 0, cartelas: 0 };
  it('vai de não iniciado a encerrado', () => {
    expect(etapaDoEvento(base)).toBe('nao-iniciado');
    expect(etapaDoEvento({ ...base, inscricoesAbertas: true })).toBe('distribuindo');
    expect(etapaDoEvento({ ...base, cartelas: 12 })).toBe('pronto');
    expect(etapaDoEvento({ ...base, cartelas: 12, bolas: 3, inscricoesAbertas: true })).toBe('sorteando');
    expect(etapaDoEvento({ ...base, rodada: 2 })).toBe('pronto');
    expect(etapaDoEvento({ ...base, encerrado: true, bolas: 9 })).toBe('encerrado');
  });
});

describe('números que fecham BINGO na próxima bola', () => {
  // Cartela com 1..25 em ordem de linha e o centro livre.
  const numeros = Array.from({ length: 25 }, (_, i) => (i === 12 ? 0 : i + 1));
  const fecham = (cartelas: { numeros: number[] }[], bolas: number[], premios: Premio[]) =>
    numerosQueFecham(
      cartelas,
      new Set(bolas),
      premios.map((premio) => ({ premio, bola: null, ganhador: null })),
    );
  it('conta linha e coluna da mesma cartela e ignora quem já ganhou', () => {
    // Linha 1 sem o 5 e coluna 1 sem o 21.
    const bolas = [1, 2, 3, 4, 6, 11, 16];
    expect(fecham([{ numeros }], bolas, ['linha', 'coluna'])).toEqual([
      { numero: 5, cartelas: 1 },
      { numero: 21, cartelas: 1 },
    ]);
    expect(fecham([{ numeros }, { numeros }], bolas, ['linha'])).toEqual([{ numero: 5, cartelas: 2 }]);
    // Com a linha já fechada, só o número da coluna ainda dá prêmio.
    expect(fecham([{ numeros }], [...bolas, 5], ['linha'])).toEqual([]);
    expect(fecham([{ numeros }], [...bolas, 5], ['linha', 'coluna'])).toEqual([{ numero: 21, cartelas: 1 }]);
  });
  it('a linha do meio usa o centro livre', () => {
    expect(fecham([{ numeros }], [11, 12, 14], ['linha'])).toEqual([{ numero: 15, cartelas: 1 }]);
  });
});
