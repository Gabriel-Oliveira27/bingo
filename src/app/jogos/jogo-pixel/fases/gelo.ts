import { acende, BASE, naTela, pintar, repetirLonge } from './pincel';
import { APAGADO, creme, CREME, type Fase, type Kit, type Mapa, VERMELHO } from './tipos';

/* Mar de gelo: icebergs que andam, rajadas de vento e gelo no rotor, que só derrete pousando na base. */

/** Cada iceberg é um contorno de pontos [distância da esquerda, altura]; entre eles, linha reta. */
type Iceberg = { x: number; pontos: [number, number][]; anda: number; fase: number };
const ICEBERGS: Iceberg[] = [
  { x: 250, anda: 9, fase: 0, pontos: [[0, 4], [10, 24], [66, 26], [78, 58], [96, 84], [108, 76], [124, 30], [134, 4]] },
  { x: 520, anda: 11, fase: 2, pontos: [[0, 4], [12, 44], [30, 72], [46, 60], [58, 34], [122, 34], [134, 66], [152, 96], [170, 70], [186, 4]] },
  { x: 830, anda: 14, fase: 4, pontos: [[0, 4], [8, 40], [20, 45], [108, 43], [120, 36], [130, 4]] },
  { x: 1090, anda: 8, fase: 1, pontos: [[0, 4], [14, 60], [36, 112], [52, 98], [70, 52], [84, 30], [150, 28], [164, 18], [172, 4]] },
];
const larguraDe = (b: Iceberg) => b.pontos.at(-1)![0];
const alturaEm = (b: Iceberg, u: number) => {
  const i = b.pontos.findIndex((p) => p[0] >= u);
  if (i <= 0) return i === 0 ? b.pontos[0][1] : -Infinity;
  const [[x0, a0], [x1, a1]] = [b.pontos[i - 1], b.pontos[i]];
  return a0 + ((a1 - a0) * (u - x0)) / (x1 - x0);
};

const RAJADA = { aviso: 1.3, sopro: 2.7, forca: 46 };
/** Segundos longe da base até o rotor congelar de vez. */
const CONGELA = 62;

function desenharIceberg(k: Kit, b: Iceberg) {
  const w = larguraDe(b);
  const alto = Math.max(...b.pontos.map((p) => p[1])) + 2;
  return pintar(k, w, alto + 60, (x, y) => {
    const d = y - (alto - Math.round(alturaEm(b, x)));
    if (d < 0) return null;
    if (d === 0) return 7;
    if (d === 1) return 6.4;
    const inclina = alturaEm(b, Math.min(w, x + 4)) - alturaEm(b, Math.max(0, x - 4));
    // Faces: lascas inclinadas, claras do lado que sobe e escuras do que desce.
    const lasca = k.hash(Math.floor((x + d * 0.7) / 13) * 3.7 + Math.floor((d - x * 0.25) / 17) * 9.1 + b.fase);
    const v = 4.6 + Math.max(-1.5, Math.min(1.1, inclina * 0.11)) + (lasca - 0.5) * 1.5 - d * 0.034;
    const racha = Math.abs(((x * 0.6 + d + b.fase * 9) % 41) - 20) < 0.6 && lasca > 0.4;
    return Math.max(0.6, racha ? v - 1.7 : v);
  }).c;
}

function desenharPlaca(k: Kit) {
  return pintar(k, 40, 9, (x, y) => {
    if (x < y * 0.8 || x > 39 - y * 1.1) return null;
    return y === 0 ? 7 : y === 1 ? 6 : 4.4 - y * 0.35 + (k.hash(x * 2.1 + y * 3.3) - 0.5);
  }).c;
}

