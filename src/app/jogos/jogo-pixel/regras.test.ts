import { describe, expect, it } from 'vitest';
import { efeitos, escolher, lerOperacao, MELHORIAS, novaOperacao, sortearOferta, VIDAS } from './campanha';
import type { Conquista } from './conteudo';
import { contarBits, descrever, nivel, novidades, totalColetaveis, trofeus, valores, type Progresso } from './progresso';
import { acaoDa, lerTeclas, nomeDaTecla, podeUsar, teclasPadrao, trocarTecla } from './teclas';

describe('teclas', () => {
  it('lê o padrão e conserta o que veio estragado', () => {
    expect(lerTeclas(null)).toEqual(teclasPadrao());
    const t = lerTeclas({ subir: ['KeyI', null], descer: ['Enter', 'KeyK'], pausar: 'x' });
    expect(t.subir).toEqual(['KeyI', null]);
    expect(t.descer).toEqual(teclasPadrao().descer);
    expect(t.pausar).toEqual(teclasPadrao().pausar);
  });

  it('acha a ação pelo código', () => {
    const t = teclasPadrao();
    expect(acaoDa(t, 'KeyW')).toBe('subir');
    expect(acaoDa(t, 'Escape')).toBe('pausar');
    expect(acaoDa(t, 'KeyZ')).toBeNull();
  });

  it('troca de lugar quando a tecla já era de outra ação', () => {
    const t = trocarTecla(teclasPadrao(), 'subir', 1, 'KeyS');
    expect(t.subir).toEqual(['ArrowUp', 'KeyS']);
    expect(t.descer).toEqual(['ArrowDown', 'KeyW']);
    expect(acaoDa(t, 'KeyS')).toBe('subir');
  });

  it('limpa, mas nunca deixa uma ação sem tecla', () => {
    const t = trocarTecla(teclasPadrao(), 'pausar', 1, null);
    expect(t.pausar).toEqual(['KeyP', null]);
    expect(trocarTecla(t, 'pausar', 0, null)).toBe(t);
  });

  it('recusa Enter, Tab e modificadores', () => {
    for (const c of ['Enter', 'Tab', 'ControlLeft', 'AltRight', 'MetaLeft', 'F5', 'Backspace']) expect(podeUsar(c)).toBe(false);
    expect(trocarTecla(teclasPadrao(), 'subir', 0, 'Enter')).toEqual(teclasPadrao());
  });

  it('dá nome às teclas com as letras do jogo', () => {
    expect(nomeDaTecla('KeyQ')).toBe('Q');
    expect(nomeDaTecla('Digit7')).toBe('7');
    expect(nomeDaTecla('Numpad8')).toBe('NUM 8');
    expect(nomeDaTecla('ArrowLeft')).toBe('SETA ESQ.');
    expect(nomeDaTecla(null)).toBe('-');
    for (const c of ['Space', 'Semicolon', 'BracketLeft', 'IntlBackslash', 'Quote']) expect(nomeDaTecla(c)).toMatch(/^[A-ZÀ-Ü0-9 .,'/+%-]+$/);
  });
});

const CONQ: Conquista[] = [
  { chave: 'salva', nome: 'SALVA', descricao: 'Resgate {n} pessoas', metrica: 'resgatados', niveis: [10, 50, 100] },
  { chave: 'voo', nome: 'VOO', descricao: 'Voe {n} minutos', metrica: 'minutosVoo', niveis: [1, 5, 10] },
  { chave: 'est', nome: 'EST', descricao: 'Ganhe {n} estrelas', metrica: 'estrelas', niveis: [3, 6, 9] },
];
const FASES = [{ chave: 'a', coletaveis: [1, 2] }, { chave: 'b' }, { chave: 'c', coletaveis: [1, 2, 3] }];
const prog = (p: Partial<Progresso>): Progresso => ({ stats: {}, fases: FASES, notas: {}, achadas: {}, ...p });

describe('progresso', () => {
  it('conta bits e estrelas escondidas', () => {
    expect(contarBits(0b1011)).toBe(3);
    expect(totalColetaveis(FASES)).toBe(5);
    // O bit 3 de "a" é de uma estrela que não existe mais: não conta.
    expect(valores(prog({ achadas: { a: 0b1001, c: 0b111 } })).coletaveis).toBe(4);
  });

  it('tira capítulos, estrelas e perfeitas das notas', () => {
    const v = valores(prog({ notas: { a: { e: 3 }, c: { e: 2 } }, stats: { segundosVoo: 125, resgatados: 7.6 } }));
    expect(v).toMatchObject({ capitulos: 2, estrelas: 5, perfeitas: 1, minutosVoo: 2, resgatados: 7 });
  });

  it('dá o nível e descreve o próximo', () => {
    expect(nivel(CONQ[0], 9)).toBe(0);
    expect(nivel(CONQ[0], 10)).toBe(1);
    expect(nivel(CONQ[0], 99)).toBe(2);
    expect(nivel(CONQ[0], 1000)).toBe(3);
    expect(descrever(CONQ[0], 12)).toBe('Resgate 50 pessoas');
    expect(descrever(CONQ[0], 500)).toBe('Resgate 100 pessoas');
  });

  it('dá os troféus', () => {
    const tudo = prog({
      notas: { a: { e: 3 }, b: { e: 3 }, c: { e: 3 } },
      achadas: { a: 3, c: 7 },
      stats: { campanhas: 1, arcadeMapas: 6, resgatados: 100, segundosVoo: 600 },
    });
    expect([...trofeus(tudo, CONQ)].sort()).toEqual(['arcade', 'campanha', 'coletaveis', 'estrelas', 'historia', 'platina']);
    expect(trofeus(prog({ notas: { a: { e: 1 } } }), CONQ).size).toBe(0);
  });

  it('avisa só do que subiu desde a última vez', () => {
    const p = prog({ stats: { resgatados: 60 } });
    expect(novidades(p, CONQ, {}, []).subiram.map((s) => [s.c.chave, s.n])).toEqual([['salva', 2]]);
    expect(novidades(p, CONQ, { salva: 2 }, []).subiram).toEqual([]);
  });
});

describe('campanha', () => {
  it('sorteia três diferentes, sem as que chegaram no máximo', () => {
    const tem = { guincho: 2, reserva: 2, escudo: 2 };
    for (let i = 0; i < 50; i++) {
      const o = sortearOferta(tem);
      expect(new Set(o).size).toBe(3);
      expect(o.some((m) => ['guincho', 'reserva', 'escudo'].includes(m))).toBe(false);
    }
    const cheio = Object.fromEntries(Object.entries(MELHORIAS).map(([m, { maximo }]) => [m, maximo]));
    expect(sortearOferta(cheio)).toEqual([]);
  });

  it('escolher soma a melhoria, limpa a oferta e a reserva dá uma vida', () => {
    const op = escolher({ ...novaOperacao(), oferta: ['motor', 'reserva', 'luvas'] }, 'reserva');
    expect(op.vidas).toBe(VIDAS + 1);
    expect(op.melhorias.reserva).toBe(1);
    expect('oferta' in op).toBe(false);
  });

  it('lê uma operação guardada e recusa a estragada', () => {
    expect(lerOperacao({ missao: 2, vidas: 1, resgatados: 30, melhorias: { motor: 2, voar: 1, guincho: 9 } }, 8)).toEqual({
      missao: 2,
      vidas: 1,
      resgatados: 30,
      melhorias: { motor: 2 },
    });
    expect(lerOperacao({ missao: 8, vidas: 1, resgatados: 0 }, 8)).toBeNull();
    expect(lerOperacao({ missao: 0, vidas: 0, resgatados: 0 }, 8)).toBeNull();
    expect(lerOperacao('x', 8)).toBeNull();
  });

  it('as melhorias mudam o voo', () => {
    expect(efeitos({})).toEqual({ dano: 1, velocidade: 1, corda: 4, pegada: 1, reparo: 0, escudo: 0 });
    const e = efeitos({ blindagem: 2, guincho: 2, luvas: 1 });
    expect(e.dano).toBeCloseTo(0.7);
    expect(e.corda).toBe(6);
    expect(e.pegada).toBe(2);
  });
});
