/*
 * Física do globo: uma gaiola esférica de arame (raio 1) que gira em torno do eixo X, o eixo da manivela.
 * Unidades: raio da gaiola = 1, segundos; y para cima, z na direção de quem assiste.
 *
 * As bolas caem por gravidade, batem umas nas outras e na gaiola, e rolam: cada uma tem a própria orientação, então o
 * número some e reaparece conforme ela gira. Os arames em movimento arrastam a pilha para cima da parede, as de cima
 * despencam para a frente e cada arame dá um tranco numa direção diferente, o que mistura as bolas.
 */
export type Bola3D = {
  n: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  /** Rotação própria (rad/s) e orientação (quatérnio). */
  wx: number;
  wy: number;
  wz: number;
  qx: number;
  qy: number;
  qz: number;
  qw: number;
};

/** Uma batida que dá para ouvir: força (velocidade do choque), onde foi (x) e se foi no arame ou em outra bola. */
export type Choque = { v: number; x: number; arame: boolean };
/** Abaixo disto a batida não se ouve (bolas só encostadas umas nas outras). */
export const CHOQUE_MINIMO = 0.9;

export const GRAVIDADE = 22;
export const GIRO_PARADO = 0.45; // rad/s: entre os sorteios o globo continua girando devagar
/** Giro do sorteio (rad/s). Acima de √GRAVIDADE ≈ 4,7 as bolas colariam na parede. */
export const GIRO = { calma: 2.7, normal: 3.4, rapida: 4.1 } as const;
const GIRO_MAX = 4.2; // a mão irregular ainda passa um pouco disso por instantes
/** Teto do embalo, com a tecla de sortear segurada: mais de uma volta e meia por segundo. */
export const GIRO_EMBALO = 10;
/** rad/s²: chega ao teto em uns 3 s, sempre ganhando velocidade. */
export const ACELERACAO_EMBALO = 3.2;
/**
 * Daqui para cima os arames passam raspando e já não levam as bolas mais depressa: elas voam pela gaiola inteira. Se
 * acompanhassem, grudariam de vez na parede e o globo pareceria parado por dentro.
 */
export const ARRASTE_MAX = 5.6;
export const ACELERACAO = 2.2; // quão rápido a gaiola retoma o giro lento
/** Passo fixo da física: com a mesma semente, o mesmo giro dá sempre o mesmo resultado em qualquer computador. */
export const PASSO = 1 / 360;
/** Raio interno da gaiola (o arame tem espessura). */
export const PAREDE = 0.975;

const VOLTA_PAREDE = 0.35; // coeficientes de restituição
const VOLTA_BOLAS = 0.55;
const ATRITO_PAREDE = 2; // alto: os arames são degraus que levantam a bola, não uma parede lisa
const ATRITO_BOLAS = 0.12; // atrito (Coulomb) entre bolas: dá o ângulo de repouso da pilha
const TRANCO = 0.2; // pulinho para dentro ao passar raspando pelos arames
const ARREMESSO = 1.1; // de vez em quando um arame pega a bola em cheio e joga longe
const TRANCO_LADO = 0.8; // desvio para os lados, em direção sorteada
const ARRASTO_AR = 0.1;
const FREIO_PARADA = 5; // 1/s: com a gaiola parada, as bolas perdem embalo nos vãos entre os arames
const ROLAR = 0.5; // quanto do deslizamento vira rotação a cada contato
const ROTACAO_MAX = 22;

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

/** Uma bola parada numa posição, virada para um lado qualquer. */
export function novaBola(n: number, x: number, y: number, z: number): Bola3D {
  // Orientação uniforme: quatro normais, normalizadas.
  const g = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
  const [qx, qy, qz, qw] = [g(), g(), g(), g()];
  const m = Math.hypot(qx, qy, qz, qw) || 1;
  return { n, x, y, z, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, qx: qx / m, qy: qy / m, qz: qz / m, qw: qw / m };
}

/** Arruma as bolas em camadas no fundo da gaiola, já misturadas. Depois é só deixar assentar. */
export function empilhar(numeros: number[], r: number): Bola3D[] {
  const lim = PAREDE - r;
  const pos: [number, number, number][] = [];
  for (let camada = 0; pos.length < numeros.length && camada < 60; camada++) {
    const y = -lim + camada * r * 1.65;
    if (y > lim) break;
    const desvio = camada % 2 ? r : 0;
    for (let x = -lim + desvio; x <= lim && pos.length < numeros.length; x += r * 2.05) {
      for (let z = -lim + desvio; z <= lim && pos.length < numeros.length; z += r * 2.05) {
        if (x * x + y * y + z * z <= lim * lim) pos.push([x, y, z]);
      }
    }
  }
  while (pos.length < numeros.length) pos.push([(Math.random() - 0.5) * 0.4, 0.3, (Math.random() - 0.5) * 0.4]);
  return embaralhar(numeros).map((n, i) => novaBola(n, ...pos[i]));
}

