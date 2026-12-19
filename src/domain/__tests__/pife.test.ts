import { describe, expect, it } from 'vitest';
import { arrumar, baralhosPara, bater, baterCom, cartaDe, comprar, darPife, descartar, dividir, emOrdem, jogadaDoComputador, podeBater, verPife, type Pife } from '../jogos/pife';

const NAIPE = { c: 0, o: 13, p: 26, e: 39 } as const;
const VALOR: Record<string, number> = { A: 1, J: 11, Q: 12, K: 13 };
/** "7c" é o sete de copas; "7c'" é o do segundo baralho. */
function f(texto: string) {
  const [, valor, naipe, outro] = /^(\d+|[AJQK])([cope])('?)$/.exec(texto)!;
  return NAIPE[naipe as keyof typeof NAIPE] + (VALOR[valor] ?? Number(valor)) - 1 + (outro ? 52 : 0);
}
const mao = (texto: string) => texto.split(' ').map(f);
const fecha = (texto: string) => dividir(mao(texto)) !== null;

function partida(parcial: Partial<Pife> & { maos: number[][] }): Pife {
  return { monte: mao('2c 3c 4c'), lixo: [], vez: 0, passo: 'comprar', lances: [], fim: null, ...parcial };
}
const certo = (r: Pife | string) => {
  if (typeof r === 'string') throw new Error(r);
  return r;
};
const NOVE = '7c 7o 7p 4e 5e 6e 10c 10o 10e';
const OITO = '7c 7o 7p 4e 5e 6e 10c 10o';

describe('os jogos do Pife', () => {
  it('trinca é o mesmo número em naipes diferentes', () => {
    expect(fecha('7c 7o 7p')).toBe(true);
    expect(fecha('7c 7o 7p 7e')).toBe(true);
    expect(fecha("7c 7o 7c'")).toBe(false);
    expect(fecha("7c 7o 7p 7c'")).toBe(false);
    expect(fecha('7c 7o')).toBe(false);
  });

  it('sequência é do mesmo naipe, com três ou mais', () => {
    expect(fecha('4c 5c 6c')).toBe(true);
    expect(fecha('8p 4p 6p 5p 7p')).toBe(true);
    expect(fecha('4c 5c 6o')).toBe(false);
    expect(fecha('4c 5c 7c')).toBe(false);
    expect(fecha("4c 5c 5c'")).toBe(false);
  });

  it('o ás vale embaixo ou em cima, mas não emenda', () => {
    expect(fecha('Ac 2c 3c')).toBe(true);
    expect(fecha('Qc Kc Ac')).toBe(true);
    expect(fecha('Kc Ac 2c')).toBe(false);
    expect(fecha("Ac 2c 3c Qc Kc Ac'")).toBe(true);
  });

  it('acha a divisão mesmo quando a mesma carta serve em dois jogos', () => {
    // O 7 de copas entra na sequência, e não na trinca.
    expect(fecha('5c 6c 7c 7o 7p 7e 10c 10o 10e')).toBe(true);
    expect(fecha("5c 6c 7c 5c' 6c' 7c' 8c 9c 10c")).toBe(true);
    expect(fecha(NOVE)).toBe(true);
    expect(fecha('7c 7o 7p 4e 5e 6e 10c 10o Je')).toBe(false);
  });

  it('com dez cartas bate deixando uma, ou com todas', () => {
    expect(baterCom(mao(`${NOVE} Kp`))).toMatchObject({ sobra: f('Kp') });
    expect(baterCom(mao(`${NOVE} 10p`))).toMatchObject({ sobra: null });
    expect(baterCom(mao(`${OITO} Kp 2o`))).toBeNull();
  });

  it('arruma a mão: jogos, pares e soltas, sem perder carta', () => {
    const cartas = mao('2c 9p 7c Kp 7o 4e 8p 7p 5e');
    const a = arrumar(cartas);
    expect(a.jogos.map((j) => [...j].sort())).toEqual([mao('7c 7o 7p').sort()]);
    expect(a.pares).toHaveLength(2);
    expect(a.soltas.sort()).toEqual(mao('2c Kp').sort());
    expect([...emOrdem(cartas)].sort()).toEqual([...cartas].sort());
  });
});

describe('a partida de Pife', () => {
  it('dá nove para cada um, e ninguém começa com carta no lixo', () => {
    const p = darPife(4, null);
    expect(p.maos.map((m) => m.length)).toEqual([9, 9, 9, 9]);
    expect(p.monte).toHaveLength(104 - 36);
    expect(p.lixo).toHaveLength(0);
    expect(darPife(4, 2).vez).toBe(2);
  });

  it('com mais de seis pessoas entra o terceiro baralho', () => {
    expect([2, 6, 7, 10].map(baralhosPara)).toEqual([2, 2, 3, 3]);
    const seis = darPife(6, null);
    expect(seis.monte).toHaveLength(104 - 54);
    const dez = darPife(10, null);
    expect(dez.monte).toHaveLength(156 - 90);
    const todas = [...dez.maos.flat(), ...dez.monte];
    expect(new Set(todas).size).toBe(156);
    // Cada carta aparece três vezes, uma de cada baralho.
    const vezes = new Map<number, number>();
    for (const ficha of todas) vezes.set(cartaDe(ficha), (vezes.get(cartaDe(ficha)) ?? 0) + 1);
    expect([...vezes.values()].every((n) => n === 3)).toBe(true);
    expect(vezes.size).toBe(52);
  });

  it('na vez: compra uma, descarta uma, passa a vez', () => {
    let p = partida({ maos: [mao(NOVE), mao(OITO + ' 2o')], lixo: [f('Kp')] });
    expect(descartar(p, 0, f('7c'))).toBe('Compre uma carta antes de descartar.');
    expect(comprar(p, 1, 'monte')).toBe('Ainda não é a sua vez.');
    p = certo(comprar(p, 0, 'lixo'));
    expect(p.maos[0]).toHaveLength(10);
    expect(p.lixo).toHaveLength(0);
    expect(comprar(p, 0, 'monte')).toBe('Você já comprou. Agora descarte uma carta.');
    expect(descartar(p, 0, f('2o'))).toBe('Essa carta não está na sua mão.');
    p = certo(descartar(p, 0, f('Kp')));
    expect(p).toMatchObject({ vez: 1, passo: 'comprar', lixo: [f('Kp')] });
  });

  it('o monte que acaba vem do lixo embaralhado, e a carta de cima fica', () => {
    const p = certo(comprar(partida({ maos: [mao(NOVE), mao(NOVE)], monte: [], lixo: mao('2c 3c 4c Kp') }), 0, 'monte'));
    expect(p.lixo).toEqual([f('Kp')]);
    expect(p.monte).toHaveLength(2);
    expect(p.lances.map((l) => l.tipo)).toEqual(['virou', 'comprou']);
  });

  it('bate na vez com o que tem ou com a carta do lixo; com as dez vale dois', () => {
    const comprou = partida({ maos: [mao(`${NOVE} Kp`), mao(OITO + ' 2o')], passo: 'descartar' });
    expect(certo(bater(comprou, 0)).fim).toMatchObject({ lugar: 0, sobra: f('Kp'), pontos: 1, foraDaVez: false });
    const doLixo = partida({ maos: [mao(OITO + ' 2o'), mao(OITO + ' 3o')], lixo: [f('10p')] });
    expect(certo(bater(doLixo, 0)).fim).toMatchObject({ lugar: 0, sobra: f('2o'), foraDaVez: false });
    expect(certo(bater(partida({ maos: [mao(`${NOVE} 10p`), []], passo: 'descartar' }), 0)).fim).toMatchObject({ sobra: null, pontos: 2 });
    expect(bater(partida({ maos: [mao(`${OITO} Kp 2o`), []], passo: 'descartar' }), 0)).toBe('Suas cartas ainda não fecham todas em trincas e sequências.');
  });

  it('qualquer um bate com a carta do lixo fora da vez, até o próximo comprar, menos quem a descartou', () => {
    // O lugar 0 descartou; a vez é do 1, e o 2 está por uma carta.
    const p = partida({ maos: [mao(OITO + ' 2o'), mao('2c 4c 6c 8c Jc Ko 2p 4p 6p'), mao(OITO + " 3o")], lixo: [f('10p')], vez: 1 });
    expect(podeBater(p, 0)).toBeNull();
    const bateu = certo(bater(p, 2));
    expect(bateu.fim).toMatchObject({ lugar: 2, foraDaVez: true });
    expect(bateu.lances.at(-1)).toMatchObject({ tipo: 'comprou', de: 'lixo', lugar: 2, ficha: f('10p') });
    const comprou = certo(comprar(p, 1, 'monte'));
    expect(podeBater(comprou, 2)).toBeNull();
  });

  it('ninguém vê a mão dos outros nem o monte até alguém bater', () => {
    const p = darPife(3, 0);
    const visto = verPife(p, 1);
    expect(visto.mao).toEqual(p.maos[1]);
    expect(visto.quantas).toEqual([9, 9, 9]);
    expect(visto.fim).toBeNull();
    expect(verPife(p, null).mao).toBeNull();
    expect(Object.keys(visto).sort()).toEqual(['bater', 'fim', 'lances', 'lixo', 'mao', 'monte', 'noLixo', 'passo', 'quantas']);
  });

  it('partidas do computador terminam, sempre com as 104 cartas', () => {
    const rodadas: number[] = [];
    for (let i = 0; i < 40; i++) {
      let p = darPife(2 + (i % 5), null);
      let lances = 0;
      while (!p.fim && lances++ < 4000) {
        const l = jogadaDoComputador(p, p.vez);
        p = certo(l.tipo === 'bater' ? bater(p, p.vez) : l.tipo === 'comprar' ? comprar(p, p.vez, l.de) : descartar(p, p.vez, l.ficha));
        expect(new Set([...p.maos.flat(), ...p.monte, ...p.lixo]).size).toBe(104);
      }
      expect(p.fim).not.toBeNull();
      expect(p.fim!.grupos.flat().length + (p.fim!.sobra === null ? 0 : 1)).toBe(10);
      rodadas.push(lances / 2 / p.maos.length);
    }
    // Em média, uma rodada não pode ser eterna.
    expect(rodadas.reduce((a, b) => a + b, 0) / rodadas.length).toBeLessThan(60);
  }, 60_000);
});
