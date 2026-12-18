import { acende, BASE, cruz, naTela, pintar, placa, repetirLonge } from './pincel';
import { creme, CREME, type Fase, type Kit, type Mapa, VERMELHO } from './tipos';

/* Pantanal alagado: o firme são as palafitas e as copas das árvores. A correnteza traz troncos e os tuiuiús voam baixo. */

/** Uma casa de palafita: o assoalho em cima dos esteios e a casa em cima de parte dele. */
type Palafita = { x: number; w: number; casa: [number, number]; deck: number; telhado: number; placa?: string };
const PALAFITAS: Palafita[] = [
  { x: 200, w: 62, casa: [218, 262], deck: 30, telhado: 54 },
  { x: 384, w: 90, casa: [384, 446], deck: 34, telhado: 68, placa: 'POUSADA' },
  { x: 700, w: 86, casa: [700, 786], deck: 32, telhado: 62, placa: 'ESCOLA' },
  { x: 1010, w: 100, casa: [1036, 1110], deck: 40, telhado: 76, placa: 'POSTO' },
  { x: 1262, w: 56, casa: [1262, 1318], deck: 26, telhado: 50 },
];
/** As árvores, pelo meio da copa: a copa é firme, e o topo é arredondado. */
type Arvore = { x: number; w: number; h: number };
const ARVORES: Arvore[] = [
  { x: 318, w: 60, h: 96 },
  { x: 628, w: 72, h: 150 },
  { x: 930, w: 58, h: 116 },
  { x: 1190, w: 70, h: 172 },
];
const topoDaCopa = (a: Arvore, x: number) => a.h - 14 * ((x - a.x) / (a.w / 2)) ** 2;
const alturaDaPalafita = (p: Palafita, x: number) => (x >= p.casa[0] && x <= p.casa[1] ? p.telhado : p.deck);
/** A correnteza desce da direita para a esquerda, até o rio onde está o barco. */
const CORRENTE = -38;
const NASCE = 1480;
const REVOADA = { primeira: 20, vel: 112, aves: 7 };
const SOBRA = 20;
const FUNDO = 70;

function desenharPalafita(k: Kit, p: Palafita) {
  const B = 2; // beiral
  const { c, g } = pintar(k, p.w + B * 2, SOBRA + p.telhado + FUNDO, (px, y) => {
    const x = p.x + px - B;
    const a = SOBRA + p.telhado - y;
    const naCasa = x >= p.casa[0] - B && x <= p.casa[1] + B;
    if (naCasa && a <= p.telhado && a > p.deck + 3) {
      // Telhado de zinco com beiral, parede de tábua.
      if (a === p.telhado) return 6;
      if (a > p.telhado - 3) return x % 3 === 0 ? 4.6 : 3;
      if (x < p.casa[0] || x > p.casa[1]) return null;
      if (a === p.telhado - 3) return 0.2;
      if (x === p.casa[0] || x === p.casa[1]) return 2;
      return (x % 5 === 0 ? 0.4 : 1.3) + (k.hash(x * 2.3 + y * 0.31) - 0.5) * 0.5;
    }
    if (x < p.x || x > p.x + p.w) return null;
    if (a <= p.deck + 3 && a > p.deck) {
      if (naCasa) return 1.1;
      // O guarda-corpo da varanda.
      return a === p.deck + 3 || (x - p.x) % 6 === 0 ? 3.2 : null;
    }
    if (a > p.deck) return null;
    if (a === p.deck) return 5.4;
    if (a > p.deck - 3 && a < p.deck) return 2.4;
    // Os esteios, com o vão aberto embaixo.
    const esteio = (x - p.x) % 14;
    if (esteio < 2 || x >= p.x + p.w - 1) return esteio === 0 ? 2.4 : 1.4;
    const diagonal = Math.abs(((x - p.x) % 14) - (p.deck - 3 - a) * 0.5) < 0.7 && a > p.deck - 26;
    return diagonal ? 1.2 : null;
  });
  const linha = (a: number) => SOBRA + p.telhado - a;
  const [c0, c1] = p.casa.map((x) => x - p.x + B);
  // Porta, janela com luz de lampião e a placa.
  g.fillStyle = '#050505';
  g.fillRect(c1 - 14, linha(p.deck) - 18 + 1, 8, 17);
  g.fillRect(c0 + 6, linha(p.deck) - 16, 9, 7);
  g.fillStyle = creme(0.6);
  g.fillRect(c0 + 8, linha(p.deck) - 14, 3, 3);
  if (p.placa) placa(k, g, p.placa, Math.round((c0 + c1 - p.placa.length * 6 - 5) / 2), linha(p.telhado) + 4);
  return c;
}

