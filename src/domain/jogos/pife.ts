/**
 * Pife (ou pif-paf). Dois baralhos (três, com mais de seis pessoas), sem curinga, nove cartas para cada um. Na vez, compra do monte ou do lixo e descarta
 * uma; ganha quem primeiro arrumar todas em jogos:
 * - trinca: três ou quatro cartas do mesmo número, todas de naipes diferentes;
 * - sequência: três ou mais seguidas do mesmo naipe. O ás vale antes do 2 ou depois do rei, mas não emenda os dois.
 * TypeScript puro: cada jogada devolve uma partida nova.
 */

import { sorteadorSeguro, type Sorteador } from '../bingo';
import { embaralhar, indiceNaipe, todas, valorDe, type Carta } from './baralho';

/** Cada carta existe uma vez em cada baralho: a ficha vai de 0 a 52 × baralhos − 1 e a carta sai de `cartaDe`. */
export type Ficha = number;
export const cartaDe = (f: Ficha): Carta => f % 52;
/** Com mais de seis na mesa entra um terceiro baralho: com dois e dez pessoas, sobravam só 14 cartas para comprar. */
export const baralhosPara = (pessoas: number) => (pessoas > 6 ? 3 : 2);

export const NA_MAO = 9;

export type LancePife = { n: number; lugar: number } & (
  | { tipo: 'comprou'; de: 'monte' }
  /** Do lixo todo mundo vê qual foi. */
  | { tipo: 'comprou'; de: 'lixo'; ficha: Ficha }
  | { tipo: 'descartou'; ficha: Ficha }
  /** O monte acabou: o lixo foi embaralhado e virou monte. */
  | { tipo: 'virou' }
);

export type FimPife = {
  lugar: number;
  /** Os jogos de quem bateu. */
  grupos: Ficha[][];
  /** A carta que sobrou. Nula quando bateu com as dez. */
  sobra: Ficha | null;
  /** Pegou do lixo sem ser a vez dele. */
  foraDaVez: boolean;
  pontos: number;
};

export type Pife = {
  maos: Ficha[][];
  /** A última é a de cima, aqui e no lixo. */
  monte: Ficha[];
  lixo: Ficha[];
  vez: number;
  passo: 'comprar' | 'descartar';
  lances: LancePife[];
  fim: FimPife | null;
};

const LANCES = 16;

export function darPife(pessoas: number, comeca: number | null, sortear: Sorteador = sorteadorSeguro): Pife {
  const monte = embaralhar(todas(52 * baralhosPara(pessoas)), sortear);
  const maos = Array.from({ length: pessoas }, () => monte.splice(0, NA_MAO));
  return { maos, monte, lixo: [], vez: comeca ?? sortear(pessoas), passo: 'comprar', lances: [], fim: null };
}

/* ─────────────── Os jogos ─────────────── */

/** Todos os jogos que a carta `f` forma com as outras. Cartas iguais dão no mesmo, então entra só uma de cada. */
function jogosCom(f: Ficha, outras: Ficha[]): Ficha[][] {
  const carta = cartaDe(f);
  const jogos: Ficha[][] = [];

  const naipes = new Map<number, Ficha>();
  for (const o of outras) {
    const c = cartaDe(o);
    if (valorDe(c) === valorDe(carta) && indiceNaipe(c) !== indiceNaipe(carta) && !naipes.has(indiceNaipe(c))) naipes.set(indiceNaipe(c), o);
  }
  const parceiras = [...naipes.values()];
  if (parceiras.length === 3) jogos.push([f, ...parceiras]);
  for (let i = 0; i < parceiras.length; i++) for (let j = i + 1; j < parceiras.length; j++) jogos.push([f, parceiras[i], parceiras[j]]);

  const doNaipe = new Map<number, Ficha>();
  for (const o of [f, ...outras]) {
    const c = cartaDe(o);
    if (indiceNaipe(c) === indiceNaipe(carta) && !doNaipe.has(valorDe(c))) doNaipe.set(valorDe(c), o);
  }
  // O ás aparece nas duas pontas da régua: 1 e 14.
  const naRegua = (v: number) => doNaipe.get(v === 14 ? 1 : v);
  for (const casa of valorDe(carta) === 1 ? [1, 14] : [valorDe(carta)])
    for (let de = casa; de >= 1 && naRegua(de) !== undefined; de--)
      for (let ate = casa; ate <= 14 && naRegua(ate) !== undefined; ate++) {
        // Ás embaixo e em cima na mesma sequência seria usar a mesma carta duas vezes.
        if (ate - de < 2 || (de === 1 && ate === 14)) continue;
        jogos.push(Array.from({ length: ate - de + 1 }, (_, i) => naRegua(de + i)!));
      }
  return jogos;
}

