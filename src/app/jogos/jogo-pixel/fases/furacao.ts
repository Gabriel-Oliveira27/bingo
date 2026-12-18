import { acende, naTela, pintar } from './pincel';
import { APAGADO, creme, CREME, type Fase, type Kit, type Mapa, VERMELHO } from './tipos';

/* Olho do furacão: vento que vira de lado, destroços voando, um cargueiro de contêineres e, no meio do mapa, o olho calmo. */

/** O olho: entre as duas paredes não chove, não venta e o mar acalma. */
const OLHO = { de: 960, ate: 1170, borda: 56 };
const suave = (a: number, b: number, x: number) => {
  const f = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return f * f * (3 - 2 * f);
};
/** De 0 (tempestade) a 1 (o meio do olho). */
const calma = (x: number) => suave(OLHO.de, OLHO.de + OLHO.borda, x) * (1 - suave(OLHO.ate - OLHO.borda, OLHO.ate, x));

/** O cargueiro encalhado: a ponte de comando na popa e as pilhas de contêineres, de 15 de altura cada. */
const NAVIO = { de: 400, ate: 880, conves: 34 };
const PONTE = { de: 412, ate: 456, altura: 104 };
const CONTEINER = 15;
const PILHAS = [
  { x: 462, w: 42, n: 3 },
  { x: 504, w: 42, n: 4 },
  { x: 546, w: 34, n: 1 },
  { x: 580, w: 42, n: 4 },
  { x: 622, w: 42, n: 2 },
  { x: 664, w: 42, n: 3 },
  { x: 706, w: 42, n: 1 },
  { x: 748, w: 42, n: 3 },
  { x: 790, w: 42, n: 2 },
];
const PROA = 832;
/** A balsa que virou, de casco para cima, e a ilhota da estação de rádio com a antena. */
const BALSA = { x: 1282, meia: 52, altura: 40 };
const ILHOTA = { de: 1388, ate: 1482, casa: [1414, 1450] as const, telhado: 54, antena: 1466, topo: 198 };
const VENTO = { forca: 36, virada: 2.6, aviso: 1.8 };

function cargueiro(x: number) {
  if (x < NAVIO.de || x > NAVIO.ate) return -Infinity;
  if (x >= PONTE.de && x < PONTE.ate) return PONTE.altura;
  for (const p of PILHAS) if (x >= p.x && x < p.x + p.w) return NAVIO.conves + p.n * CONTEINER;
  if (x >= PROA) return NAVIO.conves + ((x - PROA) / (NAVIO.ate - PROA)) * 12;
  return NAVIO.conves;
}
const balsa = (x: number) => (Math.abs(x - BALSA.x) > BALSA.meia ? -Infinity : BALSA.altura - ((x - BALSA.x) / BALSA.meia) ** 2 * 24);
function ilhota(x: number) {
  if (x < ILHOTA.de || x > ILHOTA.ate) return -Infinity;
  if (x >= ILHOTA.casa[0] && x <= ILHOTA.casa[1]) return ILHOTA.telhado;
  return 26 + 3 * Math.sin(x * 0.3) + 2 * Math.sin(x * 0.11) - Math.max(0, 14 - Math.min(x - ILHOTA.de, ILHOTA.ate - x)) * 1.6;
}

