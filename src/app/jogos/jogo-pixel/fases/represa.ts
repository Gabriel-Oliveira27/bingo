import { acende, BASE, janelas, naTela, pintar, placa, repetirLonge } from './pincel';
import { APAGADO, creme, CREME, type Fase, type Kit, type Mapa, VERMELHO } from './tipos';

/* A represa: a barragem rachou e, de tempos em tempos, solta uma tromba d'água que atravessa o vale inteiro. */

type Casa = { x: number; w: number; h: number; tipo: 'laje' | 'madeira' | 'armazem' | 'igreja'; placa?: string };
/** As de madeira são as baixas: a tromba que passa por cima leva junto. */
const CASAS: Casa[] = [
  { x: 196, w: 58, h: 26, tipo: 'madeira' },
  { x: 296, w: 62, h: 72, tipo: 'laje', placa: 'MERCEARIA' },
  { x: 384, w: 56, h: 64, tipo: 'laje' },
  { x: 470, w: 50, h: 30, tipo: 'madeira' },
  { x: 600, w: 104, h: 60, tipo: 'armazem', placa: 'COOPERATIVA' },
  { x: 740, w: 52, h: 24, tipo: 'madeira' },
  { x: 830, w: 68, h: 70, tipo: 'igreja' },
  { x: 940, w: 56, h: 32, tipo: 'madeira' },
];
/** A torre da igreja: mais alta que a nave. */
const TORRE_IGREJA = { w: 16, h: 116 };
/** A barragem: a face de baixo sobe do pé até a crista; atrás dela, a água da represa. */
const PE = 1140;
const CRISTA = { de: 1206, ate: 1262, altura: 138 };
const LAGO = 120;
const RACHA = { x: 1172, altura: 66 };
/** O jorro da rachadura, de s = 0 (na barragem) até cair no vale. */
const jorro = (s: number) => ({ x: RACHA.x - 64 * s, altura: RACHA.altura + 18 * s - 72 * s * s });
const FIM_JORRO = 1.09;
/** A tromba: nasce no pé da barragem e corre para a base, até quebrar no morro. */
const TROMBA = { primeira: 34, aviso: 3.6, vel: 80, alto: 50, nasce: PE - 6, morre: 180 };
const CONVES = 78;
/** O que sobra acima do telhado no desenho (caixa d'água, cruz) e abaixo da água. */
const SOBRA = 22;
const FUNDO = 80;

const alturaDaCasa = (c: Casa, x: number) => {
  if (c.tipo !== 'igreja') return c.h;
  if (x < c.x + TORRE_IGREJA.w) return TORRE_IGREJA.h;
  return c.h - Math.abs(x - (c.x + TORRE_IGREJA.w + (c.w - TORRE_IGREJA.w) / 2)) * 0.18;
};
const topoDaCasa = (c: Casa) => (c.tipo === 'igreja' ? TORRE_IGREJA.h : c.h);
/** O morro da base, dos dois lados dela. */
const morroEsq = (x: number) => 38 - Math.max(0, (-140 - x) / 190) ** 1.6 * 44 + 2 * Math.sin(x * 0.07);
const morroDir = (x: number) => 38 - Math.max(0, (x - 112) / 66) ** 1.4 * 46;

