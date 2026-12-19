/**
 * Zás. Cartas de quatro cores, do 0 ao 9, com +2, bloqueio e inverte, mais coringa e +4; sete para cada um. Na vez, joga uma
 * carta da cor que vale ou do mesmo número ou símbolo; o coringa e o +4 vão em cima de qualquer uma, e quem joga escolhe a
 * cor. O bloqueio faz o próximo perder a vez e o inverte vira o sentido do jogo. Quem não tem o que jogar compra uma; se ela
 * servir, pode jogar, senão a vez passa. O +2 e o +4 fazem o próximo comprar e perder a vez; se a sala deixar, acumulam: o
 * próximo responde com outro (+2 em cima de +2, +4 em cima de qualquer um) e passa a conta adiante. Também à escolha da
 * sala: o 0 roda as mãos e o 7 troca de mão com quem jogou escolher. Ganha quem ficar sem cartas.
 * TypeScript puro: cada jogada devolve uma partida nova.
 */

import { sorteadorSeguro, type Sorteador } from '../bingo';
import { embaralhar, todas } from './baralho';

export const CORES = ['vermelho', 'azul', 'amarelo', 'verde'] as const;
export type Cor = (typeof CORES)[number];
export const ehCor = (x: unknown): x is Cor => CORES.some((c) => c === x);

/* ─────────────── As regras da sala ─────────────── */

export type RegrasZas = {
  /** O +2 e o +4 acumulam: o próximo responde com outro e passa a conta adiante. Desligado, o próximo só compra. */
  acumula: boolean;
  /** Quem joga o 0 faz todas as mãos andarem uma casa, no sentido do jogo. */
  zeroRoda: boolean;
  /** Quem joga o 7 troca de mão com quem escolher. */
  seteTroca: boolean;
};
/** As de sempre, e as das salas abertas antes de dar para escolher. */
export const REGRAS_PADRAO: RegrasZas = { acumula: true, zeroRoda: false, seteTroca: false };

/** Confere as regras vindas da tela. O que não serve vira o de sempre. */
export function lerRegras(bruto: unknown): RegrasZas {
  const x = (bruto ?? {}) as Partial<Record<keyof RegrasZas, unknown>>;
  return { acumula: x.acumula !== false, zeroRoda: x.zeroRoda === true, seteTroca: x.seteTroca === true };
}

/** As regras em frases curtas, para a espera e o "Como se joga". */
export function resumoDasRegras(r: RegrasZas): string[] {
  return [r.acumula ? 'O +2 e o +4 acumulam' : 'O +2 e o +4 não acumulam', ...(r.zeroRoda ? ['O 0 roda as mãos'] : []), ...(r.seteTroca ? ['O 7 troca de mão'] : [])];
}

/* ─────────────── As cartas ─────────────── */

/**
 * São 108 cartas, cada uma um número de 0 a 107. Em cada cor, 21: um 0, dois de cada número do 1 ao 9 e dois +2. Depois,
 * quatro coringas e quatro +4 e, por fim, dois bloqueios e dois inverte de cada cor. Esses dois vieram depois e ficaram no
 * fim: as outras cartas não mudaram de número, e uma rodada que já estava na mesa segue igual. O que cada uma é sai de
 * `cartaDe`.
 */
export type Ficha = number;
const POR_COR = 21;
const COLORIDAS = CORES.length * POR_COR;
/** Onde começam os bloqueios; os inverte vêm logo depois, oito de cada. */
const ACOES = COLORIDAS + 8;
const FICHAS = ACOES + 16;

export type CartaZas = { tipo: 'numero'; cor: Cor; numero: number } | { tipo: 'mais2' | 'bloqueio' | 'inverte'; cor: Cor } | { tipo: 'coringa' } | { tipo: 'mais4' };