const ALTO_NAVIO = 140;
function desenharCargueiro(k: Kit) {
  const w = NAVIO.ate - NAVIO.de + 8;
  const { c, g } = pintar(k, w, ALTO_NAVIO + 70, (px, y) => {
    const x = NAVIO.de + px;
    const a = ALTO_NAVIO - y;
    const conves = x >= PROA ? NAVIO.conves + ((x - PROA) / (NAVIO.ate - PROA)) * 12 : NAVIO.conves;
    if (a <= conves) {
      // Casco: a popa arredonda embaixo, a proa corta para a frente.
      const popa = NAVIO.de + Math.max(0, (14 - a) * 0.5);
      const proa = NAVIO.ate - Math.max(0, (conves - a) * 0.45);
      if (x < popa || x > proa) return null;
      const d = Math.round(conves) - a;
      if (d === 0) return 7;
      if (d < 3) return 4.6;
      if (a === 8 || a === 9) return 4.2;
      return (a < 8 ? 0.5 : 1.1) + (k.hash(x * 1.9 + y * 4.7) < 0.07 ? 0.8 : 0) - d * 0.004;
    }
    if (x >= PONTE.de && x < PONTE.ate && a <= PONTE.altura) {
      if (a === PONTE.altura) return 7;
      if (x === PONTE.de || x === PONTE.ate - 1) return 5;
      return 4.4 - (x - PONTE.de) * 0.03 - (a < 60 ? 0.4 : 0);
    }
    const p = PILHAS.find((q) => x >= q.x && x < q.x + q.w);
    if (p && a <= conves + p.n * CONTEINER) {
      const n = Math.floor((a - conves - 1) / CONTEINER);
      const dentro = (a - conves - 1) % CONTEINER;
      const u = x - p.x;
      if (u === 0) return 0.2; // a junta entre as pilhas
      if (dentro === CONTEINER - 1) return a === conves + p.n * CONTEINER ? 7 : 5;
      if (dentro === 0) return 0.6;
      // Cada contêiner num tom, com as nervuras da chapa e as trancas da porta numa ponta.
      const tom = 0.9 + k.hash(p.x * 0.37 + n * 5.3) * 2.6;
      const porta = (p.x + n) % 2 ? u > p.w - 6 : u < 6;
      if (porta) return u % 3 === 0 ? tom + 1.2 : tom - 0.3;
      return tom + (u % 3 === 0 ? 0.7 : 0) - (dentro < 3 ? 0.4 : 0);
    }
    return null;
  });
  const X = (x: number) => x - NAVIO.de;
  const Y = (a: number) => ALTO_NAVIO - a;
  // Janelas da ponte, mastro do radar e o nome no casco.
  g.fillStyle = '#0a0a09';
  for (let x = PONTE.de + 4; x < PONTE.ate - 6; x += 7) g.fillRect(X(x), Y(PONTE.altura - 5), 5, 5);
  for (let x = PONTE.de + 4; x < PONTE.ate - 6; x += 9) for (const a of [80, 64, 48]) g.fillRect(X(x), Y(a), 3, 3);
  g.fillStyle = creme(0.7);
  g.fillRect(X(PONTE.de + 30), Y(PONTE.altura + 24), 1, 24);
  g.fillRect(X(PONTE.de + 24), Y(PONTE.altura + 20), 13, 1);
  g.fillRect(X(PONTE.de + 12), Y(PONTE.altura + 10), 6, 10);
  g.drawImage(k.letras('ATLÂNTICO SUL', creme(0.75)), X(PROA - 90), Y(24));
  for (let x = NAVIO.de + 20; x < NAVIO.ate - 30; x += 16) {
    g.fillStyle = '#050505';
    g.fillRect(X(x), Y(18), 2, 2);
  }
  // Guarda-corpo na proa e o mastro de vante.
  g.fillStyle = creme(0.45);
  for (let x = PROA + 2; x < NAVIO.ate - 4; x += 6) {
    const a = NAVIO.conves + ((x - PROA) / (NAVIO.ate - PROA)) * 12;
    g.fillRect(X(x), Y(a) - 5, 1, 5);
  }
  g.fillRect(X(NAVIO.ate - 22), Y(NAVIO.conves + 36), 1, 30);
  return c;
}

