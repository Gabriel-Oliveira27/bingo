import { acende, BASE, cruz, janelas, naTela, pintar, placa, repetirLonge } from './pincel';
import { creme, CREME, type Fase, type Kit, type Mapa, PRETO, VERMELHO } from './tipos';

/* Cidade alagada: os telhados são as ilhas, e a água sobe até engolir os mais baixos. */

type Predio = { x: number; w: number; h: number; placa?: string; letreiro?: string; caixa?: number; antena?: number; igreja?: boolean };
const PREDIOS: Predio[] = [
  { x: 190, w: 78, h: 34, placa: 'PADARIA', caixa: 60 },
  { x: 296, w: 60, h: 96, antena: 44 },
  { x: 392, w: 84, h: 58, placa: 'ESCOLA', caixa: 6 },
  { x: 566, w: 60, h: 114, letreiro: 'HOTEL', antena: 48 },
  { x: 650, w: 84, h: 46, placa: 'FARMÁCIA', caixa: 66 },
  { x: 838, w: 96, h: 76, placa: 'MERCADO', caixa: 8 },
  { x: 962, w: 50, h: 120, antena: 12 },
  { x: 1040, w: 84, h: 60, caixa: 64 },
  { x: 1158, w: 76, h: 40 },
  { x: 1234, w: 24, h: 98, igreja: true },
];
const POSTES = [280, 372, 548, 748, 824, 948, 1026, 1142, 1290];
/** De onde a onde vai cada fio, com a altura nas pontas. Ele dá choque durante metade do ciclo. */
const FIOS = [
  { x0: 474, a0: 68, x1: 567, a1: 72, fase: 0 },
  { x0: 732, a0: 62, x1: 839, a1: 72, fase: 2.1 },
];
const CICLO = 4.4;
const CONVES = 78;
/** O que sobra acima do telhado em cada desenho: caixa d'água, antena, letreiro. */
const SOBRA = 30;

function desenharPredio(k: Kit, b: Predio) {
  const fundo = 76; // abaixo da linha d'água, para a onda nunca mostrar o fim
  const { c, g } = pintar(k, b.w, SOBRA + b.h + fundo, (x, y) => {
    const d = y - SOBRA;
    if (d < 0) return null;
    if (d === 0) return 7;
    if (d < 4) return 3.4;
    if (x === 0 || x === b.w - 1) return 2.2;
    return (x < b.w * 0.28 ? 0.85 : 0.45) + (k.hash(x * 1.3 + y * 7.7 + b.x) < 0.06 ? 0.9 : 0);
  });
  janelas(k, g, 0, SOBRA + (b.placa ? 17 : 4), b.w, b.h + fundo - 20, b.x, b.igreja ? 0 : 0.34);
  if (b.placa) placa(k, g, b.placa, Math.round((b.w - b.placa.length * 6 - 5) / 2), SOBRA + 5);
  if (b.caixa !== undefined) {
    g.fillStyle = '#b9b29a';
    g.fillRect(b.caixa, SOBRA - 10, 13, 9);
    g.fillStyle = CREME;
    g.fillRect(b.caixa - 1, SOBRA - 11, 15, 2);
    g.fillStyle = creme(0.35);
    g.fillRect(b.caixa + 9, SOBRA - 9, 3, 8);
  }
  if (b.antena !== undefined) {
    g.fillStyle = creme(0.7);
    g.fillRect(b.antena, SOBRA - 24, 1, 24);
    g.fillRect(b.antena - 4, SOBRA - 20, 9, 1);
    g.fillRect(b.antena - 3, SOBRA - 16, 7, 1);
  }
  if (b.letreiro) {
    // Em pé na parede, uma letra por andar.
    const x = 4;
    g.fillStyle = PRETO;
    g.fillRect(x, SOBRA + 8, 11, b.letreiro.length * 11 + 5);
    g.strokeStyle = VERMELHO;
    g.strokeRect(x + 0.5, SOBRA + 8.5, 10, b.letreiro.length * 11 + 4);
    [...b.letreiro].forEach((l, i) => g.drawImage(k.letras(l, CREME), x + 3, SOBRA + 10 + i * 11));
  }
  if (b.igreja) {
    g.fillStyle = CREME;
    g.fillRect(11, SOBRA - 18, 2, 18);
    g.fillRect(8, SOBRA - 13, 8, 2);
    g.fillStyle = '#050505'; // a janela do sino
    g.fillRect(7, SOBRA + 10, 10, 15);
    g.fillStyle = creme(0.75);
    g.fillRect(10, SOBRA + 15, 4, 5);
    g.fillRect(9, SOBRA + 20, 6, 2);
  }
  return c;
}