/** O quebra-gelo, no lugar do porta-aviões: casco vermelho, proa deitada para subir no gelo. */
function desenharQuebraGelo(k: Kit) {
  const dk = BASE.conves;
  const c = k.mk(BASE.largura, 92);
  const g = c.getContext('2d')!;
  for (let y = dk; y < 92; y++) {
    const a = Math.round(6 + (y - dk) * 0.3);
    const b = Math.round(246 - (y - dk) * 2.1);
    for (let x = a; x < b; x++) {
      const borda = x === a || x === b - 1;
      const risca = y > dk + 9 && y < dk + 12;
      g.fillStyle = borda || risca ? creme(0.8) : acende(x, y, y < dk + 9 ? 0.55 : 0.3) ? '#8a2222' : '#4a1515';
      g.fillRect(x, y, 1, 1);
    }
  }
  const R = (x: number, y: number, w: number, h: number, cor: string) => {
    g.fillStyle = cor;
    g.fillRect(x, y, w, h);
  };
  R(0, dk - 2, 250, 3, '#b9b29a');
  R(0, dk - 3, 250, 1, CREME);
  R(6, dk + 1, 238, 1, '#0a0a09');
  for (let x = 16; x < 220; x += 12) R(x, dk + 5, 2, 2, creme(0.75));
  // Ponte de comando, no lugar da torre.
  const [t0, t1] = BASE.torre;
  const ponte = pintar(k, t1 - t0 + 1, 33, (x, y) => (y === 0 || x === 0 || x === t1 - t0 ? 6.4 : y < 12 ? 4.4 : 3.6 - x * 0.03));
  g.drawImage(ponte.c, t0, dk - 34);
  for (let x = t0 + 3; x < t1 - 3; x += 6) R(x, dk - 30, 4, 5, '#0a0a09');
  for (let x = t0 + 5; x < t1 - 4; x += 9) R(x, dk - 17, 3, 3, '#0a0a09');
  R(t0 + 5, dk - 37, 28, 3, CREME);
  R(t0 + 20, dk - 52, 2, 15, CREME);
  R(t0 + 14, dk - 47, 14, 1, '#b9b29a');
  // Chaminé baixa, guindaste e contêineres.
  R(120, dk - 9, 18, 7, '#5a1a1a');
  R(120, dk - 9, 18, 1, CREME);
  R(140, dk - 9, 18, 7, '#3a3934');
  R(140, dk - 9, 18, 1, CREME);
  g.fillStyle = '#b9b29a';
  k.ln(g, 196, dk - 3, 214, dk - 16);
  k.ln(g, 197, dk - 3, 215, dk - 16);
  R(214, dk - 16, 1, 8, creme(0.6));
  return c;
}

/** A serra de gelo no horizonte. */
function desenharSerra(k: Kit) {
  const w = 512;
  const V = (Math.PI * 2) / w;
  const topo = (x: number) => 26 + 16 * Math.sin(x * V * 3 + 1) + 9 * Math.abs(Math.sin(x * V * 8 + 2)) + 8 * Math.abs(Math.sin(x * V * 17)) + 3 * Math.sin(x * V * 41);
  return pintar(k, w, 80, (x, y) => {
    const d = y - (68 - Math.round(topo(x)));
    if (d < 0) return null;
    const inclina = topo(x + 2) - topo(x - 2);
    return d === 0 ? 2.6 : Math.max(0.5, 1.5 + inclina * 0.35 - d * 0.02);
  }).c;
}

/** A aurora: cortinas pontilhadas, em três desenhos para ondular. */
function desenharAurora(k: Kit) {
  return [0, 1, 2].map((q) => {
    const c = k.mk(512, 150);
    const g = c.getContext('2d')!;
    g.fillStyle = CREME;
    const V = (Math.PI * 2) / 512;
    for (let x = 0; x < 512; x++) {
      const pe = 96 + 26 * Math.sin(x * V * 2 + q * 0.5) + 10 * Math.sin(x * V * 5 - q * 0.8);
      const forte = 0.5 + 0.5 * Math.sin(x * V * 9 + q * 1.3) * Math.sin(x * V * 4 + 1);
      const alto = 46 + 34 * forte;
      for (let y = Math.max(0, Math.floor(pe - alto)); y < pe; y++) {
        const f = (y - (pe - alto)) / alto;
        if (acende(x, y, f * f * 0.42 * (0.35 + forte * 0.65) * (x % 4 < 2 ? 1 : 0.6))) g.fillRect(x, y, 1, 1);
      }
    }
    return c;
  });
}

let arte: { icebergs: HTMLCanvasElement[]; placa: HTMLCanvasElement; navio: HTMLCanvasElement; serra: HTMLCanvasElement; aurora: HTMLCanvasElement[] } | null = null;