function desenharBalsa(k: Kit) {
  const w = BALSA.meia * 2 + 1;
  const { c, g } = pintar(k, w, BALSA.altura + 54, (px, y) => {
    const x = BALSA.x - BALSA.meia + px;
    const a = BALSA.altura + 4 - y;
    const topo = Math.round(balsa(x));
    const d = topo - a;
    if (d < 0) return null;
    if (d === 0) return 5.4;
    // Chapas do fundo do casco, com as soldas, e a borda do convés que afundou, perto da água.
    const solda = (d % 8 === 0 || (px + (d >> 3) * 9) % 27 === 0) && d > 1;
    if (a < 14 && a > 10) return 4;
    return Math.max(0.3, 1.5 - d * 0.02 + (px < BALSA.meia ? 0.4 : 0) - (solda ? 0.7 : 0) + (k.hash(px * 2.1 + y * 3.3) < 0.06 ? 0.8 : 0));
  });
  // A quilha, o leme e a hélice para fora da água.
  g.fillStyle = creme(0.7);
  g.fillRect(BALSA.meia - 30, 4 + 0, 60, 1);
  g.fillStyle = '#6b675b';
  g.fillRect(w - 14, 8, 3, 14);
  g.fillRect(w - 20, 6, 15, 2);
  g.fillStyle = creme(0.55);
  g.fillRect(w - 24, 10, 3, 6);
  return c;
}

function desenharIlhota(k: Kit) {
  const w = ILHOTA.ate - ILHOTA.de + 1;
  const alto = ILHOTA.topo + 12;
  const { c, g } = pintar(k, w, alto + 60, (px, y) => {
    const x = ILHOTA.de + px;
    const a = alto - y;
    const naCasa = x >= ILHOTA.casa[0] && x <= ILHOTA.casa[1];
    if (naCasa && a <= ILHOTA.telhado && a > 28) {
      if (a === ILHOTA.telhado) return 7;
      if (a > ILHOTA.telhado - 3) return 3.6;
      if (x === ILHOTA.casa[0] || x === ILHOTA.casa[1]) return 2.2;
      return 0.8 + (k.hash(x * 1.3 + y * 7.7) < 0.06 ? 0.9 : 0);
    }
    const topo = Math.round(naCasa ? 28 : ilhota(x));
    const d = topo - a;
    if (d < 0) return null;
    const lasca = k.hash(Math.floor((px + d * 0.7) / 9) * 4.3 + Math.floor(d / 7) * 2.9);
    return d === 0 ? 4.4 : 0.5 + lasca * 1.6 - d * 0.01;
  });
  const Y = (a: number) => alto - a;
  const X = (x: number) => x - ILHOTA.de;
  g.fillStyle = '#0a0a09';
  g.fillRect(X(ILHOTA.casa[0] + 5), Y(46), 8, 6);
  g.fillRect(X(ILHOTA.casa[1] - 11), Y(44), 7, 15);
  g.fillStyle = creme(0.6);
  g.fillRect(X(ILHOTA.casa[0] + 7), Y(45), 3, 3);
  // A antena em treliça, mais alta que tudo.
  const ax = X(ILHOTA.antena);
  g.fillStyle = creme(0.55);
  const pe = Math.round(ilhota(ILHOTA.antena));
  for (let a = pe; a < ILHOTA.topo; a++) {
    const r = Math.round(4 * (1 - (a - pe) / (ILHOTA.topo - pe))) + 1;
    g.fillRect(ax - r, Y(a), 1, 1);
    g.fillRect(ax + r, Y(a), 1, 1);
    if ((a - pe) % 8 === 0) g.fillRect(ax - r, Y(a), r * 2 + 1, 1);
  }
  g.fillRect(ax, Y(ILHOTA.topo + 8), 1, 8);
  return c;
}

