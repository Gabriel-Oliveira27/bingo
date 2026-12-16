import { chama, clarao, Fumaca, naTela, pintar } from './pincel';
import { creme, CREME, type Fase, type Kit, type Mapa, VERMELHO } from './tipos';

/* Plataformas de petróleo pegando fogo: cada queimador cospe uma coluna de fogo de tempos em tempos. */

type Plataforma = { x: number; w: number; h: number; jatos: number[]; torre: number };
const PLATAFORMAS: Plataforma[] = [
  { x: 300, w: 140, h: 72, jatos: [318, 424], torre: 98 },
  { x: 600, w: 172, h: 92, jatos: [612, 686, 760], torre: 22 },
  { x: 950, w: 162, h: 80, jatos: [962, 1031, 1100], torre: 96 },
];
const ESQ = 8;
const DIR = 40;
const TOPO = 86;
/** O ciclo de um jato: quieto, avisa, queima. */
const CICLO = 5.2;
const AVISO = 2.5;
const QUEIMA = 3.5;
const ALCANCE = 98;

function desenharPlataforma(k: Kit, p: Plataforma) {
  const c = k.mk(p.w + ESQ + DIR, TOPO + p.h + 70);
  const g = c.getContext('2d')!;
  const R = (x: number, y: number, w: number, h: number, cor: string) => {
    g.fillStyle = cor;
    g.fillRect(x, y, w, h);
  };
  // Torre de perfuração, ao fundo: treliça apagada.
  const tx = ESQ + p.torre;
  g.fillStyle = creme(0.3);
  k.ln(g, tx, TOPO, tx + 11, 4);
  k.ln(g, tx + 32, TOPO, tx + 21, 4);
  for (let i = 0; i < 6; i++) {
    const a = i * 1.83;
    const y = TOPO - i * 14;
    k.ln(g, Math.round(tx + a), y, Math.round(tx + 32 - a - 1.83), y - 14);
    k.ln(g, Math.round(tx + 32 - a), y, Math.round(tx + a + 1.83), y - 14);
    R(Math.round(tx + a), y - 14, Math.round(32 - a * 2), 1, creme(0.26));
  }
  R(tx + 10, 2, 13, 3, creme(0.45));
  // Casario ao fundo, com janelas.
  const cx = p.torre > 60 ? ESQ + 40 : ESQ + p.w - 78;
  const casa = pintar(k, 42, 22, (x, y) => (y === 0 || x === 0 || x === 41 ? 3 : 0.7 + (k.hash(x * 3.1 + y * 5.3) < 0.1 ? 0.8 : 0)));
  g.drawImage(casa.c, cx, TOPO - 22);
  for (let i = 0; i < 5; i++) R(cx + 4 + i * 8, TOPO - 16, 4, 4, i % 3 === 1 ? creme(0.2) : creme(0.75));
  // Convés: chapa, faixa de perigo e guarda-corpo.
  const deck = pintar(k, p.w, 11, (x, y) => (y === 0 ? 7 : y < 3 ? 4.6 : y < 8 ? (Math.floor((x + y) / 5) % 2 ? 4.2 : 0.2) : 1.4));
  g.drawImage(deck.c, ESQ, TOPO);
  g.fillStyle = creme(0.28);
  for (let x = 2; x < p.w; x += 9) g.fillRect(ESQ + x, TOPO - 6, 1, 6);
  g.fillRect(ESQ, TOPO - 6, p.w, 1);
  // Pernas cruzadas. O vão é fechado pela treliça: dali o helicóptero não passa.
  const base = TOPO + 11;
  const fundo = TOPO + p.h + 70 - base;
  const pernas = [4, p.w * 0.34, p.w * 0.66, p.w - 8].map((x) => ESQ + Math.round(x));
  g.fillStyle = 'rgba(16,16,15,.82)';
  g.fillRect(pernas[0], base, pernas[3] - pernas[0], fundo);
  for (const x of pernas) {
    R(x, base, 4, fundo, '#55524a');
    R(x, base, 1, fundo, creme(0.8));
  }
  g.fillStyle = creme(0.36);
  for (let i = 0; i < 3; i++)
    for (let y = base; y < base + fundo; y += 44) {
      k.ln(g, pernas[i] + 4, y, pernas[i + 1], y + 40);
      k.ln(g, pernas[i + 1], y, pernas[i] + 4, y + 40);
    }
  R(pernas[0], base + 42, pernas[3] - pernas[0], 2, creme(0.5));
  // Tubos que descem e a lança do queimador, à direita.
  R(ESQ + Math.round(p.w / 2), base, 2, fundo, creme(0.3));
  g.fillStyle = creme(0.75);
  k.ln(g, ESQ + p.w - 2, TOPO + 2, ESQ + p.w + 26, TOPO - 26);
  k.ln(g, ESQ + p.w - 2, TOPO + 8, ESQ + p.w + 26, TOPO - 24);
  R(ESQ + p.w + 24, TOPO - 29, 5, 5, CREME);
  for (const j of p.jatos) {
    const x = ESQ + j - p.x;
    R(x - 5, TOPO - 5, 11, 5, '#3a3934');
    R(x - 6, TOPO - 6, 13, 2, CREME);
  }
  return c;
}

