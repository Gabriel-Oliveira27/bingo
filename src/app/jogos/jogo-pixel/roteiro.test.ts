import { describe, expect, it } from 'vitest';
import { CONQUISTAS, TROFEUS } from './conquistas';
import type { ChaveTrofeu, Fala, Metrica, Modificador } from './conteudo';
import { CAMPANHA, CAPITULOS, EPILOGO, PERSONAGENS, PROLOGO } from './roteiro';

/** Fixa, sem importar fases/: a ordem da história. */
const ORDEM = ['mar-aberto', 'cidade', 'plataforma', 'gelo', 'vulcao', 'navio', 'represa', 'pantanal', 'furacao'];
const METRICAS: Record<Metrica, true> = {
  resgatados: true,
  pescados: true,
  partidas: true,
  vitorias: true,
  intactas: true,
  semPerder: true,
  tornados: true,
  cordaCheia: true,
  caixas: true,
  minutosVoo: true,
  missoes: true,
  campanhas: true,
  arcadeRecorde: true,
  arcadeMapas: true,
  capitulos: true,
  estrelas: true,
  perfeitas: true,
  coletaveis: true,
};
const MAXIMOS: Partial<Record<Metrica, number>> = { capitulos: 9, estrelas: 27, perfeitas: 9, coletaveis: 12 };
const TROFEUS_FIXOS: Record<ChaveTrofeu, true> = { historia: true, estrelas: true, coletaveis: true, campanha: true, arcade: true, platina: true };
const MODIFICADORES: Record<Modificador, true> = { noite: true, neblina: true, vento: true, tornado: true, relogio: true, fragil: true };