function desenharCasa(k: Kit, c: Casa) {
  const topo = topoDaCasa(c);
  const sobra = c.tipo === 'madeira' ? 3 : 0;
  const w = c.w + sobra * 2;
  const { c: tela, g } = pintar(k, w, SOBRA + topo + FUNDO, (px, y) => {
    const x = px - sobra;
    const a = SOBRA + topo - y;
    const telhado = alturaDaCasa(c, c.x + Math.max(0, Math.min(c.w - 1, x)));
    const d = Math.round(telhado) - a;
    if (d < 0) return null;
    if (c.tipo === 'madeira') {
      // Telhado de zinco com beiral, parede de tábua em pé.
      if (d === 0) return 6;
      if (d < 3) return x % 3 === 0 ? 4.6 : 3;
      if (x < 0 || x >= c.w) return null;
      if (d === 3) return 0.2;
      if (x === 0 || x === c.w - 1) return 1.8;
      return (x % 5 === 0 ? 0.35 : 1.25) + (k.hash(x * 2.3 + y * 0.31 + c.x) - 0.5) * 0.5 - d * 0.004;
    }
    if (x < 0 || x >= c.w) return null;
    if (c.tipo === 'igreja' && x === TORRE_IGREJA.w - 1 && a < TORRE_IGREJA.h) return 2.6;
    if (d === 0) return 7;
    if (d < 3) return 3.6;
    if (x === 0 || x === c.w - 1) return 2.2;
    if (c.tipo === 'armazem') return (x % 4 === 0 ? 1.5 : 0.75) - d * 0.003;
    return (x < c.w * 0.3 ? 0.9 : 0.5) + (k.hash(x * 1.3 + y * 7.7 + c.x) < 0.06 ? 0.9 : 0);
  });
  const chao = SOBRA + topo; // a linha d'água no desenho
  const linha = (a: number) => chao - a;
  if (c.tipo === 'laje') {
    janelas(k, g, 0, linha(c.h) + (c.placa ? 17 : 5), c.w, c.h + FUNDO - 20, c.x, 0.3);
    if (c.placa) placa(k, g, c.placa, Math.round((c.w - c.placa.length * 6 - 5) / 2), linha(c.h) + 5);
    // Caixa d'água no canto da laje.
    const cx = c.x % 2 ? 4 : c.w - 18;
    g.fillStyle = '#b9b29a';
    g.fillRect(cx, linha(c.h) - 9, 14, 8);
    g.fillStyle = CREME;
    g.fillRect(cx - 1, linha(c.h) - 10, 16, 2);
    g.fillStyle = creme(0.35);
    g.fillRect(cx + 10, linha(c.h) - 8, 3, 7);
  } else if (c.tipo === 'madeira') {
    // Porta e janela de madeira, com luz de lampião.
    const s = sobra;
    g.fillStyle = '#050505';
    g.fillRect(s + Math.round(c.w * 0.62), linha(c.h) + 7, 9, 16);
    g.fillRect(s + 7, linha(c.h) + 8, 10, 8);
    g.fillStyle = creme(0.55);
    g.fillRect(s + 9, linha(c.h) + 10, 3, 4);
    g.fillStyle = creme(0.3);
    g.fillRect(s + 7, linha(c.h) + 12, 10, 1);
  } else if (c.tipo === 'armazem') {
    if (c.placa) placa(k, g, c.placa, Math.round((c.w - c.placa.length * 6 - 5) / 2), linha(c.h) + 5);
    // O portão grande e as janelas altas.
    g.strokeStyle = creme(0.5);
    g.strokeRect(Math.round(c.w / 2) - 17.5, linha(c.h) + 22.5, 34, 60);
    g.fillStyle = creme(0.22);
    k.ln(g, Math.round(c.w / 2) - 17, linha(c.h) + 23, Math.round(c.w / 2) + 16, linha(c.h) + 82);
    k.ln(g, Math.round(c.w / 2) + 16, linha(c.h) + 23, Math.round(c.w / 2) - 17, linha(c.h) + 82);
    for (const x of [6, 18, c.w - 28, c.w - 16]) {
      g.fillStyle = k.hash(x + c.x) < 0.5 ? creme(0.75) : '#050505';
      g.fillRect(x, linha(c.h) + 22, 8, 6);
    }
  } else {
    // Torre do sino com a cruz, nave com janelas altas e a porta.
    const t = TORRE_IGREJA;
    g.fillStyle = CREME;
    g.fillRect(7, linha(t.h) - 16, 2, 16);
    g.fillRect(4, linha(t.h) - 12, 8, 2);
    g.fillStyle = '#050505';
    g.fillRect(3, linha(t.h) + 8, 10, 14);
    g.fillStyle = creme(0.75);
    g.fillRect(6, linha(t.h) + 13, 4, 5);
    g.fillRect(5, linha(t.h) + 18, 6, 2);
    for (const x of [t.w + 8, t.w + 22, t.w + 36]) {
      g.fillStyle = '#050505';
      g.fillRect(x, linha(c.h) + 14, 6, 18);
      g.fillRect(x + 1, linha(c.h) + 13, 4, 1);
      g.fillStyle = creme(0.4 + k.hash(x) * 0.4);
      g.fillRect(x + 2, linha(c.h) + 16, 2, 14);
    }
    g.fillStyle = '#050505';
    g.fillRect(Math.round(t.w + (c.w - t.w) / 2) - 5, linha(c.h) + 40, 11, 20);
  }
  return tela;
}