export function cartaDe(f: Ficha): CartaZas {
  if (f >= ACOES) return { tipo: f < ACOES + 8 ? 'bloqueio' : 'inverte', cor: CORES[Math.floor(((f - ACOES) % 8) / 2)] };
  if (f >= COLORIDAS) return f < COLORIDAS + 4 ? { tipo: 'coringa' } : { tipo: 'mais4' };
  const cor = CORES[Math.floor(f / POR_COR)];
  const k = f % POR_COR;
  if (k >= 19) return { tipo: 'mais2', cor };
  return { tipo: 'numero', cor, numero: k === 0 ? 0 : ((k - 1) % 9) + 1 };
}

/** A cor impressa na carta. O coringa e o +4 não têm: a cor deles é a que quem jogou escolheu. */
export const corDe = (f: Ficha): Cor | null => {
  const c = cartaDe(f);
  return 'cor' in c ? c.cor : null;
};
export const escolheCor = (f: Ficha) => f >= COLORIDAS && f < ACOES;
/** Quantas cartas a carta faz o próximo comprar. */
export const fazComprar = (f: Ficha) => ({ numero: 0, coringa: 0, bloqueio: 0, inverte: 0, mais2: 2, mais4: 4 })[cartaDe(f).tipo];
/** O número da carta, ou null se ela não é de número. */
export const numeroDe = (f: Ficha) => {
  const c = cartaDe(f);
  return c.tipo === 'numero' ? c.numero : null;
};

export const NOME_COR: Record<Cor, string> = { vermelho: 'Vermelho', azul: 'Azul', amarelo: 'Amarelo', verde: 'Verde' };
/** "7 azul", "+2 verde", "bloqueio azul", "coringa", "+4". */
export function nomeDaCarta(f: Ficha) {
  const c = cartaDe(f);
  if (c.tipo === 'coringa') return 'coringa';
  if (c.tipo === 'mais4') return '+4';
  if (c.tipo === 'bloqueio' || c.tipo === 'inverte') return `${c.tipo} ${c.cor}`;
  return `${c.tipo === 'numero' ? c.numero : '+2'} ${c.cor}`;
}

export const NA_MAO = 7;

/** 1: cada um passa a vez para o lugar seguinte; -1: para o anterior. O inverte troca um pelo outro. */
export type Sentido = 1 | -1;

/** O que cada um fez, para a tela contar. `n` só cresce. */
export type LanceZas = { n: number; lugar: number } & (
  | {
      tipo: 'baixou';
      ficha: Ficha;
      /** A que vale depois dela. */
      cor: Cor;
      /** Quanto o próximo tem para comprar se não responder. */
      acumulado: number;
      /** O inverte: o sentido novo. */
      sentido?: Sentido;
      /** Quem perdeu a vez: o do bloqueio ou, em dois, o do inverte. */
      pulou?: number;
      /** O 7: com quem trocou de mão. */
      trocou?: number;
      /** O 0: as mãos andaram uma casa, no sentido do jogo. */
      rodou?: true;
    }
  /** `castigo`: pagou o +2 ou o +4 e perdeu a vez. */
  | { tipo: 'comprou'; quantas: number; castigo: boolean }
  | { tipo: 'passou' }
  /** O monte acabou: as cartas da mesa, menos a de cima, foram embaralhadas e viraram monte. */
  | { tipo: 'virou' }
);

export type FimZas = {
  /** Nulo: acabaram as cartas para comprar, ninguém tinha o que jogar e as menores mãos empataram. */
  lugar: number | null;
  /** Ficou sem cartas. Falso: o jogo travou e levou quem tinha menos. */
  bateu: boolean;
  pontos: number;
};