/** As letras do jogo, já em maiúscula e separadas dos acentos: agudo, grave, circunflexo, til e cedilha. */
const LETRA = /^[A-Z0-9 !?.,:\-'/+%]$/;
const ACENTOS = new Set(['\u0301', '\u0300', '\u0302', '\u0303', '\u0327']);
const semLetra = (s: string) => [...s.toUpperCase().normalize('NFD')].filter((c) => !LETRA.test(c) && !ACENTOS.has(c));
/** Quantas letras ocupam na tela: o acento vai em cima da letra. */
const tamanho = (s: string) => [...s.normalize('NFD')].filter((c) => !ACENTOS.has(c)).length;
/** Como a descrição aparece: {n} vira um número de 4 dígitos. */
const comNumero = (s: string) => s.replace('{n}', '1000');

const falas: Fala[] = [
  ...PROLOGO,
  ...CAPITULOS.flatMap((c) => [...c.abertura, ...c.fim]),
  ...EPILOGO,
  ...CAMPANHA.abertura,
  ...CAMPANHA.missoes.flatMap((m) => m.briefing),
  ...CAMPANHA.fim,
];
/** Todo texto que vai para a tela, com o limite de cada um. */
const textos: [string, number][] = [
  ...falas.map((f): [string, number] => [f.texto, 140]),
  ...Object.values(PERSONAGENS).map((p): [string, number] => [p.nome, 12]),
  ...CAPITULOS.map((c): [string, number] => [c.titulo, 22]),
  [CAMPANHA.nome, 22],
  ...CAMPANHA.missoes.map((m): [string, number] => [m.nome, 22]),
  ...CONQUISTAS.flatMap((c): [string, number][] => [
    [c.nome, 18],
    [comNumero(c.descricao), 40],
  ]),
  ...TROFEUS.flatMap((t): [string, number][] => [
    [t.nome, 18],
    [t.descricao, 40],
  ]),
];

describe('os textos do Jogo Pixel', () => {
  it('só usam as letras do jogo', () => {
    for (const [texto] of textos) expect(semLetra(texto), texto).toEqual([]);
  });

  it('cabem no espaço de cada um, sem espaço sobrando', () => {
    for (const [texto, limite] of textos) {
      expect(tamanho(texto), texto).toBeLessThanOrEqual(limite);
      expect(texto.trim().length, texto).toBeGreaterThan(0);
      expect(texto, texto).toBe(texto.trim());
      expect(texto, texto).not.toMatch(/ {2}/);
    }
  });
});

describe('os personagens', () => {
  it('todo mundo que fala existe, e todo mundo fala', () => {
    for (const f of falas) expect(PERSONAGENS, f.texto).toHaveProperty([f.quem]);
    const falam = new Set(falas.map((f) => f.quem));
    for (const quem of Object.keys(PERSONAGENS)) expect(falam.has(quem), quem).toBe(true);
  });

  it('cada retrato tem 16 linhas de 16, com contorno e pouco vermelho', () => {
    for (const [quem, { retrato }] of Object.entries(PERSONAGENS)) {
      expect(retrato, quem).toHaveLength(16);
      for (const linha of retrato) expect(linha, quem).toMatch(/^[.k+#r]{16}$/);
      const tudo = retrato.join('');
      expect(tudo.split('k').length - 1, quem).toBeGreaterThan(20);
      expect(tudo.split('r').length - 1, quem).toBeLessThanOrEqual(6);
    }
  });
});

describe('o modo história', () => {
  it('tem os 9 capítulos, na ordem', () => {
    expect(CAPITULOS.map((c) => c.fase)).toEqual(ORDEM);
  });

  it('cada capítulo abre com 3 a 6 falas e fecha com 1 a 3, e o título não traz o número', () => {
    for (const c of CAPITULOS) {
      expect(c.abertura.length, c.fase).toBeGreaterThanOrEqual(3);
      expect(c.abertura.length, c.fase).toBeLessThanOrEqual(6);
      expect(c.fim.length, c.fase).toBeGreaterThanOrEqual(1);
      expect(c.fim.length, c.fase).toBeLessThanOrEqual(3);
      expect(c.titulo, c.fase).not.toMatch(/\d|CAP[IÍ]TULO/i);
    }
    expect(new Set(CAPITULOS.map((c) => c.titulo)).size).toBe(CAPITULOS.length);
  });

  it('tem prólogo e epílogo curtos', () => {
    for (const cena of [PROLOGO, EPILOGO]) {
      expect(cena.length).toBeGreaterThanOrEqual(1);
      expect(cena.length).toBeLessThanOrEqual(6);
    }
  });
});

describe('a campanha', () => {
  const { missoes } = CAMPANHA;

  it('tem 8 missões em mapas que existem, com briefing de 2 a 4 falas', () => {
    expect(missoes).toHaveLength(8);
    expect(CAMPANHA.abertura.length).toBeGreaterThan(0);
    expect(CAMPANHA.fim.length).toBeGreaterThan(0);
    for (const m of missoes) {
      expect(ORDEM, m.nome).toContain(m.fase);
      expect(m.briefing.length, m.nome).toBeGreaterThanOrEqual(2);
      expect(m.briefing.length, m.nome).toBeLessThanOrEqual(4);
    }
    expect(new Set(missoes.map((m) => m.nome)).size).toBe(missoes.length);
  });

  it('fica mais difícil: começa com no máximo um modificador, termina com dois, sem nunca diminuir', () => {
    expect(missoes[0].modificadores.length).toBeLessThanOrEqual(1);
    expect(missoes.at(-1)!.modificadores).toHaveLength(2);
    expect(missoes.at(-2)!.modificadores).toHaveLength(2);
    for (let i = 1; i < missoes.length; i++) expect(missoes[i].modificadores.length).toBeGreaterThanOrEqual(missoes[i - 1].modificadores.length);
  });

  it('os modificadores combinam: sem repetir, sem noite com neblina, e relógio sem meta maior', () => {
    for (const m of missoes) {
      const mods = m.modificadores;
      expect(mods.length, m.nome).toBeLessThanOrEqual(2);
      for (const x of mods) expect(MODIFICADORES, m.nome).toHaveProperty([x]);
      expect(new Set(mods).size, m.nome).toBe(mods.length);
      expect(mods.includes('noite') && mods.includes('neblina'), m.nome).toBe(false);
      if (mods.includes('relogio')) expect(m.meta, m.nome).toBeUndefined();
      if (m.meta !== undefined) {
        expect(Number.isInteger(m.meta), m.nome).toBe(true);
        expect(m.meta, m.nome).toBeGreaterThanOrEqual(5);
        expect(m.meta, m.nome).toBeLessThanOrEqual(22);
      }
    }
  });
});

describe('as conquistas', () => {
  it('são de 16 a 20, com chaves únicas', () => {
    expect(CONQUISTAS.length).toBeGreaterThanOrEqual(16);
    expect(CONQUISTAS.length).toBeLessThanOrEqual(20);
    expect(new Set(CONQUISTAS.map((c) => c.chave)).size).toBe(CONQUISTAS.length);
    expect(new Set(CONQUISTAS.map((c) => c.nome)).size).toBe(CONQUISTAS.length);
  });

  it('os níveis sobem e cabem no que dá para alcançar', () => {
    for (const c of CONQUISTAS) {
      expect(METRICAS, c.chave).toHaveProperty([c.metrica]);
      const [bronze, prata, ouro] = c.niveis;
      for (const n of c.niveis) expect(Number.isInteger(n) && n > 0, c.chave).toBe(true);
      expect(prata, c.chave).toBeGreaterThan(bronze);
      expect(ouro, c.chave).toBeGreaterThan(prata);
      const maximo = MAXIMOS[c.metrica];
      if (maximo !== undefined) expect(ouro, c.chave).toBeLessThanOrEqual(maximo);
    }
  });

  it('cada métrica aparece no máximo em duas', () => {
    const vezes = new Map<Metrica, number>();
    for (const c of CONQUISTAS) vezes.set(c.metrica, (vezes.get(c.metrica) ?? 0) + 1);
    for (const [metrica, n] of vezes) expect(n, metrica).toBeLessThanOrEqual(2);
  });

  it('a descrição tem um {n}, e o plural não fica com 1', () => {
    for (const c of CONQUISTAS) {
      expect(c.descricao.split('{n}').length - 1, c.chave).toBe(1);
      if (c.niveis[0] === 1) expect(c.descricao, c.chave).toContain('{n}x');
    }
  });
});

describe('os troféus', () => {
  it('são os 6, um de cada, sem {n}', () => {
    expect(TROFEUS.map((t) => t.chave).sort()).toEqual(Object.keys(TROFEUS_FIXOS).sort());
    for (const t of TROFEUS) expect(t.descricao, t.chave).not.toContain('{n}');
  });
});
