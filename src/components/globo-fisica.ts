/*
 * Física do globo: uma gaiola esférica de arame (raio 1) que gira em torno do eixo X, o eixo da manivela.
 * Unidades: raio da gaiola = 1, segundos; y para cima, z na direção de quem assiste.
 *
 * As bolas caem por gravidade, batem umas nas outras e na gaiola. O atrito com os arames arrasta a pilha para cima
 * da parede de trás; quando a pilha passa do ângulo de repouso, as bolas de cima rolam para a frente (avalanche). O
 * atrito entre as bolas dá esse ângulo, e a trepidação nos arames mistura as bolas quando o giro é rápido.
 */
export type Bola3D = { n: number; x: number; y: number; z: number; vx: number; vy: number; vz: number };

export const GRAVIDADE = 22;
export const GIRO_PARADO = 0.45; // rad/s: o globo nunca para
export const GIRO_SORTEIO = 3.4; // abaixo de √GRAVIDADE ≈ 4,7, ponto em que as bolas colariam na parede
export const ACELERACAO = 2.2; // quão rápido a gaiola muda de velocidade, como um braço girando a manivela
export const SUBPASSOS = 6;
/** Raio interno da gaiola (o arame tem espessura). */
export const PAREDE = 0.975;

const VOLTA_PAREDE = 0.35; // coeficientes de restituição
const VOLTA_BOLAS = 0.55;
const ATRITO_PAREDE = 2; // alto: os arames são degraus que levantam a bola, não uma parede lisa
const ATRITO_BOLAS = 0.15; // atrito (Coulomb) entre bolas: dá o ângulo de repouso da pilha
const TREPIDACAO = 0.2; // pulinho ao passar raspando pelos arames
const ARRASTO_AR = 0.1;

/** As bolas ocupam ~11% do volume da gaiola: a pilha enche o terço de baixo, como num globo de verdade. */
export const raioDaBola = (total: number) => Math.cbrt(0.11 / Math.max(total, 1));

function embaralhar<T>(lista: T[]) {
  const l = [...lista];
  for (let i = l.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l;
}

/** Arruma as bolas em camadas no fundo da gaiola, já misturadas. Depois é só deixar assentar. */
export function empilhar(numeros: number[], r: number): Bola3D[] {
  const lim = PAREDE - r;
  const pos: { x: number; y: number; z: number }[] = [];
  for (let camada = 0; pos.length < numeros.length && camada < 60; camada++) {
    const y = -lim + camada * r * 1.65;
    if (y > lim) break;
    const desvio = camada % 2 ? r : 0;
    for (let x = -lim + desvio; x <= lim && pos.length < numeros.length; x += r * 2.05) {
      for (let z = -lim + desvio; z <= lim && pos.length < numeros.length; z += r * 2.05) {
        if (x * x + y * y + z * z <= lim * lim) pos.push({ x, y, z });
      }
    }
  }
  while (pos.length < numeros.length) pos.push({ x: (Math.random() - 0.5) * 0.4, y: 0.3, z: (Math.random() - 0.5) * 0.4 });
  return embaralhar(numeros).map((n, i) => ({ n, ...pos[i], vx: 0, vy: 0, vz: 0 }));
}

/** Um passo da física, com a gaiola girando a `w` rad/s em torno do eixo X. */
export function passo(bolas: Bola3D[], r: number, w: number, dt: number, sorte = Math.random) {
  const arrasto = 1 - ARRASTO_AR * dt;
  for (const b of bolas) {
    b.vy -= GRAVIDADE * dt;
    b.vx *= arrasto;
    b.vy *= arrasto;
    b.vz *= arrasto;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.z += b.vz * dt;
  }

  // Bola com bola: separa, troca impulso na direção do choque e aplica atrito na direção tangente.
  const d2min = 4 * r * r;
  for (let i = 0; i < bolas.length; i++) {
    const a = bolas[i];
    for (let j = i + 1; j < bolas.length; j++) {
      const b = bolas[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dz = b.z - a.z;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 >= d2min || d2 === 0) continue;
      const d = Math.sqrt(d2);
      const nx = dx / d;
      const ny = dy / d;
      const nz = dz / d;
      const sobra = (2 * r - d) / 2;
      a.x -= nx * sobra;
      a.y -= ny * sobra;
      a.z -= nz * sobra;
      b.x += nx * sobra;
      b.y += ny * sobra;
      b.z += nz * sobra;
      const rx = b.vx - a.vx;
      const ry = b.vy - a.vy;
      const rz = b.vz - a.vz;
      const vn = rx * nx + ry * ny + rz * nz;
      if (vn >= 0) continue;
      const jn = (-(1 + VOLTA_BOLAS) * vn) / 2;
      a.vx -= jn * nx;
      a.vy -= jn * ny;
      a.vz -= jn * nz;
      b.vx += jn * nx;
      b.vy += jn * ny;
      b.vz += jn * nz;
      const tx = rx - vn * nx;
      const ty = ry - vn * ny;
      const tz = rz - vn * nz;
      const vt = Math.sqrt(tx * tx + ty * ty + tz * tz);
      if (vt < 1e-9) continue;
      const jt = Math.min(vt / 2, ATRITO_BOLAS * jn) / vt;
      a.vx += jt * tx;
      a.vy += jt * ty;
      a.vz += jt * tz;
      b.vx -= jt * tx;
      b.vy -= jt * ty;
      b.vz -= jt * tz;
    }
  }

  // Gaiola: rebate a bola e, pelo atrito, os arames em movimento a arrastam no sentido do giro.
  const lim = PAREDE - r;
  for (const b of bolas) {
    const d2 = b.x * b.x + b.y * b.y + b.z * b.z;
    if (d2 <= lim * lim) continue;
    const d = Math.sqrt(d2);
    const nx = b.x / d;
    const ny = b.y / d;
    const nz = b.z / d;
    b.x = nx * lim;
    b.y = ny * lim;
    b.z = nz * lim;
    // Velocidade da parede neste ponto: ω × p, com ω = (w, 0, 0).
    const uy = -w * b.z;
    const uz = w * b.y;
    let rx = b.vx;
    let ry = b.vy - uy;
    let rz = b.vz - uz;
    const vn = rx * nx + ry * ny + rz * nz;
    if (vn > 0) {
      const jn = (1 + VOLTA_PAREDE) * vn;
      rx -= jn * nx;
      ry -= jn * ny;
      rz -= jn * nz;
      const vnDepois = rx * nx + ry * ny + rz * nz;
      const tx = rx - vnDepois * nx;
      const ty = ry - vnDepois * ny;
      const tz = rz - vnDepois * nz;
      const vt = Math.sqrt(tx * tx + ty * ty + tz * tz);
      if (vt > 1e-9) {
        const jt = Math.min(vt, ATRITO_PAREDE * jn) / vt;
        rx -= jt * tx;
        ry -= jt * ty;
        rz -= jt * tz;
        // Raspando nos arames a bola dá pulinhos para dentro, proporcionais à velocidade.
        const pulo = TREPIDACAO * vt * sorte();
        rx -= pulo * nx;
        ry -= pulo * ny;
        rz -= pulo * nz;
      }
    }
    b.vx = rx;
    b.vy = uy + ry;
    b.vz = uz + rz;
  }
}

/** Deixa a pilha assentar antes do primeiro quadro, para as bolas não começarem flutuando. */
export function assentar(bolas: Bola3D[], r: number, segundos: number, w = GIRO_PARADO) {
  const h = 1 / 60 / SUBPASSOS;
  for (let t = 0; t < segundos; t += h) passo(bolas, r, w, h);
}