export type Zas = {
  maos: Ficha[][];
  /** A última é a de cima, aqui e na mesa. */
  monte: Ficha[];
  mesa: Ficha[];
  /** A cor que vale agora: a da carta de cima ou, depois de coringa e +4, a escolhida. */
  cor: Cor;
  /** O +2 e o +4 que o da vez paga se não responder. */
  acumulado: number;
  vez: number;
  /** A carta que o da vez acabou de comprar e que serve: ou joga essa, ou passa. */
  comprada: Ficha | null;
  /** Quantos seguidos passaram sem ter de onde comprar. Com todos, o jogo travou. */
  travados: number;
  lances: LanceZas[];
  fim: FimZas | null;
  /** Faltando (rodada de antes do inverte), 1. */
  sentido?: Sentido;
  /** Faltando (rodada de antes de dar para escolher), as de sempre. */
  regras?: RegrasZas;
};

const LANCES = 16;

export const sentidoDe = (p: Pick<Zas, 'sentido'>): Sentido => p.sentido ?? 1;
export const regrasDe = (p: Pick<Zas, 'regras'>): RegrasZas => p.regras ?? REGRAS_PADRAO;

export function darZas(pessoas: number, comeca: number | null, sortear: Sorteador = sorteadorSeguro, regras: RegrasZas = REGRAS_PADRAO): Zas {
  const monte = embaralhar(todas(FICHAS), sortear);
  const maos = Array.from({ length: pessoas }, () => monte.splice(0, NA_MAO));
  // A mesa abre com um número: começar com +2, bloqueio ou coringa deixaria a primeira vez sem regra clara.
  const [abre] = monte.splice(
    monte.findLastIndex((f) => cartaDe(f).tipo === 'numero'),
    1,
  );
  return {
    maos,
    monte,
    mesa: [abre],
    cor: corDe(abre)!,
    acumulado: 0,
    vez: comeca ?? sortear(pessoas),
    comprada: null,
    travados: 0,
    lances: [],
    fim: null,
    sentido: 1,
    regras,
  };
}

/* ─────────────── O que serve ─────────────── */

/** A carta pode ir em cima da mesa agora, pela regra. Não olha de quem é a vez. */
export function serve(p: Zas, f: Ficha) {
  const carta = cartaDe(f);
  const cima = cartaDe(p.mesa.at(-1)!);
  if (p.acumulado > 0) return regrasDe(p).acumula && (carta.tipo === 'mais4' || (carta.tipo === 'mais2' && cima.tipo === 'mais2'));
  if (carta.tipo === 'coringa' || carta.tipo === 'mais4') return true;
  if (carta.cor === p.cor) return true;
  if (carta.tipo === 'numero') return cima.tipo === 'numero' && cima.numero === carta.numero;
  // +2 em cima de +2, bloqueio em cima de bloqueio, inverte em cima de inverte.
  return carta.tipo === cima.tipo;
}

/** As cartas que o lugar pode jogar agora. Fora da vez, nenhuma; depois de comprar, só a que veio. */
export function jogaveis(p: Zas, lugar: number): Ficha[] {
  if (p.fim || p.vez !== lugar) return [];
  if (p.comprada !== null) return [p.comprada];
  return p.maos[lugar].filter((f) => serve(p, f));
}

/** Por cor e, dentro dela, pelo número, com o +2, o bloqueio e o inverte no fim; o coringa e o +4 por último. */
export function emOrdem(cartas: Ficha[]): Ficha[] {
  const peso = (f: Ficha) => {
    const c = cartaDe(f);
    if (!('cor' in c)) return 1000 + f;
    return CORES.indexOf(c.cor) * 100 + (c.tipo === 'numero' ? c.numero : { mais2: 50, bloqueio: 60, inverte: 70 }[c.tipo]);
  };
  return [...cartas].sort((a, b) => peso(a) - peso(b) || a - b);
}

/** O 7 desta sala troca de mão, e ainda sobra carta para trocar: com a última, quem joga bate. */
export const trocaDeMao = (p: Zas, lugar: number, f: Ficha) => regrasDe(p).seteTroca && numeroDe(f) === 7 && p.maos[lugar].length > 1;
/** O 0 desta sala roda as mãos. */
export const rodaAsMaos = (p: Zas, f: Ficha) => regrasDe(p).zeroRoda && numeroDe(f) === 0;