/** A barragem de concreto, com a rachadura, o guarda-corpo e os postes da crista. */
const B0 = PE - 12;
const B1 = CRISTA.ate + 6;
const ALTO_BARRAGEM = CRISTA.altura + 26;
function desenharBarragem(k: Kit) {
  const { c, g } = pintar(k, B1 - B0, ALTO_BARRAGEM + FUNDO, (px, y) => {
    const x = B0 + px;
    const a = ALTO_BARRAGEM - y;
    if (x < PE - 12) return null;
    if (x > CRISTA.ate) return a <= CRISTA.altura ? (x === CRISTA.ate + 1 ? 4 : 1.6 - (CRISTA.altura - a) * 0.006) : null;
    const face = x < CRISTA.de ? ((x - PE) / (CRISTA.de - PE)) * CRISTA.altura : CRISTA.altura;
    const d = face - a;
    if (d < 0) return null;
    if (a >= CRISTA.altura - 1 && x >= CRISTA.de) return a === CRISTA.altura ? 7 : 5;
    if (d < 1.2) return 6.2;
    if (d < 2.4) return 4.6;
    // Concreto em blocos: juntas de concretagem e manchas de água que escorre.
    const junta = a % 14 === 0 || (Math.floor(a / 14) % 2 ? (x + 3) % 22 === 0 : x % 22 === 0);
    const molhado = Math.abs(x - RACHA.x + 6 + Math.sin(a * 0.2) * 2) < 6 && a < RACHA.altura ? 1.2 : 0;
    return Math.max(0.4, 3.3 - (CRISTA.altura - a) * 0.011 - (junta ? 1.1 : 0) - molhado + (k.hash(x * 1.9 + y * 3.7) - 0.5) * 0.5);
  });
  const X = (x: number) => x - B0;
  const Y = (a: number) => ALTO_BARRAGEM - a;
  // A rachadura, da crista até onde a água fura.
  g.fillStyle = '#050505';
  const racha: [number, number][] = [[1214, 138], [1206, 126], [1201, 112], [1192, 104], [1188, 92], [1180, 82], [1176, 72], [RACHA.x, RACHA.altura]];
  for (let i = 1; i < racha.length; i++) {
    k.ln(g, X(racha[i - 1][0]), Y(racha[i - 1][1]), X(racha[i][0]), Y(racha[i][1]));
    k.ln(g, X(racha[i - 1][0]) + 1, Y(racha[i - 1][1]), X(racha[i][0]) + 1, Y(racha[i][1]));
  }
  k.ln(g, X(1192), Y(104), X(1200), Y(96));
  k.ln(g, X(1180), Y(82), X(1186), Y(74));
  g.fillRect(X(RACHA.x) - 3, Y(RACHA.altura) - 3, 7, 6);
  // Guarda-corpo e postes de luz na crista.
  g.fillStyle = creme(0.5);
  for (let x = CRISTA.de; x <= CRISTA.ate; x += 6) g.fillRect(X(x), Y(CRISTA.altura) - 6, 1, 6);
  g.fillRect(X(CRISTA.de), Y(CRISTA.altura) - 6, CRISTA.ate - CRISTA.de + 1, 1);
  g.fillStyle = creme(0.7);
  for (const x of [CRISTA.de + 2, CRISTA.ate - 3]) {
    g.fillRect(X(x), Y(CRISTA.altura) - 22, 1, 22);
    g.fillRect(X(x) - 2, Y(CRISTA.altura) - 22, 5, 1);
  }
  return c;
}

/** A terra do morro em x do mapa, `d` pixels abaixo da superfície: grama em cima, barro e pedra miúda embaixo. */
function terra(k: Kit, x: number, y: number, d: number) {
  if (d === 0) return 3.6;
  if (d < 3) return 2.5 - d * 0.35 + (k.hash(x * 3.1) < 0.3 ? 0.9 : 0);
  const pedra = k.hash(Math.floor(x / 4) * 3.7 + Math.floor(y / 3) * 1.9) < 0.06 ? 1 : 0;
  return Math.max(0.3, 1.05 - d * 0.012 + pedra + (k.hash(x * 1.3 + y * 7.1) - 0.5) * 0.45);
}

/** A escola do morro, que virou abrigo: laje de pouso em cima, o morro embaixo. */
function desenharAbrigo(k: Kit) {
  const dk = BASE.conves;
  const predio = 40;
  const { c, g } = pintar(k, BASE.largura, dk + 160, (x, y) => {
    const d = y - dk;
    if (d < -3) return null;
    if (d >= predio) return terra(k, x - 135, y - dk - CONVES, d - predio);
    if (x < 6 || x > 243) return null;
    if (d === -3) return 7;
    if (d < 1) return 5;
    if (d === 1) return 0;
    if (x === 6 || x === 243) return 3;
    return (x < 90 ? 1.1 : 0.7) + (k.hash(x * 1.7 + y * 9.3) < 0.07 ? 0.9 : 0);
  });
  janelas(k, g, 8, dk + 4, 234, predio - 4, 23, 0.55);
  g.fillStyle = 'rgba(10,10,9,.55)';
  for (let x = 6; x < 244; x += 9) g.fillRect(x, dk - 1, 5, 1);
  placa(k, g, 'ABRIGO', 130, dk + 4, 2);
  placa(k, g, 'ESCOLA', 30, dk + 22);
  // A casa da escada, no lugar da torre, com a sirene em cima.
  const [t0, t1] = BASE.torre;
  for (let y = dk - 32; y < dk - 2; y++)
    for (let x = t0; x <= t1; x++) {
      const borda = y === dk - 32 || x === t0 || x === t1;
      g.fillStyle = borda ? creme(0.85) : acende(x, y, 0.2) ? '#2c2b27' : '#131312';
      g.fillRect(x, y, 1, 1);
    }
  g.fillStyle = creme(0.7);
  g.fillRect(t0 + 5, dk - 14, 8, 12);
  g.fillStyle = '#b9b29a';
  g.fillRect(t0 + 20, dk - 38, 12, 6);
  g.fillStyle = CREME;
  g.fillRect(t0 + 19, dk - 39, 14, 1);
  // Mastro com a bandeira molhada.
  g.fillStyle = creme(0.75);
  g.fillRect(200, dk - 30, 1, 28);
  g.fillStyle = creme(0.55);
  g.fillRect(201, dk - 29, 9, 3);
  g.fillRect(201, dk - 26, 7, 2);
  return c;
}