function desenharArvore(k: Kit, a: Arvore) {
  const M = 6; // folhas que passam da copa firme, só no desenho
  const w = a.w + M * 2;
  const { c } = pintar(k, w, SOBRA + a.h + FUNDO, (px, y) => {
    const x = a.x - a.w / 2 - M + px;
    const alt = SOBRA + a.h - y;
    const u = (x - a.x) / (a.w / 2);
    const topo = Math.abs(u) <= 1 ? topoDaCopa(a, x) : a.h - 14 - (Math.abs(u) - 1) * 40;
    const grossa = 34 + 7 * Math.sin(x * 0.4) + 6 * Math.sin(x * 0.13 + a.x) - Math.abs(u) ** 2 * 16;
    const d = Math.round(topo) - alt;
    if (d >= 0 && d < grossa) {
      if (d === 0) return Math.abs(u) <= 1 ? 5.4 : 3.6;
      // Tufos de folha: claros por cima e à esquerda.
      const tufo = k.hash(Math.floor((x + d * 0.5) / 5) * 3.3 + Math.floor(d / 4) * 7.9);
      const v = 2.6 - d * 0.07 - (u > 0 ? 0.5 : 0) + (tufo - 0.5) * 1.6;
      return d > grossa - 4 && !acende(px, y, 0.5) ? null : Math.max(0.4, v);
    }
    if (d < 0) return null;
    // O tronco e dois galhos.
    const meio = a.x + Math.sin(alt * 0.05 + a.x) * 2;
    const galho = Math.abs(x - meio - (topo - grossa - alt) * (x < meio ? -0.9 : 0.9)) < 1.2 && alt > topo - grossa - 14;
    if (Math.abs(x - meio) < 4) return Math.abs(x - meio) > 3 ? 2.4 : 1.2 + (k.hash(alt * 0.7 + x) < 0.2 ? 0.6 : 0);
    return galho ? 1.6 : null;
  });
  return c;
}

/** O barco-hospital, no lugar do porta-aviões: o teto é o heliponto, a casa do leme é a torre. */
function desenharBarco(k: Kit) {
  const dk = BASE.conves;
  const agua = dk - 3 + 22;
  const { c, g } = pintar(k, BASE.largura, dk + 46, (x, y) => {
    const d = y - dk;
    if (d < -3) return null;
    if (d === -3) return 7;
    if (d < 1) return 5;
    // Casco: a popa reta à esquerda, a proa sobe à direita.
    const proa = 246 - Math.max(0, (d - 4) * 1.6);
    if (x < 3 || x > proa) return null;
    if (d === 1) return 0;
    if (d < 12) return x < 8 || x > 238 ? 3 : 1.1 + (k.hash(x * 1.7 + y * 9.3) < 0.07 ? 0.9 : 0);
    if (d === 12) return 5.4;
    if (y >= agua - 1 && y <= agua) return 4.2;
    return 3.2 - d * 0.04 + (x < 60 ? 0.4 : 0);
  });
  const R = (x: number, y: number, w: number, h: number, cor: string) => {
    g.fillStyle = cor;
    g.fillRect(x, y, w, h);
  };
  // Janelas da enfermaria, vigias do casco e o nome.
  for (let x = 12; x < 232; x += 10) R(x, dk + 3, 6, 6, k.hash(x * 0.7) < 0.75 ? creme(0.85) : '#050505');
  for (let x = 16; x < 220; x += 14) R(x, dk + 15, 3, 3, '#0a0a09');
  cruz(g, 108, dk + 2, 9);
  g.drawImage(k.letras('BARCO-HOSPITAL', '#0a0a09'), 140, dk + 14);
  // Guarda-corpo do teto e a casa do leme, no lugar da torre.
  g.fillStyle = 'rgba(10,10,9,.55)';
  for (let x = 6; x < 244; x += 9) g.fillRect(x, dk - 1, 5, 1);
  const [t0, t1] = BASE.torre;
  for (let y = dk - 32; y < dk - 2; y++)
    for (let x = t0; x <= t1; x++) {
      const borda = y === dk - 32 || x === t0 || x === t1;
      g.fillStyle = borda ? creme(0.85) : acende(x, y, 0.2) ? '#2c2b27' : '#131312';
      g.fillRect(x, y, 1, 1);
    }
  for (let x = t0 + 3; x < t1 - 3; x += 7) R(x, dk - 28, 5, 6, creme(0.8));
  cruz(g, t0 + 13, dk - 18, 13);
  R(t0 + 18, dk - 44, 1, 12, creme(0.7));
  R(t0 + 14, dk - 44, 9, 1, creme(0.5));
  return c;
}

