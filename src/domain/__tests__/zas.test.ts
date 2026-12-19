import { describe, expect, it } from 'vitest';
import { cartaDe, comprar, CORES, darZas, emOrdem, jogadaDoComputador, jogar, jogaveis, passar, serve, verZas, type Ficha, type Zas } from '../jogos/zas';

const COR = { vm: 0, az: 1, am: 2, vd: 3 } as const;
/** "7vm" é o 7 vermelho; "7vm'" é o segundo. "+2az" é o +2 azul; "coringa" e "+4" também têm o segundo, com '. */
function f(texto: string): Ficha {
  const segunda = texto.endsWith("'");
  const t = segunda ? texto.slice(0, -1) : texto;
  if (t === 'coringa') return 84 + (segunda ? 1 : 0);
  if (t === '+4') return 88 + (segunda ? 1 : 0);
  const cor = COR[t.slice(-2) as keyof typeof COR] * 21;
  const valor = t.slice(0, -2);
  if (valor === '+2') return cor + 19 + (segunda ? 1 : 0);
  const n = Number(valor);
  return n === 0 ? cor : cor + n + (segunda ? 9 : 0);
}
const mao = (texto: string) => texto.split(' ').map(f);

/** O monte tem a de cima no fim: aqui, o 4 vermelho. */
function partida(parcial: Partial<Zas> & { maos: Ficha[][] }): Zas {
  return { monte: mao('1vm 2vm 3vm 4vm'), mesa: [f('5az')], cor: 'azul', acumulado: 0, vez: 0, comprada: null, travados: 0, lances: [], fim: null, ...parcial };
}
const certo = (r: Zas | string) => {
  if (typeof r === 'string') throw new Error(r);
  return r;
};

describe('as cartas do Zás', () => {
  it('são 92: em cada cor um 0, dois de cada número e dois +2; mais quatro coringas e quatro +4', () => {
    const todas = Array.from({ length: 92 }, (_, i) => cartaDe(i));
    for (const cor of CORES) {
      const daCor = todas.filter((c) => 'cor' in c && c.cor === cor);
      expect(daCor).toHaveLength(21);
      expect(daCor.filter((c) => c.tipo === 'mais2')).toHaveLength(2);
      for (let n = 0; n <= 9; n++) expect(daCor.filter((c) => c.tipo === 'numero' && c.numero === n)).toHaveLength(n === 0 ? 1 : 2);
    }
    expect(todas.filter((c) => c.tipo === 'coringa')).toHaveLength(4);
    expect(todas.filter((c) => c.tipo === 'mais4')).toHaveLength(4);
    expect(cartaDe(f("7am'"))).toEqual({ tipo: 'numero', cor: 'amarelo', numero: 7 });
  });

  it('dá sete para cada um, e a mesa abre com um número', () => {
    for (let semente = 0; semente < 30; semente++) {
      let x = semente;
      const p = darZas(6, null, (n) => (x = (x * 7 + 3) % 1009) % n);
      expect(p.maos.map((m) => m.length)).toEqual([7, 7, 7, 7, 7, 7]);
      const cima = cartaDe(p.mesa[0]);
      expect(cima.tipo).toBe('numero');
      expect(p.cor).toBe('cor' in cima && cima.cor);
      expect(new Set([...p.maos.flat(), ...p.monte, ...p.mesa]).size).toBe(92);
    }
  });

  it('a mão fica em ordem de cor e número, com o +2 no fim da cor e os coringas por último', () => {
    expect(emOrdem(mao("+4 9az 1vm' coringa 0az +2vm 1vm 5vm"))).toEqual(mao("1vm 1vm' 5vm +2vm 0az 9az coringa +4"));
  });
});

describe('o que serve', () => {
  const p = partida({ maos: [[]], mesa: [f('5az')], cor: 'azul' });
  it('a mesma cor ou o mesmo número', () => {
    expect(serve(p, f('9az'))).toBe(true);
    expect(serve(p, f('+2az'))).toBe(true);
    expect(serve(p, f('5vd'))).toBe(true);
    expect(serve(p, f('6vd'))).toBe(false);
    expect(serve(p, f('+2vd'))).toBe(false);
  });

  it('coringa e +4 em cima de qualquer uma; +2 em cima de +2 de outra cor', () => {
    expect(serve(p, f('coringa'))).toBe(true);
    expect(serve(p, f('+4'))).toBe(true);
    const mais2 = partida({ maos: [[]], mesa: [f('+2az')], cor: 'azul' });
    expect(serve(mais2, f('+2vm'))).toBe(true);
    expect(serve(mais2, f('2vm'))).toBe(false);
  });

  it('depois de coringa, vale a cor escolhida', () => {
    const q = partida({ maos: [[]], mesa: [f('coringa')], cor: 'verde' });
    expect(serve(q, f('3vd'))).toBe(true);
    expect(serve(q, f('3az'))).toBe(false);
  });

  it('com +2 ou +4 acumulado, só responde quem tem +2 em cima de +2, ou +4', () => {
    const doMais2 = partida({ maos: [[]], mesa: [f('+2az')], cor: 'azul', acumulado: 2 });
    expect(serve(doMais2, f('+2vm'))).toBe(true);
    expect(serve(doMais2, f('+4'))).toBe(true);
    expect(serve(doMais2, f('9az'))).toBe(false);
    expect(serve(doMais2, f('coringa'))).toBe(false);
    const doMais4 = partida({ maos: [[]], mesa: [f('+4')], cor: 'azul', acumulado: 4 });
    expect(serve(doMais4, f('+2az'))).toBe(false);
    expect(serve(doMais4, f('+4'))).toBe(true);
  });
});