/** Os pedaços do morro dos dois lados da base, que ficam fora do desenho dela. */
function desenharMorro(k: Kit, x0: number, x1: number, alt: (x: number) => number) {
  const alto = 44;
  const { c, g } = pintar(k, x1 - x0, alto + 90, (px, y) => {
    const a = alt(x0 + px);
    const d = y - (alto - Math.round(a));
    if (d < 0) return null;
    return terra(k, x0 + px, y - alto, d);
  });
  // Árvores de copa redonda, encharcadas.
  for (let x = x0 + 14; x < x1 - 10; x += 26 + Math.floor(k.hash(x) * 22)) {
    const a = alt(x);
    if (a < 4) continue;
    const px = x - x0;
    const py = alto - Math.round(a);
    g.fillStyle = '#3a3934';
    g.fillRect(px, py - 8, 2, 8);
    const r = 5 + Math.floor(k.hash(x * 3) * 4);
    for (let dy = -r; dy <= r; dy++)
      for (let dx = -r; dx <= r; dx++) {
        if (dx * dx + dy * dy > r * r || !acende(px + dx, py + dy, 0.5 + (r - dy) / (r * 4))) continue;
        g.fillStyle = dy < -r / 3 && dx < 0 ? '#6b675b' : '#2c2b27';
        g.fillRect(px + dx, py - 8 - r + dy, 1, 1);
      }
  }
  return c;
}

/** Os morros do outro lado do vale, com mata no alto. */
function desenharSerra(k: Kit) {
  const w = 512;
  const V = (Math.PI * 2) / w;
  const topo = (x: number) => 30 + 14 * Math.sin(x * V * 2 + 1) + 9 * Math.sin(x * V * 5 + 2) + 4 * Math.sin(x * V * 13);
  return pintar(k, w, 78, (x, y) => {
    const d = y - (70 - Math.round(topo(x)));
    if (d < 0) return d > -4 && x % 3 !== 0 && k.hash(x * 0.37) < 0.6 && acende(x, y, 0.5) ? 1.4 : null;
    return d === 0 ? 2.2 : Math.max(0.4, 1.3 - d * 0.02 + (topo(x + 2) - topo(x - 2)) * 0.18);
  }).c;
}

/** A outra margem da represa, atrás da barragem: morro com mata, com o pé na água. */
const MARGEM = { x: CRISTA.ate - 8, w: 640, alto: 84 };
function desenharMargem(k: Kit) {
  const topo = (x: number) => 26 + 16 * Math.sin(x * 0.011 + 0.4) + 8 * Math.sin(x * 0.031 + 2) + 3 * Math.sin(x * 0.09);
  return pintar(k, MARGEM.w, MARGEM.alto, (x, y) => {
    const d = y - (MARGEM.alto - 14 - Math.round(topo(x)));
    if (d < 0) return d > -5 && k.hash(Math.floor(x / 3) * 0.37) < 0.7 && acende(x, y, 0.6) ? 1.2 : null;
    return d === 0 ? 2.4 : Math.max(0.4, 1.15 - d * 0.012 + (topo(x + 2) - topo(x - 2)) * 0.2 + (k.hash(x * 1.7 + y * 3.1) < 0.05 ? 0.7 : 0));
  }).c;
}

function desenharTelhado(k: Kit) {
  return pintar(k, 30, 7, (x, y) => {
    if (x < y * 1.2 || x > 29 - y * 0.6) return null;
    return y === 0 ? 6 : x % 3 === 0 ? 4 : 2.4 - y * 0.2;
  }).c;
}

function desenharTabua(k: Kit) {
  return pintar(k, 14, 3, (x, y) => (y === 0 ? 4.6 : 2.2 + (x % 5 === 0 ? -1 : 0))).c;
}

const ENCHARCOU = ['A ÁGUA ME ARRANCOU!', 'NÃO DEU PRA SEGURAR!', 'SOCORRO! A CORRENTEZA!'];

let arte: {
  casas: HTMLCanvasElement[];
  barragem: HTMLCanvasElement;
  abrigo: HTMLCanvasElement;
  esq: HTMLCanvasElement;
  dir: HTMLCanvasElement;
  serra: HTMLCanvasElement;
  margem: HTMLCanvasElement;
  telhado: HTMLCanvasElement;
  tabua: HTMLCanvasElement;
} | null = null;
const ESQ = [-470, -128] as const;
const DIR = [112, 190] as const;