/* ─────────────── As jogadas ─────────────── */

type Solto<T> = T extends unknown ? Omit<T, 'n'> : never;
type Baixou = Extract<Solto<LanceZas>, { tipo: 'baixou' }>;
const anotar = (p: Zas, lance: Solto<LanceZas>) => {
  p.lances = [...p.lances, { n: (p.lances.at(-1)?.n ?? 0) + 1, ...lance } as LanceZas].slice(-LANCES);
};
const copiar = (p: Zas): Zas => ({ ...p, maos: p.maos.map((m) => [...m]), monte: [...p.monte], mesa: [...p.mesa] });
/** Quem joga `passos` vezes depois de `lugar`, no sentido do jogo. */
export function proximo(p: Pick<Zas, 'sentido'> & { maos: unknown[] }, lugar: number, passos = 1) {
  const n = p.maos.length;
  return (((lugar + sentidoDe(p) * passos) % n) + n) % n;
}
/** Quem jogou antes de `lugar`: de quem ele recebe a mão quando o 0 roda. */
export const anterior = (p: Pick<Zas, 'sentido'> & { maos: unknown[] }, lugar: number) => proximo(p, lugar, -1);

function naVez(p: Zas, lugar: number) {
  if (p.fim) return 'A rodada já terminou.';
  if (p.vez !== lugar) return 'Ainda não é a sua vez.';
  return null;
}

/** A vez vai para `lugar`. */
function darVez(p: Zas, lugar: number) {
  p.comprada = null;
  p.vez = lugar;
}
/** A vez passa adiante. */
const passarA = (p: Zas, lugar: number) => darVez(p, proximo(p, lugar));

/** `com`: com o 7 que troca de mão, o lugar com quem trocar. */
export function jogar(antes: Zas, lugar: number, ficha: unknown, cor: unknown, com: unknown = null): Zas | string {
  const fora = naVez(antes, lugar);
  if (fora) return fora;
  if (typeof ficha !== 'number' || !antes.maos[lugar].includes(ficha)) return 'Essa carta não está na sua mão.';
  if (antes.comprada !== null && ficha !== antes.comprada) return 'Depois de comprar, só dá para jogar a carta que veio. Ou passe a vez.';
  if (!serve(antes, ficha)) {
    if (antes.acumulado === 0) return 'Essa não serve: jogue uma da mesma cor, do mesmo número ou do mesmo símbolo.';
    if (!regrasDe(antes).acumula) return `Nesta sala o +2 e o +4 não acumulam: compre ${antes.acumulado}.`;
    const cima = cartaDe(antes.mesa.at(-1)!);
    return `Para não comprar ${antes.acumulado}, só ${cima.tipo === 'mais2' ? 'com +2 ou +4' : 'com outro +4'}.`;
  }
  if (escolheCor(ficha) && !ehCor(cor)) return 'Escolha a cor.';
  const troca = trocaDeMao(antes, lugar, ficha);
  if (troca && !(typeof com === 'number' && Number.isInteger(com) && com >= 0 && com < antes.maos.length && com !== lugar)) return 'Escolha com quem trocar de mão.';

  const p = copiar(antes);
  const carta = cartaDe(ficha);
  p.maos[lugar] = p.maos[lugar].filter((f) => f !== ficha);
  p.mesa.push(ficha);
  p.cor = corDe(ficha) ?? (cor as Cor);
  p.acumulado += fazComprar(ficha);
  p.travados = 0;
  const lance: Baixou = { tipo: 'baixou', lugar, ficha, cor: p.cor, acumulado: p.acumulado };
  if (!p.maos[lugar].length) {
    anotar(p, lance);
    p.comprada = null;
    p.fim = { lugar, bateu: true, pontos: 1 };
    return p;
  }

  let vez = proximo(p, lugar);
  if (carta.tipo === 'inverte') {
    p.sentido = -sentidoDe(p) as Sentido;
    lance.sentido = p.sentido;
    // Em dois, inverter é o mesmo que bloquear: a vez volta para quem jogou.
    if (p.maos.length === 2) {
      lance.pulou = vez;
      vez = lugar;
    } else vez = proximo(p, lugar);
  } else if (carta.tipo === 'bloqueio') {
    lance.pulou = vez;
    vez = proximo(p, vez);
  } else if (troca) {
    const outro = com as number;
    [p.maos[lugar], p.maos[outro]] = [p.maos[outro], p.maos[lugar]];
    lance.trocou = outro;
  } else if (rodaAsMaos(p, ficha)) {
    // Cada mão vai para o próximo: quem jogou fica com a de quem jogou antes dele.
    p.maos = p.maos.map((_, i) => p.maos[anterior(p, i)]);
    lance.rodou = true;
  }
  anotar(p, lance);
  darVez(p, vez);
  return p;
}