const sem = (cartas: Ficha[], tirar: Ficha[]) => cartas.filter((f) => !tirar.includes(f));

/** Divide as cartas todas em jogos, sem sobrar nenhuma. `null` se não dá. */
export function dividir(cartas: Ficha[]): Ficha[][] | null {
  if (!cartas.length) return [];
  const [primeira, ...outras] = cartas;
  for (const jogo of jogosCom(primeira, outras)) {
    const resto = dividir(sem(outras, jogo));
    if (resto) return [jogo, ...resto];
  }
  return null;
}

/** Com dez cartas na mão: dá para bater? Com as dez ou deixando uma. */
export function baterCom(dez: Ficha[]): { grupos: Ficha[][]; sobra: Ficha | null } | null {
  const inteira = dividir(dez);
  if (inteira) return { grupos: inteira, sobra: null };
  for (const sobra of dez) {
    const grupos = dividir(sem(dez, [sobra]));
    if (grupos) return { grupos, sobra };
  }
  return null;
}

/** Duas cartas a uma de virar jogo: o mesmo número em naipes diferentes, ou vizinhas (ou com um buraco) do mesmo naipe. */
function quase(a: Ficha, b: Ficha) {
  const [x, y] = [cartaDe(a), cartaDe(b)];
  if (indiceNaipe(x) !== indiceNaipe(y)) return valorDe(x) === valorDe(y);
  const longe = Math.abs(valorDe(x) - valorDe(y));
  return longe === 1 || longe === 2 || (Math.min(valorDe(x), valorDe(y)) === 1 && longe >= 11);
}

export type Arrumacao = { jogos: Ficha[][]; pares: Ficha[][]; soltas: Ficha[]; nota: number };

/** O melhor jeito de separar a mão: o máximo de cartas em jogos e, do que sobra, o máximo de pares quase prontos. */
export function arrumar(cartas: Ficha[]): Arrumacao {
  let melhor: Arrumacao = { jogos: [], pares: [], soltas: cartas, nota: -1 };
  const fechar = (jogos: Ficha[][], resto: Ficha[]) => {
    const pares: Ficha[][] = [];
    let soltas = resto;
    for (const f of resto) {
      const par = soltas.includes(f) ? soltas.find((o) => o !== f && quase(f, o)) : undefined;
      if (par === undefined) continue;
      pares.push([f, par]);
      soltas = sem(soltas, [f, par]);
    }
    const nota = 10 * jogos.flat().length + 3 * pares.length;
    if (nota > melhor.nota) melhor = { jogos, pares, soltas, nota };
  };
  const tentar = (faltam: Ficha[], jogos: Ficha[][], fora: Ficha[]) => {
    if (!faltam.length) return fechar(jogos, fora);
    const [primeira, ...outras] = faltam;
    for (const jogo of jogosCom(primeira, outras)) tentar(sem(outras, jogo), [...jogos, jogo], fora);
    tentar(outras, jogos, [...fora, primeira]);
  };
  tentar(porNaipe(cartas), [], []);
  return melhor;
}

export const porNaipe = (cartas: Ficha[]) => [...cartas].sort((a, b) => cartaDe(a) - cartaDe(b) || a - b);

/** A mão arrumada numa fila: os jogos, os pares e as soltas. */
export function emOrdem(cartas: Ficha[]): Ficha[] {
  const { jogos, pares, soltas } = arrumar(cartas);
  return [...jogos, ...pares, porNaipe(soltas)].flat();
}

/* ─────────────── As jogadas ─────────────── */

type Solto<T> = T extends unknown ? Omit<T, 'n'> : never;
const anotar = (p: Pife, lance: Solto<LancePife>) => {
  p.lances = [...p.lances, { n: (p.lances.at(-1)?.n ?? 0) + 1, ...lance } as LancePife].slice(-LANCES);
};
const copiar = (p: Pife): Pife => ({ ...p, maos: p.maos.map((m) => [...m]), monte: [...p.monte], lixo: [...p.lixo] });

export function comprar(antes: Pife, lugar: number, de: unknown, sortear: Sorteador = sorteadorSeguro): Pife | string {
  if (antes.fim) return 'A rodada já terminou.';
  if (antes.vez !== lugar) return 'Ainda não é a sua vez.';
  if (antes.passo !== 'comprar') return 'Você já comprou. Agora descarte uma carta.';
  const p = copiar(antes);
  if (de === 'lixo') {
    const ficha = p.lixo.pop();
    if (ficha === undefined) return 'O lixo está vazio.';
    p.maos[lugar].push(ficha);
    anotar(p, { tipo: 'comprou', lugar, de: 'lixo', ficha });
  } else {
    if (!p.monte.length) {
      // A carta de cima continua no lixo; o resto volta embaralhado.
      const cima = p.lixo.pop()!;
      p.monte = embaralhar(p.lixo, sortear);
      p.lixo = [cima];
      anotar(p, { tipo: 'virou', lugar });
    }
    p.maos[lugar].push(p.monte.pop()!);
    anotar(p, { tipo: 'comprou', lugar, de: 'monte' });
  }
  p.passo = 'descartar';
  return p;
}

