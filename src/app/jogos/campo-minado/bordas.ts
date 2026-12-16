import type { Campo } from '@/domain/jogos/campo-minado';

/**
 * A areia é uma camada só: em cada casa coberta, os cantos que arredondam porque ela acaba ali (no sentido do relógio, a
 * partir do alto à esquerda: '1' arredonda) e se a beira de baixo aparece.
 */
export function bordas(campo: Campo, i: number) {
  const c = i % campo.colunas;
  const l = Math.floor(i / campo.colunas);
  const coberta = (x: number, y: number) => x >= 0 && y >= 0 && x < campo.colunas && y < campo.linhas && campo.casas[y * campo.colunas + x] !== 'aberta';
  const [cima, direita, baixo, esquerda] = [coberta(c, l - 1), coberta(c + 1, l), coberta(c, l + 1), coberta(c - 1, l)];
  return { cantos: `${+(!cima && !esquerda)}${+(!cima && !direita)}${+(!baixo && !direita)}${+(!baixo && !esquerda)}`, beira: !baixo, clara: (c + l) % 2 === 0 };
}

/** Os cantos em CSS: o raio vem de --raio, em .casinha. */
export const raioDe = (cantos: string) => [...cantos].map((c) => (c === '1' ? 'var(--raio)' : '0')).join(' ');