/** As cartas da mesa, menos a de cima, voltam embaralhadas para o monte. */
function virar(p: Zas, lugar: number, sortear: Sorteador) {
  const cima = p.mesa.pop()!;
  p.monte = [...embaralhar(p.mesa, sortear), ...p.monte];
  p.mesa = [cima];
  anotar(p, { tipo: 'virou', lugar });
}

/** Compra uma ou, com +2 e +4 na mesa, todas elas. */
export function comprar(antes: Zas, lugar: number, sortear: Sorteador = sorteadorSeguro): Zas | string {
  const fora = naVez(antes, lugar);
  if (fora) return fora;
  if (antes.comprada !== null) return 'Você já comprou. Jogue a carta que veio ou passe a vez.';
  const p = copiar(antes);
  const castigo = p.acumulado > 0;
  const devia = Math.max(1, p.acumulado);
  if (p.monte.length < devia && p.mesa.length > 1) virar(p, lugar, sortear);
  const quantas = Math.min(devia, p.monte.length);
  p.acumulado = 0;

  if (!quantas) {
    // Não há de onde comprar: passa. Se todos passaram assim, ninguém mais joga.
    p.travados++;
    anotar(p, { tipo: 'passou', lugar });
    passarA(p, lugar);
    if (p.travados >= p.maos.length) travar(p);
    return p;
  }
  p.travados = 0;
  const veio = p.monte.splice(-quantas).reverse();
  p.maos[lugar].push(...veio);
  anotar(p, { tipo: 'comprou', lugar, quantas, castigo });
  if (castigo) passarA(p, lugar);
  // A que veio serve: fica a escolha de jogar. Não serve: a vez passa sozinha.
  else if (serve(p, veio[0])) p.comprada = veio[0];
  else {
    anotar(p, { tipo: 'passou', lugar });
    passarA(p, lugar);
  }
  return p;
}

/** Comprou, a carta servia, e prefere guardar. */
export function passar(antes: Zas, lugar: number): Zas | string {
  const fora = naVez(antes, lugar);
  if (fora) return fora;
  if (antes.comprada === null) return 'Compre uma carta antes de passar a vez.';
  const p = copiar(antes);
  anotar(p, { tipo: 'passou', lugar });
  passarA(p, lugar);
  return p;
}

/** Ninguém tem o que jogar nem de onde comprar: leva quem tem menos cartas. Empate, ninguém leva. */
function travar(p: Zas) {
  const menor = Math.min(...p.maos.map((m) => m.length));
  const com = p.maos.flatMap((m, i) => (m.length === menor ? [i] : []));
  p.fim = { lugar: com.length === 1 ? com[0] : null, bateu: false, pontos: com.length === 1 ? 1 : 0 };
}

/* ─────────────── O computador ─────────────── */

export type JogadaZas = { tipo: 'jogar'; ficha: Ficha; cor: Cor | null; com: number | null } | { tipo: 'comprar' } | { tipo: 'passar' };