export function descartar(antes: Pife, lugar: number, ficha: unknown): Pife | string {
  if (antes.fim) return 'A rodada já terminou.';
  if (antes.vez !== lugar) return 'Ainda não é a sua vez.';
  if (antes.passo !== 'descartar') return 'Compre uma carta antes de descartar.';
  if (typeof ficha !== 'number' || !antes.maos[lugar].includes(ficha)) return 'Essa carta não está na sua mão.';
  const p = copiar(antes);
  p.maos[lugar] = sem(p.maos[lugar], [ficha]);
  p.lixo.push(ficha);
  p.vez = (lugar + 1) % p.maos.length;
  p.passo = 'comprar';
  anotar(p, { tipo: 'descartou', lugar, ficha });
  return p;
}

/**
 * As dez cartas com que o lugar poderia bater agora: as que tem, na vez dele, ou as nove com a de cima do lixo. Esta vale
 * para qualquer um, até o próximo comprar, menos para quem acabou de jogar a carta fora.
 */
function asDez(p: Pife, lugar: number): Ficha[] | null {
  if (p.fim) return null;
  if (p.passo === 'descartar') return p.vez === lugar ? p.maos[lugar] : null;
  const cima = p.lixo.at(-1);
  const quemJogou = (p.vez + p.maos.length - 1) % p.maos.length;
  return cima === undefined || lugar === quemJogou ? null : [...p.maos[lugar], cima];
}

export function podeBater(p: Pife, lugar: number) {
  const dez = asDez(p, lugar);
  return dez && baterCom(dez);
}

export function bater(antes: Pife, lugar: number): Pife | string {
  if (antes.fim) return 'A rodada já terminou.';
  const jogo = podeBater(antes, lugar);
  if (!jogo) return 'Suas cartas ainda não fecham todas em trincas e sequências.';
  const p = copiar(antes);
  if (p.passo === 'comprar') {
    // Entra no histórico como qualquer compra: a mesa mostra a carta indo do lixo para a mão de quem bateu.
    const ficha = p.lixo.pop()!;
    p.maos[lugar].push(ficha);
    p.passo = 'descartar';
    anotar(p, { tipo: 'comprou', lugar, de: 'lixo', ficha });
  }
  // Com as dez cartas vale o dobro.
  p.fim = { lugar, ...jogo, foraDaVez: antes.vez !== lugar, pontos: jogo.sobra === null ? 2 : 1 };
  return p;
}

/** A próxima jogada do computador no lugar de `lugar`, que está na vez. */
export function jogadaDoComputador(p: Pife, lugar: number): { tipo: 'bater' } | { tipo: 'comprar'; de: 'monte' | 'lixo' } | { tipo: 'descartar'; ficha: Ficha } {
  if (podeBater(p, lugar)) return { tipo: 'bater' };
  const mao = p.maos[lugar];
  const semUma = (cartas: Ficha[]) => cartas.map((ficha) => ({ ficha, nota: arrumar(sem(cartas, [ficha])).nota })).reduce((a, b) => (b.nota > a.nota ? b : a));
  if (p.passo === 'descartar') return { tipo: 'descartar', ficha: semUma(mao).ficha };
  const cima = p.lixo.at(-1);
  // Do lixo só o que fecha jogo: pegar um par mostra a todos o que ele procura.
  const fecha = cima !== undefined && semUma([...mao, cima]).nota >= arrumar(mao).nota + 7;
  return { tipo: 'comprar', de: fecha ? 'lixo' : 'monte' };
}

/** O que um lugar pode ver. Sem lugar, é quem só assiste. As outras mãos só aparecem no fim. */
export function verPife(p: Pife, lugar: number | null) {
  const jogo = lugar === null ? null : podeBater(p, lugar);
  return {
    mao: lugar === null ? null : p.maos[lugar],
    quantas: p.maos.map((m) => m.length),
    monte: p.monte.length,
    /** As de cima do lixo, a última é a que dá para pegar. */
    lixo: p.lixo.slice(-3),
    noLixo: p.lixo.length,
    passo: p.passo,
    /** Dá para bater agora. `foraDaVez`: com a carta que está no lixo, antes de o próximo comprar. */
    bater: jogo && { foraDaVez: p.vez !== lugar, comAsDez: jogo.sobra === null },
    lances: p.lances,
    fim: p.fim && { ...p.fim, maos: p.maos },
  };
}
export type VisaoPife = ReturnType<typeof verPife>;