function desenharHospital(k: Kit) {
  const dk = BASE.conves;
  const { c, g } = pintar(k, BASE.largura, dk + 150, (x, y) => {
    const d = y - dk;
    if (d < -3) return null;
    if (d === -3) return 7;
    if (d < 1) return 5;
    if (x < 6 || x > 243) return null;
    if (d === 1) return 0;
    if (x === 6 || x === 243) return 3;
    return (x < 90 ? 1.1 : 0.7) + (k.hash(x * 1.7 + y * 9.3) < 0.07 ? 0.9 : 0);
  });
  janelas(k, g, 8, dk + 22, 234, 124, 17, 0.5);
  g.fillStyle = 'rgba(10,10,9,.55)';
  for (let x = 6; x < 244; x += 9) g.fillRect(x, dk - 1, 5, 1);
  placa(k, g, 'HOSPITAL', 118, dk + 4, 2);
  cruz(g, 96, dk + 5, 18);
  // A casa do elevador, no lugar da torre.
  const [t0, t1] = BASE.torre;
  for (let y = dk - 34; y < dk - 2; y++)
    for (let x = t0; x <= t1; x++) {
      const borda = y === dk - 34 || x === t0 || x === t1;
      g.fillStyle = borda ? creme(0.85) : acende(x, y, 0.2) ? '#2c2b27' : '#131312';
      g.fillRect(x, y, 1, 1);
    }
  cruz(g, t0 + 12, dk - 29, 15);
  g.fillStyle = creme(0.7);
  g.fillRect(t0 + 5, dk - 12, 8, 10);
  // Guarda-corpo e macas esperando.
  g.fillStyle = creme(0.45);
  for (const x of [130, 170]) {
    g.fillRect(x, dk - 7, 18, 1);
    g.fillRect(x + 2, dk - 6, 1, 3);
    g.fillRect(x + 15, dk - 6, 1, 3);
    g.fillRect(x, dk - 9, 4, 2);
  }
  return c;
}

function desenharLonge(k: Kit) {
  const alturas: number[] = [];
  for (let i = 0; alturas.length < 512; i++) {
    const w = 16 + Math.floor(k.hash(i + 3) * 26);
    const h = 24 + Math.floor(k.hash(i * 2.7 + 9) ** 1.6 * 78);
    for (let j = 0; j < w && alturas.length < 512; j++) alturas.push(j === w - 1 ? 14 : h);
  }
  return pintar(k, 512, 124, (x, y) => {
    const d = y - (116 - alturas[x]);
    if (d < 0) return null;
    if (d === 0) return 1.9;
    if (d > 4 && x % 5 < 2 && d % 8 < 3 && k.hash(Math.floor(x / 5) * 3.3 + Math.floor(d / 8) * 17.1) < 0.2) return 3;
    return 0.55;
  }).c;
}

function desenharCarro(k: Kit) {
  const { c, g } = pintar(k, 34, 12, (x, y) => {
    const teto = y < 6 ? x >= 8 - y && x <= 25 + (y >> 1) : true;
    if (!teto || (y > 9 && (x < 2 || x > 31))) return null;
    return y === 0 || y === 6 ? 6 : 2.2 - y * 0.08;
  });
  g.fillStyle = '#070707';
  g.fillRect(9, 2, 7, 3);
  g.fillRect(18, 2, 7, 3);
  g.fillStyle = CREME;
  g.fillRect(31, 7, 2, 2);
  g.fillStyle = VERMELHO;
  g.fillRect(1, 7, 2, 2);
  return c;
}