/** A mata do outro lado do campo alagado, com palmeiras. */
function desenharMata(k: Kit) {
  const w = 512;
  const V = (Math.PI * 2) / w;
  const topo = (x: number) => {
    const palmeira = Math.abs(((x + 40) % 97) - 48) < 2 ? 22 : 0;
    return 14 + 6 * Math.sin(x * V * 4 + 1) + 4 * Math.abs(Math.sin(x * V * 19)) + palmeira;
  };
  return pintar(k, w, 46, (x, y) => {
    const d = y - (44 - Math.round(topo(x)));
    if (d < 0) {
      // A copa da palmeira, em leque.
      const p = ((x + 40) % 97) - 48;
      const alto = 44 - 36;
      return Math.abs(p) < 9 && Math.abs(y - alto - Math.abs(p) * 0.45) < 1 ? 1.4 : null;
    }
    return d === 0 ? 1.9 : Math.max(0.35, 1.05 - d * 0.02 + (k.hash(x * 1.3 + y * 5.1) < 0.08 ? 0.5 : 0));
  }).c;
}

function desenharCanoa(k: Kit) {
  return pintar(k, 32, 6, (x, y) => {
    if (x < (5 - y) * 1.6 || x > 31 - (5 - y) * 1.3) return null;
    return y === 0 ? 5.4 : y === 1 ? 1.2 : 2.8 - y * 0.2;
  }).c;
}

/** Um tronco boiando com a galhada para cima: `len` de comprimento, a água na linha 10. */
function desenharTronco(k: Kit, len: number, semente: number) {
  const { c, g } = pintar(k, len, 13, (x, y) => {
    if (y < 6) return null;
    const ponta = x < 2 || x > len - 3;
    if (ponta) return y > 6 && y < 12 ? 5 : null;
    return y === 6 ? 5.6 : 3.4 - (y - 6) * 0.35 + (k.hash(x * 1.9 + semente) < 0.2 ? -1 : 0);
  });
  g.fillStyle = '#b9b29a';
  const b = Math.round(len * (0.3 + k.hash(semente) * 0.3));
  k.ln(g, b, 6, b + 5, 1);
  k.ln(g, b + 1, 6, b + 6, 1);
  k.ln(g, b + 3, 4, b - 1, 0);
  g.fillStyle = creme(0.6);
  g.fillRect(b + 5, 0, 2, 2);
  g.fillRect(b - 2, 0, 2, 1);
  return c;
}

/** O tuiuiú voando, para a direita: corpo branco, pescoço escuro com o colar vermelho. Asa em cima e embaixo. */
function desenharTuiuiu(k: Kit, asa: 0 | 1, lado: 1 | -1) {
  const c = k.mk(15, 9);
  const g = c.getContext('2d')!;
  const R = (x: number, y: number, w: number, h: number, cor: string) => {
    g.fillStyle = cor;
    g.fillRect(lado > 0 ? x : 15 - x - w, y, w, h);
  };
  R(0, 4, 3, 1, creme(0.5)); // pernas
  R(3, 4, 6, 2, CREME); // corpo
  R(9, 4, 2, 1, '#55524a'); // pescoço
  R(10, 4, 1, 1, VERMELHO); // o colar
  R(11, 3, 2, 2, '#55524a'); // cabeça
  R(13, 4, 2, 1, creme(0.75)); // bico
  if (asa) {
    R(4, 3, 5, 1, CREME);
    R(5, 1, 3, 2, creme(0.85));
    R(6, 0, 2, 1, '#55524a');
  } else {
    R(4, 6, 5, 1, CREME);
    R(5, 7, 3, 1, creme(0.85));
    R(6, 8, 2, 1, '#55524a');
  }
  return c;
}

