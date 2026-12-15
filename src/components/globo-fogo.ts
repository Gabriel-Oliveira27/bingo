/*
 * O globo no embalo máximo: primeiro sai uma fumacinha dos mancais, depois ele pega fogo. São partículas no plano da
 * tela, em raios da gaiola (centro em 0, y para cima), desenhadas em duas camadas: atrás do globo e na frente dele.
 */

/** Segundos no embalo máximo até sair fumaça, até pegar fogo e até o fogo chegar ao auge. */
export const FUMACA_APOS = 1.5;
export const FOGO_APOS = 3.5;
export const AUGE_APOS = 5;
/** Quão rápido esfria depois de soltar, em segundos de calor por segundo. */
const ESFRIA = 4;

type Tipo = 'fumaca' | 'fogo' | 'fagulha';
type Particula = { tipo: Tipo; frente: boolean; x: number; y: number; vx: number; vy: number; idade: number; vida: number; tam: number };
export type Fogo = { calor: number; particulas: Particula[] };
export const semFogo = (): Fogo => ({ calor: 0, particulas: [] });

const de0a1 = (v: number) => Math.max(0, Math.min(1, v));
const entre = (a: number, b: number) => a + Math.random() * (b - a);
/** Quantas nascem neste quadro, para dar `porSegundo` em média. */
const quantas = (porSegundo: number, dt: number) => Math.floor(porSegundo * dt + Math.random());

/** De 0 a 1: quanto de fogo há agora. */
export const forcaDoFogo = (f: Fogo) => de0a1((f.calor - FOGO_APOS) / (AUGE_APOS - FOGO_APOS));
const forcaDaFumaca = (f: Fogo) => de0a1((f.calor - FUMACA_APOS) / 0.6);

/** Anda `dt` segundos. `noMaximo`: o globo está no embalo máximo agora. */
export function avancarFogo(f: Fogo, noMaximo: boolean, dt: number) {
  f.calor = noMaximo ? Math.min(AUGE_APOS, f.calor + dt) : Math.max(0, f.calor - ESFRIA * dt);
  const fogo = forcaDoFogo(f);
  const fumaca = forcaDaFumaca(f);

  for (let i = quantas(34 * fumaca, dt); i > 0; i--) {
    // Dos dois mancais, onde o eixo raspa; com fogo, também de cima da gaiola.
    const doAlto = Math.random() < fogo * 0.6;
    const lado = Math.random() < 0.5 ? -1 : 1;
    f.particulas.push({
      tipo: 'fumaca',
      frente: !doAlto && Math.random() < 0.5,
      x: doAlto ? entre(-0.6, 0.6) : lado * entre(1.05, 1.2),
      y: doAlto ? entre(0.8, 1) : entre(-0.04, 0.1),
      vx: entre(-0.12, 0.12),
      vy: entre(0.45, 0.85),
      idade: 0,
      vida: entre(1.2, 2),
      tam: entre(0.11, 0.2),
    });
  }
  for (let i = quantas(360 * fogo, dt); i > 0; i--) {
    // Em volta da gaiola inteira. Na frente, só perto da borda, para os números continuarem à vista.
    const frente = Math.random() < 0.3;
    const a = entre(0, 2 * Math.PI);
    const raio = frente ? entre(0.92, 1.04) : entre(0.8, 1.06);
    const x = Math.cos(a) * raio;
    f.particulas.push({
      tipo: 'fogo',
      frente,
      x,
      y: Math.sin(a) * raio,
      vx: x * -0.25 + entre(-0.2, 0.2),
      vy: entre(0.9, 1.9),
      idade: 0,
      vida: entre(0.35, 0.8),
      tam: (frente ? 0.75 : 1) * entre(0.2, 0.36) * (0.5 + 0.5 * fogo),
    });
  }
  for (let i = quantas(45 * fogo, dt); i > 0; i--) {
    const a = entre(0, 2 * Math.PI);
    f.particulas.push({
      tipo: 'fagulha',
      frente: true,
      x: Math.cos(a),
      y: Math.sin(a),
      vx: Math.cos(a) * entre(0.2, 1.1),
      vy: entre(0.8, 2.6),
      idade: 0,
      vida: entre(0.4, 0.9),
      tam: entre(0.008, 0.018),
    });
  }

  for (const p of f.particulas) {
    p.idade += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    // O fogo se afina para cima; a fumaça se espalha e perde força.
    if (p.tipo === 'fogo') p.vx += (Math.random() - 0.5) * 6 * dt;
    else if (p.tipo === 'fumaca') p.vy *= 1 - 0.4 * dt;
    else p.vy -= 1.6 * dt;
  }
  f.particulas = f.particulas.filter((p) => p.idade < p.vida);
}

