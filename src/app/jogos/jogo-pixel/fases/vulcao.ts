import { acende, BASE, clarao, Fumaca, naTela, pintar } from './pincel';
import { creme, CREME, type Fase, type Kit, type Mapa, VERMELHO } from './tipos';

/* Ilha do vulcão: gente nas praias e nas encostas, e pedra de lava caindo do céu. */

/** O contorno da ilha [x, altura]. Os trechos planos são onde as pessoas esperam. */
const CONTORNO: [number, number][] = [
  [246, -14], [276, 8], [300, 13], [356, 14], [384, 22], [428, 46], [502, 48], [548, 78], [626, 82],
  [680, 108], [722, 134], [732, 118], [788, 118], [798, 134], [836, 112], [896, 80], [966, 78],
  [1014, 48], [1092, 46], [1140, 16], [1226, 13], [1254, 6], [1282, -14],
];
const X0 = CONTORNO[0][0];
const X1 = CONTORNO.at(-1)![0];
const CRATERA = { x: 760, altura: 124 };
/** Por onde a lava escorre: da borda até o primeiro patamar de cada lado. */
const RIOS = [
  { de: 722, ate: 640 },
  { de: 798, ate: 884 },
];
const GRAVIDADE = 130;
const CONVES = 26;
const TORRE = 58;
/** O farol é mais alto que a torre do porta-aviões. */
const SOBRA = 24;

function contorno(x: number) {
  if (x < X0 || x > X1) return -Infinity;
  const i = Math.max(1, CONTORNO.findIndex((p) => p[0] >= x));
  const [[x0, a0], [x1, a1]] = [CONTORNO[i - 1], CONTORNO[i]];
  const inclina = Math.abs(a1 - a0) / (x1 - x0);
  // Pedra miúda só nas encostas: os patamares ficam lisos.
  const pedra = inclina > 0.3 ? 2 * Math.sin(x * 0.31) + 1.4 * Math.sin(x * 0.83) : 0;
  return a0 + ((a1 - a0) * (x - x0)) / (x1 - x0) + pedra * Math.min(1, (x - x0) / 8, (x1 - x) / 8);
}

function desenharIlha(k: Kit) {
  const alto = 142;
  const { c, g } = pintar(k, X1 - X0, alto + 80, (x, y) => {
    const a = contorno(X0 + x);
    const d = y - (alto - Math.round(a));
    if (d < 0) return null;
    const praia = a < 24;
    if (d === 0) return praia ? 6 : 5;
    if (d === 1) return praia ? 4.2 : 2.8;
    const luz = X0 + x < CRATERA.x ? 0.35 : -0.15;
    if (praia && d < 9) return 2.4 - d * 0.17 + (k.hash(x * 1.3 + y * 5.9) < 0.12 ? 1.4 : 0);
    const camada = Math.sin(d * 0.36 + x * 0.05 + 2 * Math.sin(x * 0.021)) > 0.82 ? 0.75 : 0;
    const lasca = k.hash(Math.floor((x + d * 0.8) / 15) * 5.3 + Math.floor(d / 11) * 2.9) * 0.75;
    return Math.max(0.1, 0.6 + luz + camada + lasca - d * 0.004);
  });
  // Coqueiros nas praias e nos patamares mais baixos.
  for (const [x, alt, l] of [[306, 13, 1], [350, 14, -1], [438, 46, -1], [1086, 46, 1], [1160, 15, -1], [1218, 13, 1]]) {
    const px = x - X0;
    const py = alto - alt;
    g.fillStyle = '#6b675b';
    for (let i = 0; i < 24; i++) g.fillRect(Math.round(px + l * (i * i) * 0.014), py - i, 2, 1);
    const cx = Math.round(px + l * 8);
    const cy = py - 24;
    g.fillStyle = '#b9b29a';
    for (const [dx, dy] of [[-11, 3], [-9, -3], [-3, -7], [5, -7], [10, -3], [12, 4]]) k.ln(g, cx, cy, cx + dx, cy + dy);
    g.fillStyle = creme(0.45);
    for (const [dx, dy] of [[-10, 6], [10, 7], [-6, 5], [6, 6]]) k.ln(g, cx, cy, cx + dx, cy + dy);
  }
  return c;
}