function desenharAguape(k: Kit, semente: number) {
  return pintar(k, 16, 4, (x, y) => {
    const r = 1 - Math.abs(x - 7.5) / 8;
    if (y < 3 - r * 4 || !acende(x, y, 0.4 + r * 0.6)) return null;
    return 1.6 + k.hash(x * 2.1 + y + semente) * 1.8;
  }).c;
}

const TRONCO_FALAS = ['O TRONCO ME ACERTOU!', 'AI! O GALHO!', 'NÃO DEU PRA SEGURAR!'];

let arte: {
  palafitas: HTMLCanvasElement[];
  arvores: HTMLCanvasElement[];
  barco: HTMLCanvasElement;
  mata: HTMLCanvasElement;
  canoa: HTMLCanvasElement;
  troncos: HTMLCanvasElement[];
  aves: HTMLCanvasElement[][];
  aguapes: HTMLCanvasElement[];
} | null = null;

export const pantanal: Fase = {
  chave: 'pantanal',
  nome: 'PANTANAL ALAGADO',
  meta: 22,
  tempo: 250,
  base: { nome: 'BARCO-HOSPITAL', ao: 'AO BARCO-HOSPITAL' },
  aviso: 'TRONCOS NA CORRENTEZA: LEVE A CORDA ALTA',
  historia:
    'A cheia veio de uma vez e o Pantanal virou um mar só. Quem mora nas palafitas subiu no telhado, e tem gente até no alto das árvores. A correnteza traz troncos que derrubam quem está na corda, e os bandos de tuiuiús fogem da chuva voando baixo. O barco-hospital espera no rio.',
  falas: ['A CHEIA LEVOU O GADO!', 'AQUI, NA ÁRVORE!', 'OLHA O TRONCO!', 'A PALAFITA TÁ BALANÇANDO!'],
  mini(g, k) {
    g.fillStyle = '#1c1c1a';
    g.fillRect(0, 23, 46, 7);
    g.fillStyle = creme(0.5);
    for (let x = 0; x < 46; x += 2) g.fillRect(x, 23, 1, 1);
    // A palafita, a árvore e um tronco boiando.
    g.fillStyle = creme(0.5);
    for (const x of [4, 9, 14]) g.fillRect(x, 18, 1, 6);
    g.fillStyle = CREME;
    g.fillRect(3, 17, 13, 1);
    g.fillStyle = '#33322c';
    g.fillRect(5, 11, 9, 6);
    g.fillStyle = CREME;
    g.fillRect(4, 10, 11, 1);
    g.fillStyle = '#3a3934';
    g.fillRect(31, 14, 2, 10);
    for (let y = 0; y < 8; y++)
      for (let x = 0; x < 16; x++) {
        const r = Math.hypot((x - 7.5) / 8, (y - 4) / 4.4);
        if (r < 1 && k.hash(x * 3 + y * 7) < 0.85) {
          g.fillStyle = y < 2 ? CREME : creme(0.45 + (1 - r) * 0.3);
          g.fillRect(24 + x, 7 + y, 1, 1);
        }
      }
    g.fillStyle = '#8f8b7a';
    g.fillRect(18, 23, 9, 2);
    g.fillRect(22, 21, 1, 2);
    // O bando no céu.
    g.fillStyle = CREME;
    for (const [x, y] of [[30, 2], [26, 4], [34, 4], [22, 6], [38, 6]]) {
      g.fillRect(x, y, 3, 1);
      g.fillRect(x + 1, y - 1, 1, 1);
    }
    g.fillStyle = VERMELHO;
    g.fillRect(33, 2, 1, 1);
  },
  criar(k): Mapa {
    arte ??= {
      palafitas: PALAFITAS.map((p) => desenharPalafita(k, p)),
      arvores: ARVORES.map((a) => desenharArvore(k, a)),
      barco: desenharBarco(k),
      mata: desenharMata(k),
      canoa: desenharCanoa(k),
      troncos: [22, 28, 34, 40].map((l, i) => desenharTronco(k, l, i * 3.7)),
      aves: [1, -1].map((lado) => [0, 1].map((asa) => desenharTuiuiu(k, asa as 0 | 1, lado as 1 | -1))),
      aguapes: [0, 1, 2].map((i) => desenharAguape(k, i * 5.1)),
    };
    const { palafitas, arvores, barco, mata, canoa, troncos, aves, aguapes } = arte;
    const boia = { desenho: canoa, altura: 3 };
    const mar = (x: number, t: number) => 1.8 * Math.sin(x * 0.031 + t * 0.8) + 0.9 * Math.sin(x * 0.09 - t * 1.2);
    // Os troncos que a correnteza traz. Começam espalhados pelo mapa.
    type Tronco = { x: number; v: number; tipo: number; ph: number; bateu: number };
    const lista: Tronco[] = [];
    const novoTronco = (x: number) => lista.push({ x, v: CORRENTE * k.rnd(0.8, 1.2), tipo: Math.floor(k.rnd(4)), ph: k.rnd(6), bateu: 0 });
    for (const x of [380, 600, 820, 1060, 1300]) novoTronco(x + k.rnd(-40, 40));
    let proximoTronco = 2;
    const meio = (t: Tronco) => [22, 28, 34, 40][t.tipo] / 2;
    // O bando: um V de tuiuiús que cruza a tela na altura do helicóptero.
    type Ave = { dx: number; da: number; ph: number; viva: boolean };
    const bando = { x: 0, alt: 0, lado: 1 as 1 | -1, ativo: false, aves: [] as Ave[], piado: 0 };
    let revoada = REVOADA.primeira;
    const caidas: { x: number; y: number; vy: number; t: number; lado: 1 | -1 }[] = [];
    const aguape = Array.from({ length: 12 }, (_, i) => ({ x: 200 + i * 110 + k.rnd(-30, 30), tipo: i % 3 }));
    const piscar = () => Math.floor(k.G.t * 6) & 1;

    return {
      fim: 1440,
      tempestade: 0.45,
      base: barco,
      mar,
      chao(x) {
        for (const p of PALAFITAS) if (x >= p.x && x <= p.x + p.w) return alturaDaPalafita(p, x);
        for (const a of ARVORES) if (Math.abs(x - a.x) <= a.w / 2) return topoDaCopa(a, x);
        return -Infinity;
      },
      grupos: [
        { x: 242, pessoas: 2, firme: true },
        { x: 318, pessoas: 2, firme: true },
        { x: 461, pessoas: 3, firme: true },
        { x: 540, pessoas: 2, boia },
        { x: 628, pessoas: 3, firme: true },
        { x: 743, pessoas: 3, firme: true },
        { x: 852, pessoas: 2, boia },
        { x: 930, pessoas: 2, firme: true },
        { x: 1023, pessoas: 3, firme: true },
        { x: 1190, pessoas: 3, firme: true },
        { x: 1290, pessoas: 2, firme: true },
      ],
      luzes(x, y) {
        k.ctx.fillStyle = Math.floor(k.G.t * 1.4) & 1 ? VERMELHO : '#5a1a1a';
        for (const d of [4, 60, 116, 243]) k.ctx.fillRect(x + d, y - 5, 2, 2);
        k.ctx.fillStyle = CREME;
        k.ctx.fillRect(x + BASE.torre[0] + 17, y - 47, 3, 2);
      },
      passo(dt) {
        const { G } = k;
        const h = G.heli;
        // Troncos: nascem rio acima e descem até o rio do barco.
        proximoTronco -= dt;
        if (proximoTronco <= 0 && lista.length < 12) {
          proximoTronco = k.rnd(3, 4.6);
          novoTronco(NASCE);
        }
        for (let i = lista.length - 1; i >= 0; i--) {
          const t = lista[i];
          t.x += t.v * dt;
          t.bateu = Math.max(0, t.bateu - dt);
          if (t.x < 150) {
            lista.splice(i, 1);
            continue;
          }
          const m = meio(t);
          const agua = mar(t.x, G.t);
          if (Math.abs(t.x - h.x) > m + 260) continue;
          if (G.t > 7 && Math.abs(t.x - h.x) < 200) k.dica('tronco', 'TRONCO NA CORRENTEZA! LEVE A CORDA ALTA', 3.4);
          // Quem está na corda baixa leva a pancada da galhada.
          for (let j = G.riders.length - 1; j >= 0; j--) {
            const c = G.chain[k.NOS_CORDA + j];
            if (c && Math.abs(c.x - t.x) < m + 3 && c.y + 6 > k.py(agua + 10) && c.y < k.py(agua - 4)) k.soltar(j, TRONCO_FALAS);
          }
          if (!t.bateu && Math.abs(h.x - t.x) < m + 22 && h.y + 11 > k.py(agua + 9)) {
            t.bateu = 1.2;
            k.ferir(10);
            h.vy = Math.min(h.vy, -50);
            G.shk = Math.max(G.shk, 2);
            k.estilhacos(t.x, k.py(agua + 4), 8, '#8f8b7a', 50, 30, 0.6);
            k.estrondo(0.25, 500, 0.2);
          }
        }
        for (const a of aguape) {
          a.x += CORRENTE * 0.55 * dt;
          if (a.x < 150) a.x += 1330;
        }
        // O bando de tuiuiús.
        revoada -= dt;
        if (!bando.ativo && revoada <= 0 && h.x < 170) revoada = 2;
        if (!bando.ativo && revoada <= 0) {
          const lado: 1 | -1 = k.rnd(1) < 0.5 ? 1 : -1;
          const alt = Math.max(70, Math.min(200, k.py(0) - h.y + k.rnd(-18, 18)));
          Object.assign(bando, { lado, alt, x: h.x - lado * (k.W / 2 + 280), ativo: true, piado: 0 });
          bando.aves = Array.from({ length: REVOADA.aves }, (_, i) => {
            const fila = Math.ceil(i / 2);
            return { dx: -lado * fila * 11, da: (i % 2 ? 1 : -1) * fila * 6, ph: k.rnd(6), viva: true };
          });
          k.dica('aves', 'BANDO DE TUIUIÚS! SUBA OU DESÇA PARA DESVIAR', 3.4);
        }
        if (bando.ativo) {
          bando.x += bando.lado * REVOADA.vel * dt;
          bando.piado -= dt;
          if (bando.piado <= 0 && Math.abs(bando.x - h.x) < k.W) {
            bando.piado = k.rnd(0.35, 0.7);
            k.bipe(2300, 3100, 0.07, 0.03);
          }
          for (const a of bando.aves) {
            if (!a.viva) continue;
            const x = bando.x + a.dx;
            const y = k.py(bando.alt + a.da + Math.sin(G.t * 7 + a.ph) * 2);
            if (Math.abs(x - h.x) < 26 && Math.abs(y - h.y) < 12) {
              a.viva = false;
              k.ferir(7);
              h.vx += bando.lado * 30;
              G.shk = Math.max(G.shk, 2.2);
              k.estilhacos(x, y, 10, CREME, 60, 10, 0.9);
              k.estrondo(0.18, 900, 0.14);
              caidas.push({ x, y, vy: -30, t: 0, lado: bando.lado });
            }
          }
          if ((bando.x - h.x) * bando.lado > k.W / 2 + 320) {
            bando.ativo = false;
            revoada = k.rnd(15, 21);
          }
        }
        for (let i = caidas.length - 1; i >= 0; i--) {
          const c = caidas[i];
          c.t += dt;
          c.vy += 220 * dt;
          c.y += c.vy * dt;
          c.x += c.lado * 20 * dt;
          if (c.y > k.py(mar(c.x, G.t)) || c.t > 3) caidas.splice(i, 1);
        }
      },
      ceu: () => repetirLonge(k, mata, 0.14, k.H * 0.545 + 10),
      fundo() {
        const { ctx } = k;
        for (const [i, a] of ARVORES.entries()) {
          if (naTela(k, a.x - a.w / 2 - 6, a.x + a.w / 2 + 6)) ctx.drawImage(arvores[i], k.px(a.x - a.w / 2 - 6), k.py(a.h + SOBRA));
        }
        for (const [i, p] of PALAFITAS.entries()) {
          if (naTela(k, p.x - 2, p.x + p.w + 2)) ctx.drawImage(palafitas[i], k.px(p.x - 2), k.py(p.telhado + SOBRA));
        }
      },
      perigo() {
        const { ctx, G } = k;
        // A correnteza: riscos na água andando rio abaixo, e os aguapés.
        ctx.fillStyle = creme(0.28);
        const x0 = Math.floor(G.camX / 37) - 1;
        for (let i = x0; i < x0 + k.W / 37 + 2; i++) {
          const x = i * 37 + ((((G.t * CORRENTE * 1.2 + k.hash(i) * 37) % 37) + 37) % 37);
          if (x < 140) continue;
          const y = k.py(mar(x, G.t)) + 3 + Math.floor(k.hash(i * 1.7) * 9);
          ctx.fillRect(k.px(x), y, 5 + Math.floor(k.hash(i + 3) * 6), 1);
        }
        for (const a of aguape) {
          if (naTela(k, a.x - 8, a.x + 8)) ctx.drawImage(aguapes[a.tipo], k.px(a.x) - 8, k.py(mar(a.x, G.t)) - 2);
        }
        for (const t of lista) {
          const m = meio(t);
          if (!naTela(k, t.x - m, t.x + m)) continue;
          ctx.drawImage(troncos[t.tipo], k.px(t.x) - m, k.py(mar(t.x, G.t)) - 10 + Math.round(Math.sin(G.t * 1.6 + t.ph)));
        }
        if (bando.ativo) {
          const lado = bando.lado > 0 ? 0 : 1;
          for (const a of bando.aves) {
            if (!a.viva) continue;
            const x = k.px(bando.x + a.dx);
            if (x < -16 || x > k.W + 16) continue;
            const asa = Math.sin(G.t * 9 + a.ph) > 0 ? 1 : 0;
            ctx.drawImage(aves[lado][asa], x - 7, k.py(bando.alt + a.da + Math.sin(G.t * 7 + a.ph) * 2) - 4);
          }
        }
        for (const c of caidas) {
          ctx.globalAlpha = Math.max(0, 1 - c.t / 3);
          ctx.drawImage(aves[c.lado > 0 ? 0 : 1][Math.floor(c.t * 12) & 1], k.px(c.x) - 7, Math.round(c.y) - 4);
        }
        ctx.globalAlpha = 1;
      },
      frente() {
        // De onde vem o bando, enquanto ele ainda está fora da tela.
        if (!bando.ativo || !piscar()) return;
        const { ctx, G } = k;
        const sx = bando.x - G.camX;
        const vindo = (bando.lado > 0 && sx < -10) || (bando.lado < 0 && sx > k.W + 10);
        if (!vindo) return;
        const esq = bando.lado > 0;
        const x = esq ? 4 : k.W - 4;
        const y = Math.max(40, Math.min(k.H - 80, k.py(bando.alt)));
        ctx.fillStyle = VERMELHO;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (esq ? 7 : -7), y - 5);
        ctx.lineTo(x + (esq ? 7 : -7), y + 5);
        ctx.closePath();
        ctx.fill();
        k.texto('AVES', esq ? x + 10 : x - 10, y - 4, VERMELHO, 1, esq ? 'left' : 'right');
      },
    };
  },
  coletaveis: [
    // No vão estreito entre a primeira árvore e a pousada, rente à correnteza: só a corda chega.
    { x: 367, altura: 38 },
    // Acima da árvore mais alta, no caminho dos bandos.
    { x: 1190, altura: 206 },
    // Rio acima, quase na água, de onde descem os troncos.
    { x: 1410, altura: 16 },
  ],
};