/** As paredes do olho: nuvem pontilhada em pé, mais aberta no alto. A da direita é o espelho desta. */
const PAREDE = { w: 160, h: 400 };
function desenharParede(k: Kit, lado: 1 | -1) {
  const { w, h } = PAREDE;
  const c = k.mk(w, h);
  const g = c.getContext('2d')!;
  const im = g.createImageData(w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      // A borda da nuvem se abre para fora do olho conforme sobe; do outro lado ela se perde no céu.
      const borda = 120 - (1 - y / h) ** 2 * 50 + 6 * Math.sin(y * 0.07) + 4 * Math.sin(y * 0.19 + 1);
      const u = lado > 0 ? x : w - 1 - x;
      const f = Math.min((borda - u) / 40, u / 50);
      if (f <= 0) continue;
      const dens = Math.min(1, f) * (0.55 + 0.45 * k.hash(Math.floor(x / 5) * 1.7 + Math.floor(y / 4) * 3.1));
      if (!acende(x, y, dens * 0.9)) continue;
      const v = Math.round(40 + dens * 46 + (borda - u < 16 ? 30 : 0));
      const i = (y * w + x) * 4;
      im.data[i] = v;
      im.data[i + 1] = v;
      im.data[i + 2] = Math.round(v * 0.96);
      im.data[i + 3] = 255;
    }
  g.putImageData(im, 0, 0);
  return c;
}

function desenharBoia(k: Kit, conteiner: boolean) {
  if (conteiner)
    return pintar(k, 38, 12, (x, y) => {
      if (y === 0) return 6.4;
      return (x % 3 === 0 ? 2.8 : 2) - y * 0.08 + (x < 5 ? 0.8 : 0);
    }).c;
  // O bote salva-vidas, com a capota.
  return pintar(k, 34, 10, (x, y) => {
    if (y < 4) return x > 9 && x < 25 && y >= 4 - Math.min(4, Math.min(x - 9, 25 - x)) ? (y === 4 - Math.min(4, Math.min(x - 9, 25 - x)) ? 6 : 3.4) : null;
    if (x < (y - 4) * 1.4 || x > 33 - (y - 4) * 1.2) return null;
    return y === 4 ? 6.4 : y === 7 ? 5 : 3.2 - y * 0.12;
  }).c;
}

/** Os destroços: telha, tábua, chapa e placa. */
function desenharDestrocos(k: Kit) {
  const telha = pintar(k, 9, 4, (x, y) => (y === 0 ? (x % 3 === 1 ? 6 : null) : y === 1 ? 5 : 3.4 - y * 0.4)).c;
  const tabua = pintar(k, 17, 3, (x, y) => (y === 0 ? 5 : 2.8 + (x % 6 === 0 ? -1 : 0))).c;
  const chapa = pintar(k, 12, 9, (x, y) => (x === 0 || y === 0 ? 5.6 : x % 3 === 0 ? 4 : 2.6)).c;
  const placa = k.mk(27, 12);
  const g = placa.getContext('2d')!;
  g.fillStyle = CREME;
  g.fillRect(0, 0, 27, 11);
  g.fillStyle = VERMELHO;
  g.fillRect(1, 1, 25, 9);
  g.drawImage(k.letras('PARE', CREME), 2, 0);
  g.fillStyle = creme(0.6);
  g.fillRect(12, 11, 2, 1);
  return [telha, tabua, chapa, placa];
}

const ACERTOU = ['A TELHA ME ACERTOU!', 'AI! A PLACA!', 'SOLTEI! O VENTO!'];

let arte: {
  navio: HTMLCanvasElement;
  balsa: HTMLCanvasElement;
  ilhota: HTMLCanvasElement;
  paredes: HTMLCanvasElement[];
  conteiner: HTMLCanvasElement;
  bote: HTMLCanvasElement;
  destrocos: HTMLCanvasElement[];
} | null = null;