/** A ilhota do farol, no lugar do porta-aviões: píer de madeira em cima das pedras e a torre listrada. */
function desenharFarol(k: Kit, torre: number) {
  const dk = BASE.conves + SOBRA;
  const c = k.mk(BASE.largura, dk + 90);
  const g = c.getContext('2d')!;
  const pedras = pintar(k, BASE.largura, 90, (x, y) => {
    const topo = 5 + 4 * Math.sin(x * 0.09) + 3 * Math.sin(x * 0.23 + 1) + Math.abs(x - 124) ** 2 * 0.0011;
    if (y < topo) return null;
    const lasca = k.hash(Math.floor((x + y * 0.6) / 14) * 4.1 + Math.floor(y / 9) * 7.7);
    return y < topo + 1.2 ? 4.6 : 0.7 + lasca * 1.5;
  });
  g.drawImage(pedras.c, 0, dk);
  const R = (x: number, y: number, w: number, h: number, cor: string) => {
    g.fillStyle = cor;
    g.fillRect(x, y, w, h);
  };
  for (let x = 4; x < 248; x += 22) R(x, dk, 3, 40, '#6b675b');
  R(0, dk - 2, 250, 3, '#8f8b7a');
  R(0, dk - 3, 250, 1, CREME);
  for (let x = 5; x < 248; x += 11) R(x, dk - 1, 1, 2, '#0a0a09');
  // A torre: listras vermelhas e creme, com um lado na sombra.
  const [t0, t1] = BASE.torre;
  const meio = (t0 + t1) / 2;
  for (let y = 0; y < torre - 14; y++) {
    const r = 15 - (y / (torre - 14)) * 5;
    for (let x = Math.ceil(meio - r); x <= meio + r; x++) {
      const listra = Math.floor(y / 11) % 2;
      const sombra = x > meio + r * 0.35 && acende(x, y, 0.6);
      g.fillStyle = listra ? (sombra ? '#5a1a1a' : VERMELHO) : sombra ? '#6b675b' : CREME;
      g.fillRect(x, dk - 3 - y, 1, 1);
    }
  }
  const cabeca = dk - 3 - torre + 14;
  R(meio - 13, cabeca, 27, 2, CREME);
  R(meio - 7, cabeca - 9, 15, 9, '#0a0a09');
  for (const x of [-7, -2, 3, 7]) R(meio + x, cabeca - 9, 1, 9, creme(0.7));
  R(meio - 9, cabeca - 11, 19, 2, CREME);
  R(meio - 5, cabeca - 13, 11, 2, VERMELHO);
  R(meio - 3, dk - 13, 7, 10, '#0a0a09');
  // Caixas e o barco de resgate em cima do píer.
  for (const [x, w, h] of [[126, 11, 8], [138, 9, 6], [220, 12, 7]]) {
    R(x, dk - 3 - h, w, h, '#55524a');
    R(x, dk - 3 - h, w, 1, CREME);
  }
  return c;
}

const QUEIMOU = ['AI! FOI QUENTE!', 'A PEDRA ME ACERTOU!', 'ESCORREGUEI!'];

let arte: { ilha: HTMLCanvasElement; farol: HTMLCanvasElement; brilho: HTMLCanvasElement } | null = null;