describe('as jogadas', () => {
  it('fora da vez, carta que não tem ou que não serve: recusa e explica', () => {
    const p = partida({ maos: [mao('6vd 9az coringa'), mao('1am')] });
    expect(jogar(p, 1, f('1am'), null)).toBe('Ainda não é a sua vez.');
    expect(jogar(p, 0, f('1am'), null)).toBe('Essa carta não está na sua mão.');
    expect(jogar(p, 0, f('6vd'), null)).toContain('não serve');
    expect(jogar(p, 0, f('coringa'), null)).toBe('Escolha a cor.');
    expect(jogar(p, 0, f('coringa'), 'roxo')).toBe('Escolha a cor.');
  });

  it('jogar põe a carta na mesa, troca a cor e passa a vez', () => {
    let p = partida({ maos: [mao('5vd 9az coringa'), mao('1am 2am')] });
    p = certo(jogar(p, 0, f('5vd'), null));
    expect(p).toMatchObject({ cor: 'verde', vez: 1, mesa: mao('5az 5vd') });
    expect(p.maos[0]).toEqual(mao('9az coringa'));
    expect(p.lances.at(-1)).toMatchObject({ tipo: 'baixou', lugar: 0, ficha: f('5vd'), cor: 'verde', acumulado: 0 });
    // O coringa vai em cima de qualquer uma, e a cor passa a ser a pedida.
    p = certo(jogar({ ...p, vez: 0 }, 0, f('coringa'), 'amarelo'));
    expect(p.cor).toBe('amarelo');
  });

  it('+2 e +4 acumulam, e quem não responde compra tudo e perde a vez', () => {
    let p = partida({ maos: [mao('+2az 1vm'), mao('+2vm 3vd'), mao('+4 4vd'), mao('8am 9am')], monte: mao('1am 2am 3am 4am 5am 6am 7am 8vm 9vm') });
    p = certo(jogar(p, 0, f('+2az'), null));
    p = certo(jogar(p, 1, f('+2vm'), null));
    expect(jogar(p, 2, f('4vd'), null)).toContain('Para não comprar 4');
    p = certo(jogar(p, 2, f('+4'), 'verde'));
    expect(p).toMatchObject({ acumulado: 8, vez: 3, cor: 'verde' });
    p = certo(comprar(p, 3));
    expect(p.maos[3]).toHaveLength(10);
    expect(p).toMatchObject({ acumulado: 0, vez: 0, comprada: null });
    expect(p.lances.at(-1)).toMatchObject({ tipo: 'comprou', lugar: 3, quantas: 8, castigo: true });
  });

  it('comprou uma que serve: joga essa ou passa; nenhuma outra', () => {
    // A de cima do monte é o 4 vermelho, e a mesa vale vermelho.
    let p = partida({ maos: [mao('9az 1am'), mao('2vd')], mesa: [f('7vm')], cor: 'vermelho' });
    p = certo(comprar(p, 0));
    expect(p).toMatchObject({ vez: 0, comprada: f('4vm') });
    expect(jogaveis(p, 0)).toEqual([f('4vm')]);
    expect(jogar(p, 0, f('9az'), null)).toContain('só dá para jogar a carta que veio');
    expect(comprar(p, 0)).toContain('já comprou');
    const passou = certo(passar(p, 0));
    expect(passou).toMatchObject({ vez: 1, comprada: null });
    expect(certo(jogar(p, 0, f('4vm'), null))).toMatchObject({ vez: 1, cor: 'vermelho' });
    expect(passar(passou, 1)).toBe('Compre uma carta antes de passar a vez.');
  });

  it('comprou uma que não serve: a vez passa sozinha', () => {
    const p = certo(comprar(partida({ maos: [mao('9az'), mao('2vd')], mesa: [f('7vd')], cor: 'verde' }), 0));
    expect(p).toMatchObject({ vez: 1, comprada: null });
    expect(p.lances.map((l) => l.tipo)).toEqual(['comprou', 'passou']);
  });

  it('sem monte, as cartas da mesa (menos a de cima) viram monte', () => {
    const p = certo(comprar(partida({ maos: [mao('9az'), mao('2vd')], monte: [], mesa: mao('1am 2am 3am 7vd'), cor: 'verde' }), 0));
    expect(p.mesa).toEqual(mao('7vd'));
    expect(p.monte.length + p.maos[0].length).toBe(4);
    expect(p.lances[0]).toMatchObject({ tipo: 'virou' });
  });

  it('quem fica sem cartas bate: a rodada acaba com 1 ponto', () => {
    const p = certo(jogar(partida({ maos: [mao('9az'), mao('2vd')] }), 0, f('9az'), null));
    expect(p.fim).toEqual({ lugar: 0, bateu: true, pontos: 1 });
    expect(jogar(p, 1, f('2vd'), null)).toBe('A rodada já terminou.');
  });

  it('sem nada para comprar e sem jogada, todos passam e leva a menor mão', () => {
    let p = partida({ maos: [mao('9am'), mao('2vd 3vd'), mao('4vd 6vd 7vd')], monte: [], mesa: mao('1vm'), cor: 'vermelho' });
    for (const lugar of [0, 1]) p = certo(comprar(p, lugar));
    expect(p.fim).toBeNull();
    p = certo(comprar(p, 2));
    expect(p.fim).toEqual({ lugar: 0, bateu: false, pontos: 1 });
    // Empate na menor mão: ninguém leva.
    let q = partida({ maos: [mao('9am'), mao('2vd')], monte: [], mesa: mao('1vm'), cor: 'vermelho' });
    for (const lugar of [0, 1]) q = certo(comprar(q, lugar));
    expect(q.fim).toEqual({ lugar: null, bateu: false, pontos: 0 });
  });
});