export const gelo: Fase = {
  chave: 'gelo',
  nome: 'MAR DE GELO',
  meta: 12,
  tempo: 180,
  base: { nome: 'QUEBRA-GELO', ao: 'AO QUEBRA-GELO' },
  aviso: 'O ROTOR CONGELA LONGE DA BASE. POUSE PARA DERRETER',
  historia:
    'O quebra-gelo foi o único que chegou tão ao norte. A expedição perdeu o navio e se espalhou pelos icebergs, que não param de andar. Aqui o perigo é o frio: longe da base, o gelo toma conta do rotor até machucar o helicóptero. Volte e pouse no convés para derreter. E segure firme nas rajadas, porque o vento empurra.',
  falas: ['TÁ MUITO FRIO AQUI!', 'O GELO TÁ RACHANDO!', 'NÃO SINTO MEUS DEDOS!', 'AQUI, NO ICEBERG!'],
  mini(g, k) {
    g.fillStyle = creme(0.3);
    for (let x = 0; x < 46; x++) for (let y = 2; y < 11; y++) if ((x * 3 + y) % 5 === 0 && y < 7 + 3 * Math.sin(x * 0.2)) g.fillRect(x, y, 1, 1);
    const berg = (x0: number, w: number, h: number) => {
      for (let x = 0; x < w; x++) {
        const a = Math.round(h * (1 - Math.abs(x / w - 0.4) * 1.5));
        g.fillStyle = x < w * 0.42 ? CREME : creme(0.55);
        if (a > 0) g.fillRect(x0 + x, 25 - a, 1, a);
      }
    };
    berg(3, 20, 15);
    berg(26, 17, 9);
    g.fillStyle = '#1c1c1a';
    g.fillRect(0, 24, 46, 6);
    g.fillStyle = creme(0.5);
    for (let x = 0; x < 46; x += 3) g.fillRect(x, 24, 2, 1);
    g.fillStyle = creme(0.9);
    for (let i = 0; i < 14; i++) g.fillRect(Math.floor(k.hash(i) * 46), Math.floor(k.hash(i + 40) * 22), 1, 1);
  },
  criar(k): Mapa {
    arte ??= { icebergs: ICEBERGS.map((b) => desenharIceberg(k, b)), placa: desenharPlaca(k), navio: desenharQuebraGelo(k), serra: desenharSerra(k), aurora: desenharAurora(k) };
    const { icebergs, placa, navio, serra, aurora } = arte;
    const boia = { desenho: placa, altura: 2 };
    const andou = (b: Iceberg) => b.anda * Math.sin(k.G.t * 0.16 + b.fase);
    const subiu = (b: Iceberg) => 2.5 * Math.sin(k.G.t * 0.5 + b.fase * 2);
    const vento = { t: -11, lado: 1 };
    /** A força do vento agora, de -1 a 1. */
    const sopro = () => (vento.t < 0 ? 0 : vento.lado * Math.min(1, vento.t * 2.5, Math.max(0, RAJADA.sopro - vento.t) * 2.5));
    let congelado = 0;
    const flocos = Array.from({ length: 90 }, () => ({ x: k.rnd(1), y: k.rnd(1), v: k.rnd(26, 58), n: k.rnd(1) < 0.25 ? 2 : 1, f: k.rnd(6) }));
    let antes = 0;
    const em = (i: number) => () => andou(ICEBERGS[i]);

    return {
      fim: 1400,
      semChuva: true,
      tempestade: 0,
      base: navio,
      mar: (x, t) => k.onda(x, t, 0.34),
      chao(x) {
        for (const b of ICEBERGS) {
          const u = x - b.x - andou(b);
          if (u >= 0 && u <= larguraDe(b)) return alturaEm(b, u) + subiu(b);
        }
        return -Infinity;
      },
      grupos: [
        { x: 289, pessoas: 2, firme: true, mover: em(0) },
        { x: 452, pessoas: 1, boia },
        { x: 610, pessoas: 3, firme: true, mover: em(1) },
        { x: 762, pessoas: 2, boia },
        { x: 894, pessoas: 3, firme: true, mover: em(2) },
        { x: 1020, pessoas: 2, boia },
        { x: 1208, pessoas: 3, firme: true, mover: em(3) },
      ],
      luzes(x, y) {
        k.ctx.fillStyle = Math.floor(k.G.t * 1.4) & 1 ? VERMELHO : '#5a1a1a';
        for (const [dx, dy] of [[8, -5], [60, -5], [92, -54], [242, -5]]) k.ctx.fillRect(x + dx, y + dy, 2, 2);
      },
      passo(dt) {
        const { G } = k;
        const h = G.heli;
        // Vento: avisa, sopra e descansa.
        vento.t += dt;
        if (vento.t >= RAJADA.sopro) Object.assign(vento, { t: -k.rnd(7, 11), lado: k.rnd(1) < 0.5 ? -1 : 1 });
        if (vento.t > -RAJADA.aviso && vento.t - dt <= -RAJADA.aviso) {
          k.estrondo(3.6, 900, 0.16);
          k.dica('vento', 'LÁ VEM RAJADA! SEGURE CONTRA O VENTO', 3);
        }
        const v = sopro();
        if (v && !h.landed) {
          h.x += v * RAJADA.forca * dt;
          for (let i = 1; i < G.chain.length; i++) G.chain[i].x += v * 0.16 * Math.min(1, i / 4);
        }
        // Gelo no rotor.
        const pousado = h.landed && Math.abs(h.x) < 130;
        const longe = Math.abs(h.x) > 170;
        congelado = Math.max(0, Math.min(1, congelado + (pousado ? -0.45 : longe ? 1 / CONGELA : -0.02) * dt));
        if (congelado > 0.62) k.dica('gelo', 'GELO NO ROTOR! VOLTE E POUSE NA BASE', 3.6);
        if (congelado >= 1) {
          k.ferir(5 * dt);
          h.vy += 34 * dt; // pesado
        }
        if (congelado > 0.5 && k.rnd(1) < dt * 5 * congelado) k.estilhacos(h.x + k.rnd(-18, 18), h.y - 10, 1, CREME, 10, 0, 0.9);
      },
      ceu() {
        const { ctx, G } = k;
        const q = Math.floor(G.t * 0.7);
        const f = G.t * 0.7 - q;
        for (const [i, a] of [
          [q % 3, 1 - f],
          [(q + 1) % 3, f],
        ]) {
          ctx.globalAlpha = 0.5 * a;
          repetirLonge(k, aurora[i], 0.05, k.H * 0.36);
        }
        ctx.globalAlpha = 1;
        repetirLonge(k, serra, 0.14, k.H * 0.545 + 8);
      },
      fundo() {
        for (const [i, b] of ICEBERGS.entries()) {
          const x = b.x + andou(b);
          if (naTela(k, x, x + larguraDe(b))) k.ctx.drawImage(icebergs[i], k.px(x), k.py(Math.max(...b.pontos.map((p) => p[1])) + 2 + subiu(b)));
        }
      },
      frente() {
        const { ctx, G } = k;
        const dt = Math.min(0.1, Math.max(0, G.t - antes));
        antes = G.t;
        const v = sopro();
        ctx.fillStyle = creme(0.75);
        for (const f of flocos) {
          f.y += (f.v * dt) / k.H;
          f.x += ((v * 260 + Math.sin(G.t * 1.2 + f.f) * 9 - 8) * dt) / k.W;
          if (f.y > 1) f.y -= 1;
          f.x -= Math.floor(f.x);
          const x = Math.round(f.x * k.W);
          const y = Math.round(f.y * k.H);
          ctx.fillRect(x, y, Math.abs(v) > 0.3 ? f.n * 5 : f.n, f.n);
        }
        // Riscos do vento, e a seta que diz para onde ele vai.
        if (v) {
          ctx.fillStyle = creme(0.2 * Math.abs(v));
          for (let i = 0; i < 9; i++) {
            const x = (((k.hash(i) + v * G.t * (0.9 + k.hash(i + 5))) % 1) + 1) % 1;
            ctx.fillRect(Math.round(x * (k.W + 80) - 80), Math.round((0.12 + 0.07 * i) * k.H), 70, 1);
          }
        }
        if (vento.t > -RAJADA.aviso && (vento.t > 0 || Math.floor(G.t * 8) & 1)) {
          const meio = Math.round(k.W / 2);
          const c = vento.lado;
          k.texto('VENTO', meio, 96, CREME, 1, 'center');
          ctx.fillStyle = CREME;
          ctx.fillRect(meio - 14, 110, 28, 1);
          for (let i = 0; i < 5; i++) ctx.fillRect(meio + c * (14 - i) - (c < 0 ? 0 : 1), 110 - i, 1, i * 2 + 1);
        }
      },
      painel(y) {
        const { ctx } = k;
        ctx.fillStyle = creme(0.18);
        ctx.fillRect(6, y + 2, 44, 4);
        ctx.fillStyle = congelado > 0.62 && Math.floor(k.G.t * 6) & 1 ? VERMELHO : CREME;
        ctx.fillRect(6, y + 2, Math.round(44 * congelado), 4);
        k.texto('GELO', 54, y, APAGADO);
        return y + 11;
      },
    };
  },
  coletaveis: [
    // Acima do pico do iceberg mais alto, longe da base: o rotor congela no caminho.
    { x: 1126, altura: 146 },
    // Rente à água entre dois icebergs: a onda lambe e o vento empurra.
    { x: 735, altura: 26 },
  ],
};
