/** O que as brincadeiras do desempate têm em comum: o palco de 1600 × 900, as cores, as bolinhas com nome e a física. */

export const LARGURA = 1600;
export const ALTURA = 900;

export type Barulho = {
  /** Instante, em ms desde o clique. */
  t: number;
  som: 'contagem' | 'largada' | 'toque' | 'tique' | 'rufo' | 'sopro';
  /** De 0 a 1. */
  forca: number;
};

/** Uma brincadeira pronta: desenhar é só uma conta sobre o tempo, então dá para entrar no meio dela. */
export type Cena = {
  /** Do clique até dar para ver quem levou. */
  duracaoMs: number;
  desenhar: (p: Pincel, t: number) => void;
  barulhos: Barulho[];
};

export type Elenco = {
  /** Os nomes como cabem numa bolinha, na ordem dos participantes. */
  nomes: string[];
  /** Posição de quem levou. */
  ganhador: number;
  semente: number;
};

/** O canvas, já na escala do palco, e a família da letra do site. */
export type Pincel = { c: CanvasRenderingContext2D; letra: string };

export const AZUL = '#312783';
export const TINTA = '#1f1960';
const CORES = ['#e30613', '#f2b705', '#16a35d', '#3fb8e8', '#ff7f1f', '#ff7bab', '#a8d53c', '#b48cff', '#f4f1ff', '#14c3b2', '#c06a2b', '#ffe68a'];
export const corDe = (i: number) => CORES[i % CORES.length];

/** Texto escuro ou branco, o que se lê melhor sobre a cor. */
export function textoSobre(cor: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(cor.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.3 ? TINTA : '#ffffff';
}

const misturar = (cor: string, com: number, quanto: number) =>
  `rgb(${[1, 3, 5].map((i) => Math.round(parseInt(cor.slice(i, i + 2), 16) * (1 - quanto) + com * quanto)).join(' ')})`;
export const clarear = (cor: string, quanto: number) => misturar(cor, 255, quanto);
export const escurecer = (cor: string, quanto: number) => misturar(cor, 0, quanto);

export const limitar = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
/** Em que ponto de `de` a `ate` o tempo está, de 0 a 1. */
export const parte = (t: number, de: number, ate: number) => limitar((t - de) / (ate - de));
export const suave = (u: number) => u * u * (3 - 2 * u);
export const desacelerar = (u: number, forca = 3) => 1 - (1 - u) ** forca;

/** Escreve no maior tamanho que cabe na largura, até `maximo`. */
export function escrever({ c, letra }: Pincel, texto: string, x: number, y: number, largura: number, maximo: number, cor: string, contorno?: string) {
  c.font = `900 ${maximo}px ${letra}`;
  const tamanho = Math.min(maximo, (maximo * largura) / Math.max(1, c.measureText(texto).width));
  c.font = `900 ${tamanho}px ${letra}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  if (contorno) {
    c.lineJoin = 'round';
    c.lineWidth = tamanho * 0.28;
    c.strokeStyle = contorno;
    c.strokeText(texto, x, y + tamanho * 0.04);
  }
  c.fillStyle = cor;
  c.fillText(texto, x, y + tamanho * 0.04);
}

/** Dá para ler o nome dentro de uma bolinha deste tamanho? */
export function cabeNaBolinha({ c, letra }: Pincel, nome: string, r: number) {
  c.font = `900 20px ${letra}`;
  return c.measureText(nome).width <= r * 1.72;
}

/** Uma bolinha colorida com o nome. `escrito`: quanto do nome já foi escrito, de 0 a 1. */
export function bolinha(p: Pincel, nome: string, cor: string, x: number, y: number, r: number, escrito = 1) {
  const { c } = p;
  const luz = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.08, x, y, r);
  luz.addColorStop(0, clarear(cor, 0.65));
  luz.addColorStop(0.35, clarear(cor, 0.12));
  luz.addColorStop(0.8, cor);
  luz.addColorStop(1, escurecer(cor, 0.28));
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = luz;
  c.fill();
  if (escrito <= 0) return;
  c.save();
  c.beginPath();
  c.rect(x - r, y - r, 2 * r * escrito, 2 * r);
  c.clip();
  escrever(p, nome, x, y, r * 1.72, r * 0.62, textoSobre(cor));
  c.restore();
}

/** Fita de presente: listras brancas e vermelhas, como a borda das telas. */
export function fita(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, desliza = 0) {
  c.save();
  c.beginPath();
  c.roundRect(x, y, w, h, Math.min(w, h) / 2);
  c.clip();
  c.fillStyle = '#ffffff';
  c.fillRect(x, y, w, h);
  c.fillStyle = '#e30613';
  const passo = h * 1.6;
  for (let i = x - h * 2 - (desliza % passo); i < x + w + h; i += passo) {
    c.beginPath();
    c.moveTo(i, y + h);
    c.lineTo(i + h, y);
    c.lineTo(i + h + passo / 2, y);
    c.lineTo(i + passo / 2, y + h);
    c.fill();
  }
  c.restore();
}

/* ─────────────── Física das bolinhas ─────────────── */

export type Corpo = { x: number; y: number; vx: number; vy: number; r: number };
export const PASSO = 1 / 240;

/** Duas bolinhas iguais se batem. Retorna a força da batida (px/s), ou 0. */
export function bater(a: Corpo, b: Corpo, quique: number) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.hypot(dx, dy) || 1e-6;
  const junto = a.r + b.r - d;
  if (junto <= 0) return 0;
  const nx = dx / d;
  const ny = dy / d;
  a.x -= (nx * junto) / 2;
  a.y -= (ny * junto) / 2;
  b.x += (nx * junto) / 2;
  b.y += (ny * junto) / 2;
  const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
  if (v >= 0) return 0;
  const j = (-(1 + quique) * v) / 2;
  a.vx -= j * nx;
  a.vy -= j * ny;
  b.vx += j * nx;
  b.vy += j * ny;
  return -v;
}

/** A bolinha bate num ponto parado de raio `raio`, que pode estar se movendo a (`mx`, `my`). Retorna a força da batida. */
export function contraPonto(a: Corpo, x: number, y: number, raio: number, quique: number, mx = 0, my = 0) {
  const dx = a.x - x;
  const dy = a.y - y;
  const d = Math.hypot(dx, dy) || 1e-6;
  const junto = a.r + raio - d;
  if (junto <= 0) return 0;
  const nx = dx / d;
  const ny = dy / d;
  a.x += nx * junto;
  a.y += ny * junto;
  const v = (a.vx - mx) * nx + (a.vy - my) * ny;
  if (v >= 0) return 0;
  a.vx -= (1 + quique) * v * nx;
  a.vy -= (1 + quique) * v * ny;
  return -v;
}

export type Barra = { x: number; y: number; meia: number; grossura: number; angulo: number; /** rad/s */ giro: number };

/** A bolinha bate numa barra, que pode estar girando em torno do meio. */
export function contraBarra(a: Corpo, b: Barra, angulo: number, quique: number) {
  const cos = Math.cos(angulo);
  const sen = Math.sin(angulo);
  const ao = limitar((a.x - b.x) * cos + (a.y - b.y) * sen, -b.meia, b.meia);
  return contraPonto(a, b.x + ao * cos, b.y + ao * sen, b.grossura / 2, quique, -b.giro * ao * sen, b.giro * ao * cos);
}