/** Os gritos de quem levou uma chamuscada na corda. */
const QUEIMOU = ['AI! QUEIMOU!', 'TÁ QUENTE! TÁ QUENTE!', 'SOLTEI! O FOGO!'];

let arte: { plataformas: HTMLCanvasElement[]; brilho: HTMLCanvasElement } | null = null;

export const plataforma: Fase = {
  chave: 'plataforma',
  nome: 'FOGO NA PLATAFORMA',
  meta: 10,
  tempo: 170,
  base: { nome: 'PORTA-AVIÕES', ao: 'AO PORTA-AVIÕES' },
  aviso: 'PASSE ENTRE UM JATO DE FOGO E OUTRO',
  historia:
    'Um raio acertou as plataformas de petróleo. Os queimadores perderam o controle e cospem colunas de fogo no convés, de tempos em tempos. Quando o bico acender em vermelho, saia de perto: vem chama. Quem estiver na corda solta as mãos se passar pelo fogo. Tire todo mundo antes que tudo vá pelos ares.',
  falas: ['O CONVÉS TÁ FERVENDO!', 'VAI EXPLODIR TUDO!', 'CUIDADO COM O FOGO!', 'TIRA A GENTE DAQUI!'],
  mini(g, k) {
    g.fillStyle = '#1c1c1a';
    g.fillRect(0, 25, 46, 5);
    g.fillStyle = creme(0.5);
    for (let x = 0; x < 46; x += 2) g.fillRect(x, 25, 1, 1);
    g.fillStyle = creme(0.55);
    for (const x of [8, 20, 35]) g.fillRect(x, 17, 2, 9);
    k.ln(g, 10, 24, 20, 17);
    k.ln(g, 22, 17, 35, 24);
    g.fillStyle = CREME;
    g.fillRect(5, 15, 36, 2);
    g.fillStyle = creme(0.4);
    k.ln(g, 22, 14, 26, 2);
    k.ln(g, 32, 14, 28, 2);
    for (const [x, h] of [
      [11, 12],
      [38, 9],
    ]) {
      for (let i = 0; i < h; i++) {
        const r = Math.max(1, Math.round((1 - i / h) * 3));
        g.fillStyle = VERMELHO;
        g.fillRect(x - r, 14 - i, r * 2, 1);
        if (i < h / 2) {
          g.fillStyle = CREME;
          g.fillRect(x - 1, 14 - i, 2, 1);
        }
      }
    }
  },
  criar(k): Mapa {
    arte ??= { plataformas: PLATAFORMAS.map((p) => desenharPlataforma(k, p)), brilho: clarao(k, 120) };
    const { plataformas, brilho } = arte;
    const fumaca = new Fumaca(k, 54);
    let solta = 0;
    /** A explosão de uma plataforma inteira: todos os jatos dela de uma vez. */
    let explosao = { qual: -1, t: 0 };
    let proxima = 24;
    const jatos = PLATAFORMAS.flatMap((p, i) => p.jatos.map((x, j) => ({ x, i, h: p.h, fase: j * 1.75 + i * 0.9, ardia: false })));
    const momento = (j: (typeof jatos)[number]) => {
      if (explosao.qual === j.i) return explosao.t < 1.1 ? AVISO + explosao.t * 0.9 : Math.min(CICLO, QUEIMA + explosao.t - 1.1);
      return (k.G.t + j.fase) % CICLO;
    };
    /** Altura da coluna de fogo agora. */
    const fogo = (j: (typeof jatos)[number]) => {
      const m = momento(j);
      return m < QUEIMA ? 0 : ALCANCE * Math.min(1, (m - QUEIMA) * 6, (CICLO - m) * 5);
    };
    const lanca = (p: Plataforma) => ({ x: p.x + p.w + 26, a: p.h + 29 });

    return {
      fim: 1300,
      tempestade: 0.7,
      mar: (x, t) => k.onda(x, t, 0.5),
      chao(x) {
        const p = PLATAFORMAS.find((q) => x >= q.x && x <= q.x + q.w);
        return p ? p.h : -Infinity;
      },
      grupos: [
        { x: 371, pessoas: 3, firme: true },
        { x: 515, pessoas: 2 },
        { x: 649, pessoas: 3, firme: true },
        { x: 723, pessoas: 2, firme: true },
        { x: 868, pessoas: 2 },
        { x: 996, pessoas: 3, firme: true },
        { x: 1066, pessoas: 3, firme: true },
      ],
      passo(dt) {
        const { G } = k;
        const h = G.heli;
        fumaca.passo(dt);
        solta -= dt;
        if (solta <= 0) {
          solta = 0.16;
          const p = PLATAFORMAS[Math.floor(k.rnd(3))];
          if (Math.abs(p.x + p.w / 2 - h.x) < k.W + 200) fumaca.soltar(k.rnd(1) < 0.5 ? lanca(p).x : p.jatos[0], p.h + 34, 9, 30, 4.6);
        }
        proxima -= dt;
        if (explosao.qual >= 0 && (explosao.t += dt) > 1.1 + CICLO - QUEIMA) explosao = { qual: -1, t: 0 };
        if (proxima <= 0) {
          proxima = k.rnd(17, 24);
          // A mais perto do helicóptero: é para lá que ele vai.
          const perto = PLATAFORMAS.map((p, i) => ({ i, d: Math.abs(p.x + p.w / 2 - h.x) })).sort((a, b) => a.d - b.d)[0];
          if (perto.d < 320) {
            explosao = { qual: perto.i, t: 0 };
            G.shk = Math.max(G.shk, 2);
            k.estrondo(1, 180, 0.3);
            k.dica('explosao', 'VAI EXPLODIR! SUBA!', 2.6);
          }
        }
        for (const j of jatos) {
          const altura = fogo(j);
          const arde = altura > 20;
          if (arde && !j.ardia && Math.abs(j.x - h.x) < 260) {
            k.estrondo(0.9, 520, 0.2);
            k.estilhacos(j.x, k.py(j.h + 8), 8, VERMELHO, 60, 90, 0.8);
          }
          j.ardia = arde;
          if (!arde) continue;
          const pe = k.py(j.h);
          if (Math.abs(h.x - j.x) < 24 && h.y > pe - altura - 6 && h.y < pe) {
            k.ferir(34 * dt);
            h.vy -= 60 * dt; // o ar quente empurra para cima
          }
          for (let i = G.riders.length - 1; i >= 0; i--) {
            const p = G.chain[k.NOS_CORDA + i];
            if (p && Math.abs(p.x - j.x) < 8 && p.y > pe - altura && p.y < pe) k.soltar(i, QUEIMOU);
          }
        }
        for (const p of PLATAFORMAS) {
          const l = lanca(p);
          if (Math.abs(h.x - l.x) < 24 && Math.abs(h.y - k.py(l.a + 8)) < 16) k.ferir(22 * dt);
        }
      },
      ceu() {
        for (const p of PLATAFORMAS) {
          const x = Math.round(k.W / 2 + (p.x + p.w / 2 - k.G.camX - k.W / 2) * 0.9 - 120);
          if (x > k.W || x < -240) continue;
          k.ctx.globalAlpha = 0.55 + 0.2 * k.hash(Math.floor(k.G.t * 9) + p.x);
          k.ctx.drawImage(brilho, x, k.py(p.h + 40) - 120);
        }
        k.ctx.globalAlpha = 1;
      },
      fundo() {
        fumaca.desenhar();
        for (const [i, p] of PLATAFORMAS.entries()) if (naTela(k, p.x - ESQ, p.x + p.w + DIR)) k.ctx.drawImage(plataformas[i], k.px(p.x - ESQ), k.py(p.h) - TOPO);
      },
      perigo() {
        const { ctx, G } = k;
        for (const [i, p] of PLATAFORMAS.entries()) {
          if (!naTela(k, p.x - 60, p.x + p.w + 60)) continue;
          const l = lanca(p);
          chama(k, k.px(l.x), k.py(l.a), 6, 24, i * 4);
          // Óleo queimando na água, entre as pernas e em volta.
          for (let j = 0; j < 7; j++) {
            const x = p.x - 22 + ((j * 37 + i * 13) % (p.w + 44));
            const y = k.py(k.onda(x, G.t, 0.5));
            chama(k, k.px(x), y + 2, 4, 9 + 6 * k.hash(j + Math.floor(G.t * 5)), j);
          }
        }
        for (const j of jatos) {
          if (!naTela(k, j.x - 20, j.x + 20)) continue;
          const m = momento(j);
          const x = k.px(j.x);
          const y = k.py(j.h);
          if (m > AVISO && m < QUEIMA) {
            const f = (m - AVISO) / (QUEIMA - AVISO);
            ctx.fillStyle = Math.floor(G.t * 14) & 1 ? VERMELHO : CREME;
            ctx.fillRect(x - 6, y - 6, 13, 2);
            chama(k, x, y - 6, 2.5, 4 + f * 9, j.x);
            if (k.hash(Math.floor(G.t * 30) + j.x) < 0.5) ctx.fillRect(x + Math.round((k.hash(G.t) - 0.5) * 12), y - 9 - Math.round(k.hash(G.t + 1) * 16), 1, 1);
          } else if (m >= QUEIMA) chama(k, x, y - 5, 9, fogo(j), j.x);
        }
      },
    };
  },
};
