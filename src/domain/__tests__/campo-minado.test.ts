import { describe, expect, it } from 'vitest';
import { abrir, abrirEmVolta, alternarBandeira, faltamMarcar, FORMATOS, NIVEIS, novoCampo, progresso, vizinhas, type Campo } from '../jogos/campo-minado';

/** Campo 3x3 com um enfeite no canto de baixo à direita (casa 8). */
function pequeno(): Campo {
  const base = novoCampo({ colunas: 3, linhas: 3, enfeites: 1 });
  const comEnfeite = base.casas.map((_, i) => i === 8);
  const emVolta = base.casas.map((_, i) => vizinhas(base, i).filter((v) => comEnfeite[v]).length);
  return { ...base, comEnfeite, emVolta, situacao: 'jogando' };
}

describe('campo minado', () => {
  for (const nivel of NIVEIS)
    for (const [jeito, formato] of Object.entries(FORMATOS[nivel]))
      it(`${nivel} ${jeito}: a primeira casa abre um espaço e nunca quebra`, () => {
        for (let vez = 0; vez < 40; vez++) {
          const primeira = Math.floor(Math.random() * formato.colunas * formato.linhas);
          const c = abrir(novoCampo(formato), primeira);
          expect(c.situacao).not.toBe('perdeu');
          expect(c.emVolta[primeira]).toBe(0);
          expect(c.comEnfeite.filter(Boolean)).toHaveLength(formato.enfeites);
          for (const v of vizinhas(c, primeira)) expect(c.casas[v]).toBe('aberta');
        }
      });

  it('conta vizinhas sem dar a volta pela borda', () => {
    const f = { colunas: 4, linhas: 3, enfeites: 0 };
    expect(vizinhas(f, 3).sort((a, b) => a - b)).toEqual([2, 6, 7]);
    expect(vizinhas(f, 5)).toHaveLength(8);
  });

  it('espalha até os números e ganha quando só sobra enfeite', () => {
    const c = abrir(pequeno(), 0);
    expect(c.situacao).toBe('ganhou');
    expect(c.casas[8]).toBe('neve');
    expect(c.casas.filter((x) => x === 'aberta')).toHaveLength(8);
  });

  it('perde ao abrir um enfeite, e depois nada mais muda', () => {
    const c = abrir(pequeno(), 8);
    expect(c).toMatchObject({ situacao: 'perdeu', quebrou: 8 });
    expect(abrir(c, 0)).toBe(c);
    expect(alternarBandeira(c, 0)).toBe(c);
  });

  it('conta até onde a partida foi: a casa que quebrou e a bandeira errada não entram', () => {
    expect(progresso(novoCampo(FORMATOS.facil.deitado))).toEqual({ limpas: 0, total: 71, achados: 0 });
    const c = alternarBandeira(abrir(alternarBandeira(pequeno(), 8), 4), 0);
    expect(progresso(c)).toEqual({ limpas: 1, total: 8, achados: 1 });
    expect(progresso(abrir(abrir(pequeno(), 4), 8))).toEqual({ limpas: 1, total: 8, achados: 0 });
  });

  it('casa com bandeira não abre, e o contador acompanha', () => {
    const c = alternarBandeira(pequeno(), 8);
    expect(abrir(c, 8)).toBe(c);
    expect(faltamMarcar(c)).toBe(0);
    expect(faltamMarcar(alternarBandeira(c, 8))).toBe(1);
  });

  it('a abertura não passa por cima de bandeira', () => {
    const c = abrir(alternarBandeira(pequeno(), 1), 0);
    expect(c.casas[1]).toBe('bandeira');
    expect(c.situacao).toBe('jogando');
  });

  it('abre em volta só com as bandeiras na conta, e quebra se a bandeira está errada', () => {
    const c = abrir(pequeno(), 4);
    expect(abrirEmVolta(c, 4)).toBe(c);
    expect(abrirEmVolta(alternarBandeira(c, 8), 4).situacao).toBe('ganhou');
    expect(abrirEmVolta(alternarBandeira(c, 0), 4)).toMatchObject({ situacao: 'perdeu', quebrou: 8 });
  });
});
