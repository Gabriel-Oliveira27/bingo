import { CREME, creme, type Kit, PRETO, TONS, VERMELHO } from './tipos';

/* O que os mapas usam para desenhar no estilo do jogo: pontilhado em vez de degradê, contorno creme, vermelho só no fogo. */

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** Se o ponto acende, para uma densidade de 0 a 1. */
export const acende = (x: number, y: number, densidade: number) => densidade > (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;

/** Pinta um desenho ponto a ponto. `tom` vai de 0 (quase preto) a 7 (creme); o meio do caminho vira pontilhado. Null é vazado. */
export function pintar(k: Kit, w: number, h: number, tom: (x: number, y: number) => number | null) {
  const c = k.mk(w, h);
  const g = c.getContext('2d')!;
  const im = g.createImageData(w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const v = tom(x, y);
      if (v === null) continue;
      const baixo = Math.floor(v);
      const cor = TONS[Math.max(0, Math.min(7, baixo + (acende(x, y, v - baixo) ? 1 : 0)))];
      const i = (y * w + x) * 4;
      im.data[i] = cor[0];
      im.data[i + 1] = cor[1];
      im.data[i + 2] = cor[2];
      im.data[i + 3] = 255;
    }
  g.putImageData(im, 0, 0);
  return { c, g };
}

/** Um clarão redondo e pontilhado de vermelho, para pôr atrás do fogo. */
export function clarao(k: Kit, raio: number) {
  const c = k.mk(raio * 2, raio * 2);
  const g = c.getContext('2d')!;
  g.fillStyle = VERMELHO;
  for (let y = 0; y < raio * 2; y++)
    for (let x = 0; x < raio * 2; x++) {
      const d = 1 - Math.hypot(x - raio, y - raio) / raio;
      if (d > 0 && acende(x, y, d * d * 0.62)) g.fillRect(x, y, 1, 1);
    }
  return c;
}

/** Janelas acesas e apagadas numa parede. Cada andar tem 18 de altura, para caber uma pessoa. */
export function janelas(k: Kit, g: CanvasRenderingContext2D, x0: number, y0: number, w: number, h: number, semente: number, acesas = 0.34) {
  const colunas = Math.floor((w - 6) / 11);
  const sobra = Math.round((w - colunas * 11 + 4) / 2);
  for (let l = 0; l * 18 + 13 < h; l++)
    for (let c = 0; c < colunas; c++) {
      const x = x0 + sobra + c * 11;
      const y = y0 + 5 + l * 18;
      const sorte = k.hash(semente + l * 7.3 + c * 3.1);
      const acesa = sorte < acesas;
      g.fillStyle = acesa ? creme(0.5 + sorte) : '#050505';
      g.fillRect(x, y, 7, 9);
      g.fillStyle = acesa ? 'rgba(10,10,9,.6)' : creme(0.16);
      g.fillRect(x + 3, y, 1, 9);
      if (!acesa) g.fillRect(x, y + 9, 7, 1);
    }
}

/** Fogo de pé em (x, y) da tela, com `altura` pixels. Muda a cada quadro. */
export function chama(k: Kit, x: number, y: number, largura: number, altura: number, semente = 0) {
  const { ctx } = k;
  const t = k.G.t;
  for (const [cor, parte, ate] of [
    [VERMELHO, 1, 1],
    ['#ef8a5c', 0.6, 0.72],
    [CREME, 0.32, 0.45],
  ] as const) {
    ctx.fillStyle = cor;
    for (let i = 0; i < altura * ate; i += 2) {
      const f = i / altura;
      const r = largura * parte * (1 - f * 0.72) * (0.78 + 0.22 * Math.sin(i * 0.5 - t * 24 + semente));
      if (r < 0.5) continue;
      const dx = Math.sin(i * 0.13 - t * 10 + semente) * f * largura * 0.7;
      ctx.fillRect(Math.round(x + dx - r), Math.round(y - i - 2), Math.max(1, Math.round(r * 2)), 2);
    }
  }
}

/** Fumaça: bolas pontilhadas que sobem, crescem e somem. */
export class Fumaca {
  private bolas: { x: number; alt: number; vx: number; vy: number; t: number; vida: number; n: number }[] = [];
  private static arte: HTMLCanvasElement[] | null = null;
  constructor(
    private k: Kit,
    private maximo = 46,
  ) {
    Fumaca.arte ??= [7, 11, 16, 22].map((r) =>
      pintarBola(k, r),
    );
  }
  soltar(x: number, alt: number, vx = 10, vy = 22, vida = 4) {
    if (this.bolas.length < this.maximo) this.bolas.push({ x, alt, vx: vx + this.k.rnd(-4, 4), vy: vy + this.k.rnd(-4, 4), t: 0, vida, n: this.k.rnd(1) });
  }
  passo(dt: number) {
    for (let i = this.bolas.length - 1; i >= 0; i--) {
      const b = this.bolas[i];
      b.t += dt;
      b.x += b.vx * dt;
      b.alt += b.vy * dt;
      if (b.t > b.vida) this.bolas.splice(i, 1);
    }
  }
  desenhar() {
    const { ctx } = this.k;
    for (const b of this.bolas) {
      const f = b.t / b.vida;
      const c = Fumaca.arte![Math.min(3, Math.floor(f * 4))];
      ctx.globalAlpha = 0.75 * Math.min(1, b.t * 4) * (1 - f);
      ctx.drawImage(c, this.k.px(b.x) - (c.width >> 1), this.k.py(b.alt) - (c.height >> 1));
    }
    ctx.globalAlpha = 1;
  }
}
function pintarBola(k: Kit, r: number) {
  return pintar(k, r * 2, r * 2, (x, y) => {
    const d = 1 - Math.hypot(x - r, y - r) / r;
    if (d <= 0 || !acende(x, y, d * 2.2)) return null;
    return 0.5 + d * 1.1 - (y / (r * 2)) * 0.5;
  }).c;
}

/** Um desenho largo que se repete de lado, andando mais devagar que o mapa. `pe` é onde ele se apoia na tela. */
export function repetirLonge(k: Kit, c: HTMLCanvasElement, devagar: number, pe: number) {
  const desvio = (((k.G.camX * devagar) % c.width) + c.width) % c.width;
  for (let x = -Math.round(desvio); x < k.W; x += c.width) k.ctx.drawImage(c, x, Math.round(pe - c.height));
}

/** Se vale desenhar algo que vai de x0 a x1 no mapa. */
export const naTela = (k: Kit, x0: number, x1: number) => x1 - k.G.camX > -4 && x0 - k.G.camX < k.W + 4;

/** As bases têm o contorno do porta-aviões: 250 de largura, o convés na linha 56 e a torre de 72 a 110. */
export const BASE = { largura: 250, conves: 56, torre: [72, 110] } as const;

/** Placa com letras do jogo, com a moldura do próprio fundo. */
export function placa(k: Kit, g: CanvasRenderingContext2D, texto: string, x: number, y: number, escala = 1, cor = CREME, fundo = PRETO) {
  const c = k.letras(texto, cor);
  const w = c.width * escala + 6;
  const h = 7 * escala + 6;
  g.fillStyle = fundo;
  g.fillRect(x, y, w, h);
  g.strokeStyle = creme(0.6);
  g.lineWidth = 1;
  g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  g.imageSmoothingEnabled = false;
  g.drawImage(c, 0, 2, c.width, 8, x + 3, y + 3, c.width * escala, 8 * escala);
  return w;
}

/** Cruz vermelha num quadrado creme. */
export function cruz(g: CanvasRenderingContext2D, x: number, y: number, l: number) {
  const b = Math.round(l / 3.4);
  const m = Math.round((l - b) / 2);
  g.fillStyle = CREME;
  g.fillRect(x, y, l, l);
  g.fillStyle = VERMELHO;
  g.fillRect(x + m, y + 2, l - 2 * m, l - 4);
  g.fillRect(x + 2, y + m, l - 4, l - 2 * m);
}