export const represa: Fase = {
  chave: 'represa',
  nome: 'A REPRESA',
  meta: 20,
  tempo: 230,
  base: { nome: 'ABRIGO', ao: 'AO ABRIGO' },
  aviso: "QUANDO A SIRENE TOCAR, SUBA: VEM TROMBA D'ÁGUA",
  historia:
    "A barragem rachou no meio da tempestade e o vale inteiro está debaixo d'água. De tempos em tempos ela cede mais um pouco e solta uma tromba que leva tudo o que é baixo. Quando a sirene tocar, suba e tire a corda de perto da água. Os operários ainda estão lá em cima, na crista.",
  falas: ['A BARRAGEM VAI CEDER!', 'OUVIU A SIRENE?', 'A ÁGUA LEVOU TUDO!', 'SOCORRO! AQUI EM CIMA!'],
  mini(g, k) {
    g.fillStyle = creme(0.3);
    for (let x = 0; x < 46; x++) g.fillRect(x, Math.round(13 - 3 * Math.sin(x * 0.2)), 1, 1);
    // A barragem, a represa atrás e o jorro.
    for (let x = 30; x < 46; x++) {
      const topo = x < 37 ? 26 - (x - 30) * 2.4 : 9;
      g.fillStyle = x < 37 ? '#55524a' : '#3a3934';
      g.fillRect(x, Math.round(topo), 1, 30);
      g.fillStyle = CREME;
      g.fillRect(x, Math.round(topo), 1, 1);
    }
    g.fillStyle = '#1c1c1a';
    g.fillRect(43, 11, 3, 19);
    g.fillStyle = CREME;
    for (let s = 0; s < 1; s += 0.08) g.fillRect(Math.round(33 - 9 * s), Math.round(19 - 2 * s + 9 * s * s), 1, 2);
    g.fillStyle = VERMELHO;
    g.fillRect(38, 5, 2, 2);
    // As casas no vale e a onda chegando.
    for (const [x, w, h] of [
      [3, 7, 9],
      [12, 9, 15],
      [23, 6, 7],
    ]) {
      g.fillStyle = '#242421';
      g.fillRect(x, 25 - h, w, h);
      g.fillStyle = CREME;
      g.fillRect(x, 25 - h, w, 1);
    }
    g.fillStyle = '#1c1c1a';
    g.fillRect(0, 24, 30, 6);
    g.fillStyle = creme(0.7);
    for (let x = 0; x < 30; x++) {
      const crista = Math.round(4 * Math.exp(-((x - 21) ** 2) / 10));
      g.fillRect(x, 24 - crista, 1, 1);
      if (crista > 1 && k.hash(x) < 0.6) g.fillRect(x, 23 - crista, 1, 1);
    }
  },
  criar(k): Mapa {
    arte ??= {
      casas: CASAS.map((c) => desenharCasa(k, c)),
      barragem: desenharBarragem(k),
      abrigo: desenharAbrigo(k),
      esq: desenharMorro(k, ESQ[0], ESQ[1], morroEsq),
      dir: desenharMorro(k, DIR[0], DIR[1], morroDir),
      serra: desenharSerra(k),
      margem: desenharMargem(k),
      telhado: desenharTelhado(k),
      tabua: desenharTabua(k),
    };
    const { casas, barragem, abrigo, esq, dir, serra, margem, telhado, tabua } = arte;
    const boia = { desenho: telhado, altura: 5 };
    /** As casas de madeira que a água já levou. */
    const levada = CASAS.map(() => false);
    const tabuas: { x: number; v: number; ph: number; t: number }[] = [];
    // A tromba: o alarme antes, depois a frente da onda correndo para a base.
    const onda = { x: TROMBA.nasce, idade: 0, viva: false, alto: TROMBA.alto };
    let proxima = TROMBA.primeira;
    let intervalo = TROMBA.primeira;
    let quantas = 0;
    let sirene = 0;
    let sobe = false;
    let ronco = 0;
    let rasgo = 0;
    /** A força da tromba agora: cresce ao nascer e baixa até quebrar no morro. */
    const forca = () => {
      if (!onda.viva) return 0;
      const f = Math.max(0, Math.min(1, (onda.x - TROMBA.morre) / 200));
      return onda.alto * Math.min(1, onda.idade * 1.6) * f * (0.5 + (0.5 * (onda.x - TROMBA.morre)) / (TROMBA.nasce - TROMBA.morre));
    };
    let forcaAgora = 0;
    const tromba = (x: number) => {
      if (!forcaAgora || x > PE + 16) return 0;
      const d = x - onda.x;
      if (d < -40) return 0;
      const perfil = d < 0 ? Math.exp(-(d * d) / 160) : 0.7 * Math.exp(-d / 70) + 0.3 * Math.exp(-d / 300);
      return forcaAgora * perfil * Math.min(1, (x - 150) / 60) * Math.min(1, (PE + 16 - x) / 30);
    };
    const mar = (x: number, t: number) => {
      if (x > CRISTA.ate + 1) return LAGO + 1.2 * Math.sin(x * 0.05 + t * 0.8);
      // Embaixo do jorro a água ferve.
      const ferve = x > 1060 && x < 1140 ? 2.4 * Math.sin(x * 0.5 + t * 7) * Math.min(1, (x - 1060) / 30) : 0;
      return 2.5 * Math.sin(x * 0.041 + t * 0.9) + 1.2 * Math.sin(x * 0.13 - t * 1.6) + ferve + tromba(x);
    };
    const alarme = () => !onda.viva && proxima < TROMBA.aviso;
    const piscar = () => Math.floor(k.G.t * 6) & 1;

    return {
      fim: 1330,
      conves: CONVES,
      base: abrigo,
      mar,
      tempestade: 0.6,
      chao(x) {
        if (x < ESQ[1]) return morroEsq(x);
        if (x > DIR[0] && x < DIR[1]) return morroDir(x);
        for (const [i, c] of CASAS.entries()) if (x >= c.x && x <= c.x + c.w) return levada[i] ? -Infinity : alturaDaCasa(c, x);
        if (x >= PE && x < CRISTA.de) return ((x - PE) / (CRISTA.de - PE)) * CRISTA.altura;
        if (x >= CRISTA.de && x <= CRISTA.ate) return CRISTA.altura;
        return -Infinity;
      },
      grupos: [
        { x: 225, pessoas: 2, firme: true },
        { x: 327, pessoas: 3, firme: true },
        { x: 414, pessoas: 2, firme: true },
        { x: 495, pessoas: 2, firme: true },
        { x: 652, pessoas: 3, firme: true },
        { x: 766, pessoas: 2, firme: true },
        { x: 875, pessoas: 3, firme: true },
        { x: 968, pessoas: 2, firme: true },
        { x: 1062, pessoas: 2, boia },
        { x: 1222, pessoas: 3, firme: true },
        { x: 1248, pessoas: 3, firme: true },
      ],
      luzes(x, y) {
        const { ctx } = k;
        ctx.fillStyle = Math.floor(k.G.t * 1.4) & 1 ? VERMELHO : '#5a1a1a';
        for (const d of [4, 66, 116, 243]) ctx.fillRect(x + d, y - 5, 2, 2);
        // A sirene: gira vermelha enquanto toca.
        const sx = x + BASE.torre[0] + 25;
        const sy = y - 42;
        ctx.fillStyle = '#3a3934';
        ctx.fillRect(sx - 2, sy, 5, 3);
        if (alarme() || onda.viva) {
          ctx.fillStyle = VERMELHO;
          ctx.fillRect(sx - 2, sy - 2, 5, 2);
          const lado = Math.sin(k.G.t * 9);
          ctx.fillStyle = 'rgba(207,43,43,.3)';
          for (let i = 1; i < 6; i++) ctx.fillRect(Math.round(sx + lado * i * 7), sy - 2 - (i >> 1), 3, 2 + i);
        } else {
          ctx.fillStyle = '#5a1a1a';
          ctx.fillRect(sx - 1, sy - 2, 3, 2);
        }
      },
      passo(dt) {
        const { G } = k;
        const h = G.heli;
        // O alarme: sirene subindo e descendo, e uma faixa nas três primeiras.
        proxima -= dt;
        if (alarme()) {
          sirene -= dt;
          if (sirene <= 0) {
            sirene = 0.45;
            sobe = !sobe;
            k.bipe(sobe ? 480 : 920, sobe ? 920 : 480, 0.44, 0.05);
          }
          const falas = ["TROMBA D'ÁGUA! SUBA E TIRE A CORDA DA ÁGUA", 'A SIRENE DE NOVO! SEGURE QUEM ESTÁ NA CORDA LÁ EM CIMA', 'LÁ VEM ÁGUA OUTRA VEZ!'];
          if (quantas < 3) k.dica('tromba' + quantas, falas[quantas], 3.4);
        } else sirene = 0;
        if (!onda.viva && proxima <= 0) {
          Object.assign(onda, { x: TROMBA.nasce, idade: 0, viva: true, alto: TROMBA.alto + Math.min(6, quantas * 2) });
          quantas++;
          rasgo = 2.4;
          k.estrondo(1.8, 130, Math.abs(h.x - PE) < 700 ? 0.34 : 0.16);
          G.shk = Math.max(G.shk, Math.abs(h.x - PE) < 500 ? 3 : 1.2);
          k.estilhacos(RACHA.x, k.py(RACHA.altura), 18, CREME, 70, 40, 1);
          k.estilhacos(RACHA.x, k.py(RACHA.altura), 8, '#8f8b7a', 50, 20, 1, 2);
        }
        if (onda.viva) {
          onda.idade += dt;
          onda.x -= TROMBA.vel * dt;
          if (onda.x < TROMBA.morre) {
            onda.viva = false;
            intervalo = proxima = k.rnd(28, 34);
          }
        }
        forcaAgora = forca();
        rasgo = Math.max(0, rasgo - dt);
        // O ronco da água chegando.
        ronco -= dt;
        if (onda.viva && ronco <= 0) {
          ronco = 0.5;
          const perto = 1 - Math.abs(onda.x - h.x) / 420;
          if (perto > 0) k.estrondo(0.6, 260, 0.06 + 0.16 * perto);
        }
        if (onda.viva && k.rnd(1) < dt * 16 && naTela(k, onda.x - 20, onda.x + 20)) {
          const a = mar(onda.x + 4, G.t);
          k.estilhacos(onda.x + k.rnd(-6, 10), k.py(a), 2, CREME, 30, 50, 0.6);
        }
        // A água que passa por cima de um telhado de madeira leva a casa.
        for (const [i, c] of CASAS.entries()) {
          if (levada[i] || c.tipo !== 'madeira' || mar(c.x + c.w / 2, G.t) < c.h - 3) continue;
          levada[i] = true;
          const y = k.py(c.h);
          k.estilhacos(c.x + c.w / 2, y, 16, CREME, 60, 40, 0.9);
          k.estilhacos(c.x + c.w / 2, y, 10, '#6b675b', 50, 30, 1, 2);
          if (Math.abs(c.x - h.x) < 400) k.estrondo(0.6, 420, 0.22);
          for (let j = 0; j < 4; j++) tabuas.push({ x: c.x + k.rnd(c.w), v: k.rnd(-16, -6), ph: k.rnd(6), t: 0 });
          k.dica('levou', 'A ÁGUA LEVOU A CASA! PEGUE QUEM CAIU', 3.4);
        }
        for (let i = tabuas.length - 1; i >= 0; i--) {
          const t = tabuas[i];
          t.t += dt;
          t.x += t.v * dt;
          if (t.t > 26 || t.x < 160) tabuas.splice(i, 1);
        }
        // O jorro da rachadura: empurra o helicóptero para baixo e arranca quem está na corda.
        const largo = rasgo > 0 ? 9 : 6;
        if (Math.abs(h.x - 1140) < 80 || G.riders.length) {
          for (let s = 0; s <= FIM_JORRO; s += 0.05) {
            const p = jorro(s);
            const y = k.py(p.altura);
            if (Math.abs(p.x - h.x) < 26 && Math.abs(y - h.y) < 9 + largo / 2) {
              k.ferir(16 * dt);
              h.vy += 140 * dt;
              k.dica('jorro', 'O JORRO DA RACHADURA EMPURRA PARA BAIXO!', 3);
              break;
            }
          }
          for (let i = G.riders.length - 1; i >= 0; i--) {
            const c = G.chain[k.NOS_CORDA + i];
            if (!c || c.x > RACHA.x + 4 || c.x < 1096) continue;
            const s = (RACHA.x - c.x) / 64;
            if (Math.abs(k.py(jorro(s).altura) - c.y) < largo + 4) k.soltar(i, ENCHARCOU);
          }
        }
        if (k.rnd(1) < dt * 10) k.estilhacos(jorro(FIM_JORRO).x + k.rnd(-6, 6), k.py(mar(1102, G.t)), 2, CREME, 26, 50, 0.6);
        if (G.t > 10 && G.t < 11) k.dica('crista', 'OS OPERÁRIOS ESTÃO NA CRISTA DA BARRAGEM', 3.4);
      },
      ceu: () => repetirLonge(k, serra, 0.14, k.H * 0.545 + 8),
      fundo() {
        const { ctx, G } = k;
        if (naTela(k, ESQ[0], ESQ[1])) ctx.drawImage(esq, k.px(ESQ[0]), k.py(44));
        if (naTela(k, DIR[0], DIR[1])) ctx.drawImage(dir, k.px(DIR[0]), k.py(44));
        for (const [i, c] of CASAS.entries()) {
          if (!naTela(k, c.x - 4, c.x + c.w + 4)) continue;
          if (!levada[i]) {
            ctx.drawImage(casas[i], k.px(c.x - (c.tipo === 'madeira' ? 3 : 0)), k.py(topoDaCasa(c) + SOBRA));
            continue;
          }
          // Só os esteios ficaram em pé.
          ctx.fillStyle = '#55524a';
          for (const x of [c.x + 3, c.x + Math.round(c.w / 2), c.x + c.w - 5]) ctx.fillRect(k.px(x), k.py(12 + (x % 7)), 2, 30);
        }
        if (naTela(k, MARGEM.x, MARGEM.x + MARGEM.w)) ctx.drawImage(margem, k.px(MARGEM.x), k.py(LAGO + MARGEM.alto - 10));
        if (naTela(k, B0, B1)) ctx.drawImage(barragem, k.px(B0), k.py(ALTO_BARRAGEM));
        // As luzes da crista piscam vermelho no alarme.
        if (naTela(k, CRISTA.de - 4, CRISTA.ate + 4)) {
          const vivo = alarme() || onda.viva;
          for (const x of [CRISTA.de + 2, CRISTA.ate - 3]) {
            ctx.fillStyle = vivo ? (piscar() ? VERMELHO : '#5a1a1a') : creme(0.85);
            ctx.fillRect(k.px(x) - 2, k.py(CRISTA.altura + 21), 5, 2);
            if (!vivo || !piscar()) continue;
            ctx.fillStyle = 'rgba(207,43,43,.16)';
            ctx.fillRect(k.px(x) - 8, k.py(CRISTA.altura + 27), 17, 12);
          }
        }
        for (const t of tabuas) {
          if (!naTela(k, t.x - 8, t.x + 8)) continue;
          ctx.drawImage(tabua, k.px(t.x) - 7, k.py(mar(t.x, G.t)) - 2 + Math.round(Math.sin(G.t * 2 + t.ph)));
        }
      },
      perigo() {
        const { ctx, G } = k;
        // O jorro: uma faixa de água que treme, mais larga quando a barragem cede.
        if (naTela(k, 1090, RACHA.x + 4)) {
          const largo = rasgo > 0 ? 6 : 4;
          for (let s = 0; s <= FIM_JORRO; s += 0.012) {
            const p = jorro(s);
            const x = k.px(p.x);
            const y = k.py(p.altura);
            const n = k.hash(s * 97 + Math.floor(G.t * 20));
            ctx.fillStyle = n > 0.7 ? CREME : n > 0.3 ? creme(0.7) : creme(0.4);
            ctx.fillRect(x, y - (largo >> 1) + Math.round(n * 2 - 1), 1, largo + Math.round(s * 3));
            if (n > 0.9) ctx.fillRect(x + Math.round(n * 6 - 3), y + largo + 2, 1, 1);
          }
        }
        // A frente da tromba: espuma na crista e respingo no ar.
        if (forcaAgora > 1 && naTela(k, onda.x - 40, onda.x + 160)) {
          const f = forcaAgora / TROMBA.alto;
          for (let x = Math.floor(onda.x - 30); x < onda.x + 150; x++) {
            const sx = k.px(x);
            if (sx < -2 || sx > k.W + 2) continue;
            const d = x - onda.x;
            const espuma = d < 0 ? Math.exp(-(d * d) / 160) : Math.exp(-d / 50);
            if (espuma < 0.06) continue;
            const y = k.py(mar(x, G.t));
            const n = k.hash(x * 1.7 + Math.floor(G.t * 12));
            if (n < espuma) {
              ctx.fillStyle = n < espuma * 0.5 ? CREME : creme(0.6);
              ctx.fillRect(sx, y - 1, 1, 2 + Math.round(espuma * 3 * f));
            }
            if (d > -14 && d < 24 && k.hash(x * 3.1 + Math.floor(G.t * 18)) < 0.4 * f) {
              ctx.fillStyle = creme(0.7);
              ctx.fillRect(sx, y - 3 - Math.floor(k.hash(x + Math.floor(G.t * 9)) * 12 * f), 1, 1);
            }
          }
        }
      },
      frente() {
        // De onde vem a tromba, quando ela está fora da tela.
        const { ctx, G } = k;
        if (!onda.viva && !alarme()) return;
        const sx = (onda.viva ? onda.x : PE) - G.camX;
        if (sx < k.W + 6 || !piscar()) return;
        const x = k.W - 4;
        const y = 118;
        ctx.fillStyle = VERMELHO;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - 7, y - 5);
        ctx.lineTo(x - 7, y + 5);
        ctx.closePath();
        ctx.fill();
        k.texto("TROMBA D'ÁGUA", x - 10, y - 4, VERMELHO, 1, 'right');
      },
      painel(y) {
        const { ctx } = k;
        const f = onda.viva ? 1 : Math.max(0, Math.min(1, 1 - proxima / intervalo));
        ctx.fillStyle = creme(0.18);
        ctx.fillRect(6, y + 2, 44, 4);
        ctx.fillStyle = (alarme() || onda.viva) && piscar() ? VERMELHO : CREME;
        ctx.fillRect(6, y + 2, Math.round(44 * f), 4);
        k.texto('TROMBA', 54, y, APAGADO);
        return y + 11;
      },
    };
  },
  coletaveis: [
    // No vão entre a mercearia e a casa: o helicóptero não cabe, só a corda desce.
    { x: 371, altura: 34 },
    // Atrás do jorro da rachadura, colada na barragem.
    { x: 1150, altura: 40 },
  ],
};