export const vulcao: Fase = {
  chave: 'vulcao',
  nome: 'ILHA DO VULCÃO',
  meta: 12,
  tempo: 180,
  base: { nome: 'FAROL', ao: 'AO FAROL' },
  aviso: 'DESVIE DAS PEDRAS DE LAVA',
  historia:
    'O vulcão da ilha acordou no meio da tempestade. Tem gente nas praias e nas encostas, dos dois lados da cratera. As pedras de lava caem em qualquer lugar: se uma acertar a corda, quem estiver nela cai. Quando a terra tremer, a explosão é grande. O píer do farol é seguro, traga todos para lá.',
  falas: ['O CHÃO TÁ TREMENDO!', 'TÁ CHOVENDO FOGO!', 'A LAVA TÁ DESCENDO!', 'AQUI NA PEDRA!'],
  mini(g) {
    for (let x = 0; x < 46; x++) {
      const a = Math.round(Math.max(0, 19 - Math.abs(x - 23) * 0.95));
      const h = Math.abs(x - 23) < 4 ? 14 : a;
      g.fillStyle = x < 23 ? '#3a3934' : '#1f1e1b';
      g.fillRect(x, 26 - h, 1, h);
      g.fillStyle = creme(0.8);
      if (h > 0 && Math.abs(x - 23) >= 4) g.fillRect(x, 26 - h, 1, 1);
    }
    g.fillStyle = VERMELHO;
    g.fillRect(20, 11, 7, 2);
    for (const [x, y] of [[23, 2], [18, 5], [29, 4], [12, 8], [36, 10], [26, 7], [21, 8], [14, 15], [15, 17], [17, 13], [32, 15], [33, 17]]) g.fillRect(x, y, 2, 2);
    g.fillStyle = '#1c1c1a';
    g.fillRect(0, 25, 46, 5);
    g.fillStyle = creme(0.5);
    for (let x = 0; x < 46; x += 2) g.fillRect(x, 25, 1, 1);
  },
  criar(k): Mapa {
    arte ??= { ilha: desenharIlha(k), farol: desenharFarol(k, TORRE), brilho: clarao(k, 130) };
    const { ilha, farol, brilho } = arte;
    const fumaca = new Fumaca(k, 60);
    const pedras: { x: number; y: number; vx: number; vy: number; n: number }[] = [];
    let solta = 0;
    let proxima = 3;
    let grande = k.rnd(20, 26);
    let tremor = 0;
    const cinzas = Array.from({ length: 70 }, () => ({ x: k.rnd(1), y: k.rnd(1), v: k.rnd(14, 34), f: k.rnd(6), brasa: k.rnd(1) < 0.14 }));
    let antes = 0;
    /** Perto da ilha a onda amansa, senão ela varre a praia. */
    const mar = (x: number, t: number) => k.onda(x, t, 0.2 + 0.24 * Math.min(1, Math.max(0, X0 + 20 - x, x - X1 + 20) / 110));

    const cuspir = (quantas: number, larga: number) => {
      const h = k.G.heli;
      for (let i = 0; i < quantas && pedras.length < 26; i++) {
        const vy = k.rnd(112, 178);
        const voo = (vy + Math.sqrt(vy * vy + 2 * GRAVIDADE * 60)) / GRAVIDADE;
        // Uma em cada três vai na direção do helicóptero, sem mira perfeita.
        const alvo = k.rnd(1) < 0.34 ? Math.max(X0, Math.min(X1, h.x + k.rnd(-70, 70))) : CRATERA.x + k.rnd(-larga, larga);
        pedras.push({ x: CRATERA.x + k.rnd(-18, 18), y: k.py(CRATERA.altura), vx: (alvo - CRATERA.x) / voo, vy: -vy, n: k.rnd(1) < 0.3 ? 4 : 3 });
      }
      k.estrondo(0.7, 240, quantas > 4 ? 0.34 : 0.14);
      k.estilhacos(CRATERA.x, k.py(CRATERA.altura), quantas * 3, VERMELHO, 60, 70, 1);
    };

    return {
      fim: 1440,
      semChuva: true,
      tempestade: 0,
      conves: CONVES,
      torre: TORRE,
      base: farol,
      sobraBase: SOBRA,
      mar,
      chao: contorno,
      grupos: [
        { x: 328, pessoas: 3, firme: true },
        { x: 466, pessoas: 3, firme: true },
        { x: 588, pessoas: 2, firme: true },
        { x: 930, pessoas: 2, firme: true },
        { x: 1052, pessoas: 3, firme: true },
        { x: 1186, pessoas: 3, firme: true },
      ],
      luzes(x, y) {
        // O facho do farol dá a volta: estreita, some e abre do outro lado.
        const { ctx, G } = k;
        const meio = x + (BASE.torre[0] + BASE.torre[1]) / 2;
        const cy = y - 3 - TORRE + 9;
        const giro = Math.cos(G.t * 0.9);
        const longe = meio + giro * 380;
        const luz = ctx.createLinearGradient(meio, 0, longe, 0);
        luz.addColorStop(0, creme(0.2));
        luz.addColorStop(0.5, creme(0.07));
        luz.addColorStop(1, creme(0));
        ctx.fillStyle = luz;
        ctx.beginPath();
        ctx.moveTo(meio, cy);
        ctx.lineTo(longe, cy - 38);
        ctx.lineTo(longe, cy + 52);
        ctx.fill();
        ctx.fillStyle = Math.sin(G.t * 0.9) > -0.3 ? '#fff' : creme(0.6);
        ctx.fillRect(meio - 2, cy - 2, 5, 4);
      },
      passo(dt) {
        const { G } = k;
        const h = G.heli;
        fumaca.passo(dt);
        solta -= dt;
        if (solta <= 0) {
          solta = 0.14;
          if (Math.abs(CRATERA.x - h.x) < k.W + 160) fumaca.soltar(CRATERA.x + k.rnd(-16, 16), CRATERA.altura + 6, -8, 34, 5);
        }
        proxima -= dt;
        if (proxima <= 0) {
          proxima = k.rnd(1.9, 3.3);
          cuspir(k.rnd(1) < 0.5 ? 2 : 1, 430);
        }
        grande -= dt;
        if (grande <= 0) {
          grande = k.rnd(19, 26);
          tremor = 1.9;
          k.estrondo(2.2, 120, 0.34);
          k.dica('explosao', 'A TERRA TREMEU! LÁ VEM EXPLOSÃO', 3);
        }
        if (tremor > 0) {
          G.shk = Math.max(G.shk, 1.3);
          tremor -= dt;
          if (tremor <= 0) {
            cuspir(10, 520);
            G.shk = 3.5;
          }
        }
        for (let i = pedras.length - 1; i >= 0; i--) {
          const p = pedras[i];
          p.vy += GRAVIDADE * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          let some = false;
          if (Math.abs(p.x - h.x) < 25 && Math.abs(p.y - h.y) < 11) {
            k.ferir(14);
            h.vx += Math.sign(p.vx) * 26;
            h.vy += 24;
            G.shk = Math.max(G.shk, 2.5);
            some = true;
          }
          for (let j = G.riders.length - 1; j >= 0 && !some; j--) {
            const c = G.chain[k.NOS_CORDA + j];
            if (c && Math.hypot(c.x - p.x, c.y - 7 - p.y) < 10) {
              k.soltar(j, QUEIMOU);
              some = true;
            }
          }
          const chao = Math.max(contorno(p.x), mar(p.x, G.t));
          if (p.vy > 0 && p.y >= k.py(chao)) some = true;
          if (!some) continue;
          k.estilhacos(p.x, Math.min(p.y, k.py(chao)), 7, VERMELHO, 46, 36, 0.6);
          k.estilhacos(p.x, Math.min(p.y, k.py(chao)), 4, CREME, 34, 30, 0.5);
          if (Math.abs(p.x - h.x) < 300) k.estrondo(0.22, 620, 0.12);
          pedras.splice(i, 1);
        }
      },
      ceu() {
        const x = Math.round(k.W / 2 + (CRATERA.x - k.G.camX - k.W / 2) * 0.9 - 130);
        if (x > k.W || x < -260) return;
        k.ctx.globalAlpha = (tremor > 0 ? 0.9 : 0.6) + 0.15 * k.hash(Math.floor(k.G.t * 8));
        k.ctx.drawImage(brilho, x, k.py(CRATERA.altura + 24) - 130);
        k.ctx.globalAlpha = 1;
      },
      fundo() {
        const { ctx, G } = k;
        fumaca.desenhar();
        // O lago de lava, atrás da borda da frente.
        if (naTela(k, 700, 820)) {
          for (let x = 728; x < 794; x++) {
            const y = k.py(CRATERA.altura + 1.5 * Math.sin(x * 0.4 + G.t * 3));
            ctx.fillStyle = k.hash(x + Math.floor(G.t * 6) * 3.1) > 0.8 ? CREME : VERMELHO;
            ctx.fillRect(k.px(x), y, 1, 9);
          }
        }
        if (naTela(k, X0, X1)) ctx.drawImage(ilha, k.px(X0), k.py(142));
        for (const r of RIOS) {
          if (!naTela(k, Math.min(r.de, r.ate), Math.max(r.de, r.ate))) continue;
          const passo = Math.sign(r.ate - r.de);
          for (let x = r.de; x !== r.ate; x += passo) {
            const andou = Math.abs(x - r.de);
            const y = k.py(contorno(x));
            const onda = Math.sin(andou * 0.34 - G.t * 5);
            const grosso = Math.max(1, Math.round(4 - andou * 0.03 + onda * 0.7));
            ctx.fillStyle = VERMELHO;
            ctx.fillRect(k.px(x), y, 1, grosso + 1);
            if (onda > 0.72) {
              ctx.fillStyle = '#ef8a5c';
              ctx.fillRect(k.px(x), y, 1, Math.max(1, grosso - 2));
            }
          }
        }
      },
      perigo() {
        const { ctx } = k;
        for (const p of pedras) {
          const x = Math.round(p.x - k.G.camX);
          if (x < -20 || x > k.W + 20) continue;
          for (let i = 5; i > 0; i--) {
            ctx.fillStyle = i < 3 ? '#ef8a5c' : VERMELHO;
            ctx.globalAlpha = 1 - i * 0.16;
            const n = Math.max(1, p.n - (i >> 1));
            ctx.fillRect(Math.round(x - p.vx * i * 0.022 - n / 2), Math.round(p.y - p.vy * i * 0.022 - n / 2), n, n);
          }
          ctx.globalAlpha = 1;
          ctx.fillStyle = CREME;
          ctx.fillRect(x - (p.n >> 1), Math.round(p.y) - (p.n >> 1), p.n, p.n);
        }
      },
      frente() {
        const { ctx, G } = k;
        const dt = Math.min(0.1, Math.max(0, G.t - antes));
        antes = G.t;
        for (const c of cinzas) {
          c.y += (c.v * (c.brasa ? -0.7 : 1) * dt) / k.H;
          c.x += (Math.sin(G.t + c.f) * 8 * dt) / k.W;
          c.y -= Math.floor(c.y);
          c.x -= Math.floor(c.x);
          ctx.fillStyle = c.brasa ? (k.hash(Math.floor(G.t * 9) + c.f) > 0.3 ? VERMELHO : '#ef8a5c') : creme(0.4);
          ctx.fillRect(Math.round(c.x * k.W), Math.round(c.y * k.H), 1, 1);
        }
      },
    };
  },
  coletaveis: [
    // Em cima do lago de lava, entre as bordas da cratera, por onde saem as pedras.
    { x: 760, altura: 146 },
    // No fim do rio de lava, colada na encosta.
    { x: 640, altura: 104 },
  ],
};