let arte: { predios: HTMLCanvasElement[]; hospital: HTMLCanvasElement; longe: HTMLCanvasElement; carro: HTMLCanvasElement } | null = null;

export const cidade: Fase = {
  chave: 'cidade',
  nome: 'CIDADE ALAGADA',
  meta: 14,
  tempo: 180,
  base: { nome: 'HOSPITAL', ao: 'AO HOSPITAL' },
  aviso: 'A ÁGUA ESTÁ SUBINDO! COMECE PELOS TELHADOS BAIXOS',
  historia:
    'A chuva não parou e o rio passou por cima da cidade. Quem conseguiu subiu nos telhados, e tem gente em cima de carro boiando na rua. A água continua subindo: os telhados mais baixos somem primeiro. O heliponto do hospital está livre. Cuidado com os fios entre os prédios: quando faíscam, dão choque no helicóptero.',
  falas: ['A ÁGUA TÁ SUBINDO!', 'AQUI, NO TELHADO!', 'JÁ CHEGOU NA JANELA!', 'SOCORRO! NÃO SEI NADAR!'],
  mini(g) {
    for (const [x, w, h] of [
      [2, 9, 12],
      [13, 7, 20],
      [28, 8, 23],
      [37, 8, 14],
    ]) {
      g.fillStyle = '#242421';
      g.fillRect(x, 26 - h, w, h);
      g.fillStyle = CREME;
      g.fillRect(x, 26 - h, w, 1);
      g.fillStyle = creme(0.7);
      for (let y = 29 - h; y < 22; y += 4) g.fillRect(x + 2 + ((y * 7) % 3), y, 2, 2);
    }
    g.fillStyle = '#1c1c1a';
    g.fillRect(0, 23, 46, 7);
    g.fillStyle = creme(0.6);
    for (let x = 0; x < 46; x += 2) g.fillRect(x, 23 + (x % 8 === 0 ? 1 : 0), 1, 1);
    g.fillStyle = CREME;
    g.fillRect(6, 9, 1, 4);
    g.fillRect(5, 8, 3, 1);
  },
  criar(k): Mapa {
    arte ??= { predios: PREDIOS.map((b) => desenharPredio(k, b)), hospital: desenharHospital(k), longe: desenharLonge(k), carro: desenharCarro(k) };
    const { predios, hospital, longe, carro } = arte;
    const boia = { desenho: carro, altura: 8 };
    const nivel = (t: number) => Math.min(62, -10 + t * 0.42);
    const mar = (x: number, t: number) => nivel(t) + 2.6 * Math.sin(x * 0.041 + t * 0.9) + 1.4 * Math.sin(x * 0.11 - t * 1.3);
    const ligado = (f: (typeof FIOS)[number]) => (k.G.t + f.fase) % CICLO < CICLO / 2;
    const alturaDoFio = (f: (typeof FIOS)[number], u: number) => f.a0 + (f.a1 - f.a0) * u - 14 * 4 * u * (1 - u);
    let choque = 0;

    return {
      fim: 1420,
      conves: CONVES,
      base: hospital,
      mar,
      tempestade: 0.55,
      chao(x) {
        const b = PREDIOS.find((p) => x >= p.x && x <= p.x + p.w);
        return b ? b.h : -Infinity;
      },
      grupos: [
        { x: 222, pessoas: 2, firme: true },
        { x: 436, pessoas: 3, firme: true },
        { x: 521, pessoas: 2, boia },
        { x: 686, pessoas: 3, firme: true },
        { x: 787, pessoas: 1, boia },
        { x: 892, pessoas: 3, firme: true },
        { x: 1074, pessoas: 3, firme: true },
        { x: 1192, pessoas: 2, firme: true },
      ],
      luzes(x, y) {
        const { ctx } = k;
        ctx.fillStyle = Math.floor(k.G.t * 1.4) & 1 ? VERMELHO : '#5a1a1a';
        for (const d of [4, 66, 116, 243]) ctx.fillRect(x + d, y - 5, 2, 2);
      },
      passo(dt) {
        choque -= dt;
        const h = k.G.heli;
        if (k.G.t > 75) k.dica('subindo', 'OS TELHADOS BAIXOS ESTÃO SUMINDO!', 3.6);
        for (const f of FIOS) {
          if (!ligado(f) || h.x < f.x0 - 22 || h.x > f.x1 + 22) continue;
          for (let d = -20; d <= 20; d += 5) {
            const u = (h.x + d - f.x0) / (f.x1 - f.x0);
            if (u < 0 || u > 1) continue;
            const dy = k.py(alturaDoFio(f, u)) - h.y;
            if (dy < -8 || dy > 11) continue;
            k.ferir(30 * dt);
            if (choque <= 0) {
              choque = 0.16;
              k.estilhacos(h.x + d, h.y + dy, 5, CREME, 70, 20, 0.35);
              k.bipe(1800, 300, 0.09, 0.07);
              k.dica('choque', 'OS FIOS DÃO CHOQUE! ESPERE APAGAR', 3.2);
            }
            break;
          }
        }
      },
      ceu: () => repetirLonge(k, longe, 0.16, k.H * 0.545 + 8),
      fundo() {
        const { ctx } = k;
        for (const [i, x] of POSTES.entries()) {
          if (!naTela(k, x - 12, x + 12)) continue;
          const sx = k.px(x);
          const y = k.py(30);
          ctx.fillStyle = creme(0.45);
          ctx.fillRect(sx, y, 1, 60);
          ctx.fillRect(sx, y, 7, 1);
          // Metade dos postes pisca, com a rede molhada.
          if (i % 2 || k.hash(Math.floor(k.G.t * 7) + i) > 0.4) {
            ctx.fillStyle = CREME;
            ctx.fillRect(sx + 5, y + 1, 4, 2);
            ctx.fillStyle = creme(0.07);
            for (let d = 0; d < 18; d++) ctx.fillRect(sx + 7 - (d >> 1), y + 3 + d, d + 1, 1);
          }
        }
        for (const [i, b] of PREDIOS.entries()) if (naTela(k, b.x, b.x + b.w)) ctx.drawImage(predios[i], k.px(b.x), k.py(b.h + SOBRA));
      },
      perigo() {
        const { ctx } = k;
        for (const f of FIOS) {
          if (!naTela(k, f.x0, f.x1)) continue;
          const vivo = ligado(f);
          const aviso = !vivo && (k.G.t + f.fase) % CICLO > CICLO - 0.5; // pisca antes de voltar
          for (let x = f.x0; x <= f.x1; x++) {
            const y = k.py(alturaDoFio(f, (x - f.x0) / (f.x1 - f.x0)));
            const sorte = vivo ? k.hash(x * 1.9 + Math.floor(k.G.t * 22)) : 0;
            ctx.fillStyle = vivo ? (sorte > 0.6 ? CREME : VERMELHO) : aviso && Math.floor(k.G.t * 16) & 1 ? VERMELHO : creme(0.42);
            ctx.fillRect(k.px(x), y + (sorte > 0.86 ? (sorte > 0.93 ? -2 : 2) : 0), 1, 1);
          }
        }
      },
    };
  },
  coletaveis: [
    // Embaixo do primeiro fio, entre a escola e o hotel: a corda passa pelo fio, o helicóptero leva choque.
    { x: 520, altura: 42 },
    // No vão estreito ao lado do prédio mais alto: só a ponta da corda alcança.
    { x: 1026, altura: 76 },
  ],
};