/** Mancha redonda e macia, desenhada uma vez por cor. */
const manchas = new Map<string, HTMLCanvasElement>();
function mancha(cor: string) {
  let tela = manchas.get(cor);
  if (tela) return tela;
  tela = document.createElement('canvas');
  tela.width = tela.height = 64;
  const c = tela.getContext('2d')!;
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, `rgba(${cor}, 1)`);
  g.addColorStop(0.35, `rgba(${cor}, 0.6)`);
  g.addColorStop(1, `rgba(${cor}, 0)`);
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
  manchas.set(cor, tela);
  return tela;
}

/** A chama esfria enquanto sobe: do amarelo ao vermelho. */
const CHAMA = ['255, 196, 70', '255, 140, 24', '246, 82, 8', '196, 24, 6'];
const FUMACA = '226, 226, 240';

/** Desenha uma das camadas. `cx` e `cy` são o centro da gaiola no canvas, e `escala` é o raio dela, em pixels. */
export function desenharFogo(c: CanvasRenderingContext2D, f: Fogo, frente: boolean, cx: number, cy: number, escala: number) {
  const ponto = (x: number, y: number) => [cx + x * escala, cy - y * escala] as const;
  const fogo = forcaDoFogo(f);
  if (!frente && fogo > 0) {
    // O clarão atrás da gaiola, que treme junto com as chamas.
    const [x, y] = ponto(0, 0.1);
    const raio = escala * (1.5 + 0.06 * Math.random());
    c.globalAlpha = 0.6 * fogo;
    c.drawImage(mancha(CHAMA[2]), x - raio, y - raio, raio * 2, raio * 2);
  }
  for (const tipo of ['fumaca', 'fogo', 'fagulha'] as const) {
    c.globalCompositeOperation = tipo === 'fumaca' ? 'source-over' : 'lighter';
    for (const p of f.particulas) {
      if (p.tipo !== tipo || p.frente !== frente) continue;
      const u = p.idade / p.vida;
      const [x, y] = ponto(p.x, p.y);
      if (tipo === 'fagulha') {
        c.globalAlpha = 1 - u;
        c.strokeStyle = `rgb(${CHAMA[u < 0.5 ? 0 : 1]})`;
        c.lineWidth = p.tam * escala;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(...ponto(p.x - p.vx * 0.035, p.y - p.vy * 0.035));
        c.stroke();
        continue;
      }
      const raio = escala * p.tam * (tipo === 'fumaca' ? 1 + 1.9 * u : 1 - 0.65 * u);
      // Aparece num instante e some aos poucos.
      c.globalAlpha = Math.min(1, u * 8) * (1 - u) * (tipo === 'fumaca' ? 0.3 : frente ? 0.45 : 0.6);
      const cor = tipo === 'fumaca' ? FUMACA : CHAMA[Math.min(CHAMA.length - 1, Math.floor(u * CHAMA.length))];
      // A chama é comprida: vira uma língua de fogo.
      const [largo, alto] = tipo === 'fogo' ? [raio * 0.8, raio * 1.7] : [raio, raio];
      c.drawImage(mancha(cor), x - largo, y - alto, largo * 2, alto * 2);
    }
  }
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'source-over';
}