describe('o computador', () => {
  it('responde ao acumulado com +2 antes de gastar o +4', () => {
    const p = partida({ maos: [mao('+4 +2vm 3az'), []], mesa: [f('+2az')], acumulado: 2 });
    expect(jogadaDoComputador(p, 0)).toEqual({ tipo: 'jogar', ficha: f('+2vm'), cor: null });
    const sem = partida({ maos: [mao('3az 5az'), []], mesa: [f('+2az')], acumulado: 2 });
    expect(jogadaDoComputador(sem, 0)).toEqual({ tipo: 'comprar' });
  });

  it('guarda o coringa e joga da cor de que tem mais', () => {
    const p = partida({ maos: [mao('coringa 5vm 9az 1vd 2vd'), mao('1am 2am 3am')], mesa: [f('5az')], cor: 'azul' });
    // Servem o coringa, o 5 vermelho e o 9 azul: o coringa fica guardado.
    expect(jogadaDoComputador(p, 0)).toEqual({ tipo: 'jogar', ficha: f('5vm'), cor: null });
    const soCoringa = partida({ maos: [mao('coringa 1vd 2vd 3am'), mao('1am 2am 3am')], mesa: [f('5az')], cor: 'azul' });
    expect(jogadaDoComputador(soCoringa, 0)).toEqual({ tipo: 'jogar', ficha: f('coringa'), cor: 'verde' });
  });

  it('com o próximo quase batendo, joga o +2', () => {
    const p = partida({ maos: [mao('3az +2az'), mao('1am')], mesa: [f('5az')], cor: 'azul' });
    expect(jogadaDoComputador(p, 0)).toEqual({ tipo: 'jogar', ficha: f('+2az'), cor: null });
  });

  it('sem jogada compra; com a que veio servindo, joga', () => {
    let p = partida({ maos: [mao('9am'), mao('1am')], mesa: [f('7vm')], cor: 'vermelho' });
    expect(jogadaDoComputador(p, 0)).toEqual({ tipo: 'comprar' });
    p = certo(comprar(p, 0));
    expect(jogadaDoComputador(p, 0)).toEqual({ tipo: 'jogar', ficha: f('4vm'), cor: null });
  });
});

describe('o que cada um vê', () => {
  it('a própria mão, quantas os outros têm, e o que serve só na sua vez', () => {
    const p = partida({ maos: [mao('9az 1am'), mao('2vd 5vm')] });
    expect(verZas(p, 0)).toMatchObject({ mao: mao('9az 1am'), quantas: [2, 2], monte: 4, servem: [f('9az')], cor: 'azul' });
    expect(verZas(p, 1)).toMatchObject({ mao: mao('2vd 5vm'), servem: [] });
    expect(verZas(p, null)).toMatchObject({ mao: null, servem: [] });
    expect(JSON.stringify(verZas(p, 0))).not.toContain('maos');
  });
});