/**
 * Um passo da física, com a gaiola girando a `giro` rad/s em torno do eixo X. As batidas que dariam para ouvir entram em
 * `choques`, se a lista for passada.
 */
export function passo(bolas: Bola3D[], r: number, giro: number, dt: number, sorte: () => number = Math.random, choques?: Choque[]) {
  const w = Math.min(giro, ARRASTE_MAX);
  const arrasto = 1 - ARRASTO_AR * dt;
  const lim = PAREDE - r;
  for (const b of bolas) {
    b.vy -= GRAVIDADE * dt;
    b.vx *= arrasto;
    b.vy *= arrasto;
    b.vz *= arrasto;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.z += b.vz * dt;
    // Orientação: dq/dt = ½ ω q.
    const m = dt / 2;
    const { wx, wy, wz, qx, qy, qz, qw } = b;
    b.qx = qx + m * (wx * qw + wy * qz - wz * qy);
    b.qy = qy + m * (wy * qw + wz * qx - wx * qz);
    b.qz = qz + m * (wz * qw + wx * qy - wy * qx);
    b.qw = qw - m * (wx * qx + wy * qy + wz * qz);
  }

  // Bola com bola: separa, troca impulso na direção do choque, aplica atrito na tangente e põe as duas para rolar.
  const d2min = 4 * r * r;
  for (let i = 0; i < bolas.length; i++) {
    const a = bolas[i];
    for (let j = i + 1; j < bolas.length; j++) {
      const b = bolas[j];
      const dx = b.x - a.x;
      if (dx > 2 * r || dx < -2 * r) continue;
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
      const tx = rx - vn * nx;
      const ty = ry - vn * ny;
      const tz = rz - vn * nz;

      // Rolar: o ponto de contato desliza a (tangente − r·(ωa+ωb)×n); parte disso vira rotação nas duas.
      const sx = a.wx + b.wx;
      const sy = a.wy + b.wy;
      const sz = a.wz + b.wz;
      const ex = tx - r * (sy * nz - sz * ny);
      const ey = ty - r * (sz * nx - sx * nz);
      const ez = tz - r * (sx * ny - sy * nx);
      const g = ROLAR / (2 * r);
      const gx = g * (ny * ez - nz * ey);
      const gy = g * (nz * ex - nx * ez);
      const gz = g * (nx * ey - ny * ex);
      a.wx += gx;
      a.wy += gy;
      a.wz += gz;
      b.wx += gx;
      b.wy += gy;
      b.wz += gz;

      if (vn >= 0) continue;
      if (choques && vn < -CHOQUE_MINIMO) choques.push({ v: -vn, x: a.x, arame: false });
      const jn = (-(1 + VOLTA_BOLAS) * vn) / 2;
      a.vx -= jn * nx;
      a.vy -= jn * ny;
      a.vz -= jn * nz;
      b.vx += jn * nx;
      b.vy += jn * ny;
      b.vz += jn * nz;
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
  for (const b of bolas) {
    const d2 = b.x * b.x + b.y * b.y + b.z * b.z;
    if (d2 > lim * lim) {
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
      const tx = rx - vn * nx;
      const ty = ry - vn * ny;
      const tz = rz - vn * nz;

      // Rolar na parede: o ponto de contato desliza a (tangente + ω×r·n).
      const ex = tx + r * (b.wy * nz - b.wz * ny);
      const ey = ty + r * (b.wz * nx - b.wx * nz);
      const ez = tz + r * (b.wx * ny - b.wy * nx);
      const g = -ROLAR / r;
      b.wx += g * (ny * ez - nz * ey);
      b.wy += g * (nz * ex - nx * ez);
      b.wz += g * (nx * ey - ny * ex);

      if (vn > 0) {
        if (choques && vn > CHOQUE_MINIMO) choques.push({ v: vn, x: b.x, arame: true });
        const jn = (1 + VOLTA_PAREDE) * vn;
        rx -= jn * nx;
        ry -= jn * ny;
        rz -= jn * nz;
        const vt = Math.sqrt(tx * tx + ty * ty + tz * tz);
        if (vt > 1e-9) {
          const jt = Math.min(vt, ATRITO_PAREDE * jn) / vt;
          rx -= jt * tx;
          ry -= jt * ty;
          rz -= jt * tz;
          // Raspando nos arames a bola pula para dentro e para um lado qualquer, conforme o arame que pegou nela.
          const u = sorte();
          const pulo = (TRANCO * u + ARREMESSO * u ** 8) * vt;
          const lado = TRANCO_LADO * vt * (sorte() - 0.5);
          // Tangente perpendicular ao deslizamento: n × t.
          rx += -pulo * nx + (lado * (ny * tz - nz * ty)) / vt;
          ry += -pulo * ny + (lado * (nz * tx - nx * tz)) / vt;
          rz += -pulo * nz + (lado * (nx * ty - ny * tx)) / vt;
        }
      }
      const freio = w > 0.3 ? 1 : 1 - FREIO_PARADA * (1 - w / 0.3) * dt;
      b.vx = rx * freio;
      b.vy = uy + ry * freio;
      b.vz = uz + rz * freio;
    }

    const rotacao = Math.hypot(b.wx, b.wy, b.wz);
    const limite = rotacao > ROTACAO_MAX ? ROTACAO_MAX / rotacao : 1;
    b.wx *= limite;
    b.wy *= limite;
    b.wz *= limite;
    const m = 1 / Math.hypot(b.qx, b.qy, b.qz, b.qw);
    b.qx *= m;
    b.qy *= m;
    b.qz *= m;
    b.qw *= m;
  }
}

/** Deixa a pilha assentar antes do primeiro quadro, para as bolas não começarem flutuando. */
export function assentar(bolas: Bola3D[], r: number, segundos: number, w = GIRO_PARADO) {
  for (let t = 0; t < segundos; t += PASSO) passo(bolas, r, w, PASSO);
}

/* ─────────────── O giro do sorteio ─────────────── */

const suave = (u: number) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
const PASSO_PLANO = 1 / 240;

export type PlanoDeGiro = { duracao: number; em: (t: number) => { ang: number; w: number } };

/** Sorte com semente (mulberry32): a mesma semente repete a mesma sequência. */
export function sorteCom(semente: number) {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A bola mais perto da boca, no fundo da gaiola. */
export function naBoca(bolas: Bola3D[], r: number) {
  const y = -(PAREDE - r);
  let melhor: Bola3D | null = null;
  let menor = Infinity;
  for (const b of bolas) {
    const d = b.x * b.x + (b.y - y) ** 2 + b.z * b.z;
    if (d < menor) {
      menor = d;
      melhor = b;
    }
  }
  return melhor;
}

/**
 * Ensaia o giro inteiro numa cópia das bolas e devolve o índice da que termina na boca. Como o passo é fixo e a sorte
 * tem semente, o giro de verdade termina igual ao ensaio.
 */
export function ensaiarGiro(bolas: Bola3D[], r: number, plano: PlanoDeGiro, semente: number) {
  const copia = bolas.map((b) => ({ ...b }));
  const sorte = sorteCom(semente);
  const n = passosDoGiro(plano);
  for (let i = 0; i < n; i++) passo(copia, r, plano.em(i * PASSO).w, PASSO, sorte);
  const b = naBoca(copia, r);
  return b ? copia.indexOf(b) : -1;
}

export const passosDoGiro = (plano: PlanoDeGiro) => Math.round(plano.duracao / PASSO);

/**
 * Planeja o giro de um sorteio: parte do giro atual (devagar, ou lançado por quem segurou a tecla), gira com a mão um
 * pouco irregular e para com uma das bocas virada para baixo, um instante antes do fim, para as bolas assentarem com a
 * gaiola parada. A gaiola tem uma boca em cada polo, então ela para em qualquer múltiplo de meia volta; a velocidade
 * pedida é ajustada o mínimo para o ângulo fechar.
 */
export function planejarGiro(total: number, ang0: number, w0: number, velocidade: number, sorte = Math.random): PlanoDeGiro {
  const duracao = total - Math.min(0.5, total * 0.16);
  // Já vinha mais rápido que o giro do sorteio: perde o embalo aos poucos, em vez de frear de repente.
  const embalo = w0 > velocidade ? Math.min(2, duracao * 0.45) : Math.min(0.5, duracao * 0.2);
  const freada = Math.min(1.1, duracao * 0.38);
  const f1 = sorte() * 6.28;
  const f2 = sorte() * 6.28;
  const n = Math.ceil(duracao / PASSO_PLANO);
  const forma = (t: number) =>
    suave(t / embalo) * suave((duracao - t) / freada) * (1 + 0.11 * Math.sin(5.1 * t + f1) + 0.07 * Math.sin(11.3 * t + f2));
  const resto = (t: number) => w0 * (1 - suave(t / embalo));

  // Área de cada parte (regra do ponto médio), para achar a velocidade que fecha em meia volta exata.
  let areaForma = 0;
  let areaResto = 0;
  const h = duracao / n;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) * h;
    areaForma += forma(t) * h;
    areaResto += resto(t) * h;
  }
  const livre = ang0 + areaResto + velocidade * areaForma;
  let alvo = Math.round(livre / Math.PI) * Math.PI;
  const vel = () => (alvo - ang0 - areaResto) / areaForma;
  while (vel() > GIRO_MAX) alvo -= Math.PI;
  while (vel() < 1.2) alvo += Math.PI;
  const v = vel();

  const angulos = new Float64Array(n + 1);
  angulos[0] = ang0;
  for (let i = 0; i < n; i++) angulos[i + 1] = angulos[i] + (resto((i + 0.5) * h) + v * forma((i + 0.5) * h)) * h;

  return {
    duracao: total,
    em(t) {
      if (t >= duracao) return { ang: alvo, w: 0 };
      const u = Math.max(0, t) / h;
      const i = Math.min(n - 1, Math.floor(u));
      return { ang: angulos[i] + (angulos[i + 1] - angulos[i]) * (u - i), w: resto(t) + v * forma(t) };
    },
  };
}