export const furacao: Fase = {
  chave: 'furacao',
  nome: 'OLHO DO FURACÃO',
  meta: 24,
  tempo: 270,
  base: { nome: 'PORTA-AVIÕES', ao: 'AO PORTA-AVIÕES' },
  aviso: 'O VENTO VIRA DE LADO. NO OLHO, ELE PARA',
  historia:
    'O furacão chegou ao mar onde tudo começou. Um cargueiro encalhou com a tripulação em cima dos contêineres, e o vento arranca telhas e placas de todo lugar. No meio dele há uma faixa calma, o olho: ali não chove nem venta. É o último voo, piloto. Traga todo mundo de volta para o porta-aviões.',
  falas: ['O VENTO VAI ME LEVAR!', 'SEGURA NO CONTÊINER!', 'OLHA A TELHA!', 'ESTAMOS NO OLHO!'],
  mini(g, k) {
    // As paredes do olho, o céu limpo no meio e o mar.
    for (let y = 0; y < 24; y++)
      for (let x = 0; x < 46; x++) {
        const borda = Math.abs(x - 23) - 11 + (y / 24) ** 2 * 6;
        if (borda > 0 && k.hash(x * 3.1 + y * 7.3) < 0.35 + borda * 0.05) {
          g.fillStyle = creme(0.16 + k.hash(x + y * 5) * 0.2);
          g.fillRect(x, y, 1, 1);
        }
      }
    g.fillStyle = CREME;
    g.fillRect(22, 4, 3, 3);
    g.fillStyle = creme(0.6);
    for (const [x, y] of [[17, 8], [28, 3], [26, 11]]) g.fillRect(x, y, 1, 1);
    g.fillStyle = '#1c1c1a';
    g.fillRect(0, 24, 46, 6);
    g.fillStyle = creme(0.5);
    for (let x = 0; x < 46; x++) g.fillRect(x, Math.round(24 - (Math.abs(x - 23) > 10 ? 2 * Math.abs(Math.sin(x * 0.7)) : 0)), 1, 1);
    // O cargueiro com contêineres, à esquerda.
    g.fillStyle = '#33322c';
    g.fillRect(1, 21, 15, 4);
    g.fillStyle = CREME;
    g.fillRect(1, 21, 15, 1);
    for (const [x, h, c] of [[2, 6, 0.8], [6, 9, 0.5], [10, 4, 0.65]]) {
      g.fillStyle = creme(c);
      g.fillRect(x, 21 - h, 4, h);
    }
    // Uma telha voando.
    g.fillStyle = VERMELHO;
    g.fillRect(38, 9, 4, 1);
    g.fillRect(39, 8, 2, 1);
  },
  criar(k): Mapa {
    arte ??= {
      navio: desenharCargueiro(k),
      balsa: desenharBalsa(k),
      ilhota: desenharIlhota(k),
      paredes: [desenharParede(k, 1), desenharParede(k, -1)],
      conteiner: desenharBoia(k, true),
      bote: desenharBoia(k, false),
      destrocos: desenharDestrocos(k),
    };
    const { navio, balsa: casco, ilhota: ilha, paredes, conteiner, bote, destrocos } = arte;
    const mar = (x: number, t: number) => k.onda(x, t, 0.55 * (1 - 0.88 * calma(x)));
    // O vento: sopra de um lado, avisa, para e vira.
    const vento = { lado: 1 as 1 | -1, novo: 1 as 1 | -1, virando: -1, proxima: 13 };
    let viradas = 0;
    const sopro = () => {
      const t = k.G.t;
      const rajada = 0.78 + 0.22 * Math.sin(t * 1.3) * Math.sin(t * 0.41 + 1);
      if (vento.virando < 0) return vento.lado * rajada;
      const f = vento.virando / VENTO.virada;
      return (f < 0.5 ? vento.lado * (1 - f * 2) : vento.novo * (f * 2 - 1)) * rajada;
    };
    /** O vento que chega em x: nada no olho, mais fraco perto da base. */
    const ventoEm = (x: number) => sopro() * (1 - calma(x)) * (0.4 + 0.6 * suave(60, 260, x));
    // Os destroços, que voam com o vento.
    type Destroco = { x: number; alt: number; vx: number; vy: number; tipo: number; giro: number; ang: number };
    const voando: Destroco[] = [];
    let solta = 3;
    // A chuva é daqui, para parar no olho e entortar com o vento.
    const chuva = Array.from({ length: 300 }, () => ({ x: k.rnd(1), y: k.rnd(1), s: k.rnd(420, 560), l: k.rnd(8, 16) }));
    let antes = 0;
    const piscar = () => Math.floor(k.G.t * 6) & 1;
    const estrelas = Array.from({ length: 40 }, () => ({ x: OLHO.de + 30 + k.rnd(OLHO.ate - OLHO.de - 60), y: k.rnd(0.05, 0.42), n: k.rnd(1) }));

    return {
      fim: 1500,
      tornado: { em: 32, nivel: 2 },
      semChuva: true,
      get tempestade() {
        return 0.95 * (1 - calma(k.G.heli.x));
      },
      mar,
      chao: (x) => Math.max(cargueiro(x), balsa(x), ilhota(x)),
      grupos: [
        { x: 240, pessoas: 2 },
        { x: 330, pessoas: 2, boia: { desenho: conteiner, altura: 10 } },
        { x: 483, pessoas: 2, firme: true },
        { x: 525, pessoas: 3, firme: true },
        { x: 643, pessoas: 2, firme: true },
        { x: 685, pessoas: 3, firme: true },
        { x: 769, pessoas: 2, firme: true },
        { x: 862, pessoas: 2, firme: true },
        { x: 932, pessoas: 2, boia: { desenho: conteiner, altura: 10 } },
        { x: 1064, pessoas: 3, boia: { desenho: bote, altura: 6 } },
        { x: 1282, pessoas: 3, firme: true },
        { x: 1432, pessoas: 2, firme: true },
      ],
      passo(dt) {
        const { G } = k;
        const h = G.heli;
        // O vento vira de tempos em tempos, com aviso.
        vento.proxima -= dt;
        if (vento.virando < 0 && vento.proxima <= VENTO.aviso && vento.novo === vento.lado) {
          vento.novo = vento.lado > 0 ? -1 : 1;
          k.estrondo(2.4, 700, 0.14);
          k.dica('vira' + Math.min(viradas, 1), viradas ? 'O VENTO VAI VIRAR DE NOVO!' : 'O VENTO VAI VIRAR! SEGURE PARA O OUTRO LADO', 3);
        }
        if (vento.virando < 0 && vento.proxima <= 0) vento.virando = 0;
        if (vento.virando >= 0) {
          vento.virando += dt;
          if (vento.virando >= VENTO.virada) {
            Object.assign(vento, { lado: vento.novo, virando: -1, proxima: k.rnd(11, 15) });
            viradas++;
          }
        }
        const v = ventoEm(h.x);
        if (v && !h.landed) {
          h.x += v * VENTO.forca * dt;
          for (let i = 1; i < G.chain.length; i++) G.chain[i].x += v * 0.14 * Math.min(1, i / 4);
        }
        if (G.t > 6 && calma(h.x) > 0.6) k.dica('olho', 'O OLHO DO FURACÃO! AQUI NÃO VENTA', 3.4);
        // Os destroços nascem do lado de onde vem o vento.
        const forte = Math.abs(sopro());
        solta -= dt;
        if (solta <= 0) {
          solta = k.rnd(0.8, 1.5) / Math.max(0.35, forte);
          const lado = sopro() > 0 ? 1 : -1;
          const x = G.camX + (lado > 0 ? -30 : k.W + 30);
          if (h.x > 120 && calma(h.x) < 0.5 && calma(x) < 0.3 && forte > 0.3) {
            const alt = k.rnd(1) < 0.5 ? k.py(0) - h.y + k.rnd(-26, 26) : k.rnd(36, 210);
            voando.push({ x, alt: Math.max(30, Math.min(214, alt)), vx: lado * k.rnd(150, 210), vy: k.rnd(-12, 12), tipo: Math.floor(k.rnd(4)), giro: k.rnd(-9, 9), ang: 0 });
            if (G.t > 7) k.dica('destrocos', 'DESTROÇOS VOANDO! VÊM DO LADO DO VENTO', 3.2);
          }
        }
        for (let i = voando.length - 1; i >= 0; i--) {
          const d = voando[i];
          const c = calma(d.x);
          // No olho perdem a força e caem no mar.
          d.vx *= 1 - c * 2.2 * dt;
          d.vy += (c * 160 - 0) * dt + Math.sin(G.t * 3 + d.giro) * 20 * dt;
          d.x += d.vx * dt;
          d.alt -= d.vy * dt;
          d.ang += d.giro * dt;
          const y = k.py(d.alt);
          let some = Math.abs(d.x - G.camX - k.W / 2) > k.W / 2 + 120 || d.alt < mar(d.x, G.t);
          const firme = Math.max(cargueiro(d.x), balsa(d.x), ilhota(d.x));
          if (!some && d.alt < firme) {
            k.estilhacos(d.x, y, 6, CREME, 40, 20, 0.5);
            some = true;
          }
          if (!some && Math.abs(d.x - h.x) < 24 && Math.abs(y - h.y) < 11) {
            k.ferir(9);
            h.vx += Math.sign(d.vx) * 34;
            G.shk = Math.max(G.shk, 2.4);
            k.estilhacos(d.x, y, 9, d.tipo === 3 ? VERMELHO : CREME, 60, 20, 0.7);
            k.estrondo(0.22, 600, 0.2);
            some = true;
          }
          for (let j = G.riders.length - 1; j >= 0 && !some; j--) {
            const p = G.chain[k.NOS_CORDA + j];
            if (p && Math.abs(p.x - d.x) < 9 && Math.abs(p.y + 4 - y) < 10) {
              k.soltar(j, ACERTOU);
              some = true;
            }
          }
          if (some) voando.splice(i, 1);
        }
      },
      ceu() {
        const { ctx, G } = k;
        // O olho: céu aberto com lua e estrelas entre as duas paredes de nuvem.
        if (!naTela(k, OLHO.de - 100, OLHO.ate + 100)) return;
        const horizonte = k.H * 0.545 + 8;
        for (const e of estrelas) {
          if (!naTela(k, e.x, e.x + 1)) continue;
          ctx.fillStyle = creme(0.25 + 0.5 * Math.abs(Math.sin(G.t * 1.5 + e.n * 9)) * e.n);
          ctx.fillRect(k.px(e.x), Math.round(e.y * k.H), 1, 1);
        }
        const lua = (OLHO.de + OLHO.ate) / 2;
        if (naTela(k, lua - 10, lua + 10)) {
          ctx.fillStyle = creme(0.85);
          for (let dy = -6; dy <= 6; dy++) {
            const r = Math.round(Math.sqrt(36 - dy * dy));
            ctx.fillRect(k.px(lua) - r, Math.round(k.H * 0.14) + dy, r * 2 + 1, 1);
          }
          ctx.fillStyle = creme(0.55);
          ctx.fillRect(k.px(lua) - 2, Math.round(k.H * 0.14) - 2, 2, 2);
          ctx.fillRect(k.px(lua) + 2, Math.round(k.H * 0.14) + 2, 2, 1);
        }
        ctx.drawImage(paredes[0], k.px(OLHO.de) - 100, Math.round(horizonte - PAREDE.h));
        ctx.drawImage(paredes[1], k.px(OLHO.ate) - 60, Math.round(horizonte - PAREDE.h));
      },
      fundo() {
        const { ctx } = k;
        if (naTela(k, NAVIO.de, NAVIO.ate + 8)) ctx.drawImage(navio, k.px(NAVIO.de), k.py(ALTO_NAVIO));
        if (naTela(k, BALSA.x - BALSA.meia, BALSA.x + BALSA.meia)) ctx.drawImage(casco, k.px(BALSA.x - BALSA.meia), k.py(BALSA.altura + 4));
        if (naTela(k, ILHOTA.de, ILHOTA.ate)) {
          ctx.drawImage(ilha, k.px(ILHOTA.de), k.py(ILHOTA.topo + 12));
          ctx.fillStyle = piscar() ? VERMELHO : '#5a1a1a';
          ctx.fillRect(k.px(ILHOTA.antena) - 1, k.py(ILHOTA.topo + 9), 3, 2);
        }
      },
      perigo() {
        const { ctx } = k;
        for (const d of voando) {
          const x = k.px(d.x);
          if (x < -20 || x > k.W + 20) continue;
          const c = destrocos[d.tipo];
          ctx.save();
          ctx.translate(x, k.py(d.alt));
          ctx.rotate(Math.round(d.ang * 4) / 4);
          ctx.drawImage(c, -(c.width >> 1), -(c.height >> 1));
          ctx.restore();
        }
      },
      frente() {
        const { ctx, G } = k;
        const dt = Math.min(0.1, Math.max(0, G.t - antes));
        antes = G.t;
        // Chuva de lado, que some nas colunas do olho.
        const v = sopro();
        const n = Math.min(chuva.length, Math.round((90 * k.W) / 270));
        ctx.lineWidth = 1;
        ctx.strokeStyle = creme(0.45);
        ctx.beginPath();
        for (let i = 0; i < n; i++) {
          const r = chuva[i];
          r.y += (r.s * dt) / k.H;
          r.x += (v * r.s * 0.5 * dt) / k.W;
          if (r.y > 1) r.y -= 1.05;
          r.x -= Math.floor(r.x);
          const x = r.x * (k.W + 40) - 20;
          if (k.hash(i * 1.37) < calma(G.camX + x) * 1.1) continue;
          const y = r.y * k.H;
          ctx.moveTo(x, y);
          ctx.lineTo(x + v * r.l * 0.6, y + r.l);
        }
        ctx.stroke();
        // Riscos do vento.
        const forte = Math.abs(v);
        if (forte > 0.2) {
          ctx.fillStyle = creme(0.16 * forte);
          for (let i = 0; i < 8; i++) {
            const x = (((k.hash(i) + v * G.t * (0.9 + k.hash(i + 5))) % 1) + 1) % 1;
            const sx = Math.round(x * (k.W + 80) - 80);
            if (calma(G.camX + sx + 35) > 0.5) continue;
            ctx.fillRect(sx, Math.round((0.12 + 0.08 * i) * k.H), 70, 1);
          }
        }
        // Antes de virar, a seta pisca para o lado novo.
        if (vento.novo !== vento.lado && (vento.virando > 0 || piscar())) {
          const meio = Math.round(k.W / 2);
          const c = vento.novo;
          k.texto('O VENTO VAI VIRAR', meio, 96, VERMELHO, 1, 'center');
          ctx.fillStyle = VERMELHO;
          ctx.fillRect(meio - 14, 110, 28, 1);
          for (let i = 0; i < 5; i++) ctx.fillRect(meio + c * (14 - i) - (c < 0 ? 0 : 1), 110 - i, 1, i * 2 + 1);
        }
      },
      painel(y) {
        // Para onde o vento sopra aqui, e com que força.
        const { ctx, G } = k;
        const v = ventoEm(G.heli.x);
        ctx.fillStyle = creme(0.18);
        ctx.fillRect(6, y + 2, 44, 4);
        ctx.fillStyle = CREME;
        const w = Math.round(22 * Math.min(1, Math.abs(v)));
        ctx.fillRect(v < 0 ? 28 - w : 28, y + 2, w, 4);
        ctx.fillRect(28, y + 1, 1, 6);
        if (w > 2) {
          // A ponta da seta, para o lado em que ele empurra.
          const x = v < 0 ? 28 - w : 28 + w;
          for (let i = 0; i < 3; i++) ctx.fillRect(v < 0 ? x - 3 + i : x + 2 - i, y + 3 - i, 1, i * 2 + 1);
        }
        k.texto(Math.abs(v) < 0.08 ? 'SEM VENTO' : 'VENTO', 54, y, APAGADO);
        return y + 11;
      },
    };
  },
  coletaveis: [
    // No vão entre duas pilhas de quatro contêineres: o helicóptero não cabe, só a corda desce.
    { x: 563, altura: 68 },
    // Na parede do olho, onde o vento é mais forte.
    { x: 968, altura: 142 },
    // No alto da antena da ilhota, no caminho dos destroços.
    { x: 1466, altura: 206 },
  ],
};