/** A cor de que ele tem mais cartas, sem contar `tirando`. Empate: a primeira. */
function corPreferida(mao: Ficha[], tirando: Ficha): Cor {
  const quantas = CORES.map((c) => mao.filter((f) => f !== tirando && corDe(f) === c).length);
  return CORES[quantas.indexOf(Math.max(...quantas))];
}

/** Com quem trocar de mão: quem tem menos cartas; no empate, quem joga primeiro depois dele. */
export function melhorTroca(p: Zas, lugar: number) {
  let melhor = proximo(p, lugar);
  for (let i = 2; i < p.maos.length; i++) {
    const outro = proximo(p, lugar, i);
    if (p.maos[outro].length < p.maos[melhor].length) melhor = outro;
  }
  return melhor;
}

/** A próxima jogada do computador no lugar `lugar`, que está na vez. */
export function jogadaDoComputador(p: Zas, lugar: number): JogadaZas {
  const mao = p.maos[lugar];
  const podem = jogaveis(p, lugar);
  if (!podem.length) return p.comprada === null ? { tipo: 'comprar' } : { tipo: 'passar' };
  const quaseBatendo = p.maos[proximo(p, lugar)].length <= 2;
  const alvo = melhorTroca(p, lugar);
  const cores = CORES.map((c) => mao.filter((f) => corDe(f) === c).length);
  /** Quanto menor, melhor jogar agora. */
  const custo = (f: Ficha) => {
    const t = cartaDe(f).tipo;
    // Respondendo ao acumulado, o +2 basta: o +4 fica para depois.
    if (p.acumulado > 0) return t === 'mais2' ? 0 : 1;
    // Trocar ou rodar a mão vale a pena quando a que vem é menor que a que fica; senão, só se não houver outra.
    if (trocaDeMao(p, lugar, f)) return p.maos[alvo].length < mao.length - 1 ? -3 : 40;
    if (rodaAsMaos(p, f)) return p.maos[anterior(p, lugar)].length < mao.length - 1 ? -3 : 40;
    // O próximo está quase batendo: hora de fazê-lo comprar ou perder a vez.
    if (quaseBatendo) {
      if (t === 'mais2') return -2;
      if (t === 'bloqueio' || (t === 'inverte' && p.maos.length === 2)) return -1.5;
      if (t === 'mais4') return -1;
    }
    // Coringa e +4 servem em qualquer situação: ficam para quando nada mais servir.
    if (t === 'coringa') return 50;
    if (t === 'mais4') return 60;
    // Da cor de que tem mais, para continuar tendo o que jogar.
    const cor = corDe(f)!;
    return 10 - cores[CORES.indexOf(cor)] + (t === 'numero' ? 0 : 0.5);
  };
  const ficha = podem.reduce((a, b) => (custo(b) < custo(a) ? b : a));
  return { tipo: 'jogar', ficha, cor: escolheCor(ficha) ? corPreferida(mao, ficha) : null, com: trocaDeMao(p, lugar, ficha) ? alvo : null };
}

/* ─────────────── O que cada um vê ─────────────── */

/** O que um lugar pode ver. Sem lugar, é quem só assiste. As outras mãos só aparecem no fim. */
export function verZas(p: Zas, lugar: number | null) {
  const minha = lugar !== null && p.vez === lugar && !p.fim;
  return {
    mao: lugar === null ? null : p.maos[lugar],
    quantas: p.maos.map((m) => m.length),
    monte: p.monte.length,
    /** As de cima da mesa; a última é a que vale. */
    mesa: p.mesa.slice(-4),
    naMesa: p.mesa.length,
    cor: p.cor,
    acumulado: p.acumulado,
    sentido: sentidoDe(p),
    regras: regrasDe(p),
    /** O que dá para jogar agora, na vez de quem vê. */
    servem: minha ? jogaveis(p, lugar) : [],
    comprada: minha ? p.comprada : null,
    lances: p.lances,
    fim: p.fim && { ...p.fim, maos: p.maos },
  };
}
export type VisaoZas = ReturnType<typeof verZas>;
