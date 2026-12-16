/**
 * O pote: cada nome é escrito numa bolinha de uma cor, uma por uma, e ela cai no pote. Tampa, chacoalha, destampa, e uma
 * bolinha sobe girando até mostrar o nome.
 */
import { aleatorioCom, DURACAO_MS } from '@/domain/desempate';
import { bater, type Barulho, bolinha, type Cena, corDe, type Corpo, desacelerar, type Elenco, escrever, fita, LARGURA, limitar, parte, PASSO, type Pincel, suave, textoSobre } from './cena';

/** O lado de dentro do pote. O zero é o meio da boca. */
export const POTE = { meia: 250, fundo: 468, canto: 110 };
const BOCA = { x: LARGURA / 2, y: 356 };
const GRAVIDADE = 2400;

/* Os tempos da cena, em ms. */
const ESCREVE_MS = 800;
const ULTIMA_ENTRA = 2300;
const TAMPA = 3650;
const CHACOALHA = 3900;
const PARA = 5250;
const DESTAMPA = 5450;
const SOBE = 5600;
const FIM = DURACAO_MS.pote - 100;

/** Para onde o pote vai e quanto inclina enquanto chacoalham. */
function balanco(t: number) {
  const forca = suave(parte(t, CHACOALHA, CHACOALHA + 200)) * (1 - suave(parte(t, PARA - 250, PARA)));
  const s = (t - CHACOALHA) / 1000;
  return { x: Math.sin(s * 23) * 46 * forca, y: -Math.abs(Math.sin(s * 11.5)) * 34 * forca, inclina: Math.sin(s * 23 + 0.6) * 0.09 * forca, forca };
}

const QUADRO_S = 1 / 60;

/** Segura a bolinha dentro do pote, que tem os cantos de baixo redondos. Retorna a força da batida. */
function conter(a: Corpo, tampado: boolean, quique: number) {
  let forca = 0;
  const bate = (nx: number, ny: number, junto: number) => {
    if (junto <= 0) return;
    a.x += nx * junto;
    a.y += ny * junto;
    const v = a.vx * nx + a.vy * ny;
    if (v >= 0) return;
    a.vx -= (1 + quique) * v * nx;
    a.vy -= (1 + quique) * v * ny;
    forca = Math.max(forca, -v);
  };
  const { meia, fundo, canto } = POTE;
  const lado = Math.sign(a.x) || 1;
  const cx = lado * (meia - canto);
  const cy = fundo - canto;
  if (a.y > cy && Math.abs(a.x) > meia - canto) {
    const dx = a.x - cx;
    const dy = a.y - cy;
    const d = Math.hypot(dx, dy) || 1e-6;
    bate(-dx / d, -dy / d, d + a.r - canto);
  } else {
    if (a.y > 0) bate(-lado, 0, Math.abs(a.x) + a.r - meia);
    bate(0, -1, a.y + a.r - fundo);
  }
  if (tampado) bate(0, 1, a.r - a.y);
  return forca;
}

/** As bolinhas dentro do pote, quadro a quadro, desde que a primeira cai até o pote parar. */
export function simularPote(quantas: number, semente: number) {
  const aleatorio = aleatorioCom(semente);
  const r = Math.min(66, Math.sqrt((2 * POTE.meia * POTE.fundo * 0.36) / (quantas * Math.PI)));
  const intervalo = quantas > 1 ? Math.min(1050, ULTIMA_ENTRA / (quantas - 1)) : 0;
  /** Quando a bolinha i aparece na esteira e quando cai. */
  const entra = (i: number) => i * intervalo;
  const cai = (i: number) => entra(i) + ESCREVE_MS;
  const corpos: Corpo[] = Array.from({ length: quantas }, () => ({ x: (aleatorio() - 0.5) * 50, y: -206, vx: 140 + aleatorio() * 120, vy: 0, r }));
  const quadros: { x: number; y: number }[][] = [];
  const batidas: { t: number; forca: number }[] = [];
  const passos = Math.round(QUADRO_S / PASSO);
  for (let n = 0; n * PASSO * 1000 <= SOBE + 100; n++) {
    const t = n * PASSO * 1000;
    if (n % passos === 0) quadros.push(corpos.map(({ x, y }) => ({ x, y })));
    const { forca } = balanco(t);
    const s = (t - CHACOALHA) / 1000;
    const dentro = corpos.filter((_, i) => t >= cai(i));
    for (const a of dentro) {
      // Vistas de dentro do pote, as bolinhas são jogadas para o lado contrário ao que ele vai.
      a.vx += forca * 13000 * Math.sin(s * 23) * PASSO;
      a.vy += (GRAVIDADE - forca * (5200 + 9000 * Math.sin(s * 31))) * PASSO;
      a.vx *= 1 - 0.9 * PASSO;
      const v = Math.hypot(a.vx, a.vy);
      if (v > 1900) {
        a.vx *= 1900 / v;
        a.vy *= 1900 / v;
      }
      a.x += a.vx * PASSO;
      a.y += a.vy * PASSO;
    }
    for (let k = 0; k < 4; k++) {
      for (let i = 0; i < dentro.length; i++)
        for (let j = i + 1; j < dentro.length; j++) {
          const f = bater(dentro[i], dentro[j], 0.35);
          if (f > 220) batidas.push({ t, forca: limitar(f / 1500) });
        }
      for (const a of dentro) {
        const f = conter(a, t >= TAMPA && t < DESTAMPA, 0.4);
        if (f > 220) batidas.push({ t, forca: limitar(f / 1500) });
      }
    }
  }
  return { r, entra, cai, quadros, batidas };
}

/** A bolinha girando em torno de si: o nome passa pela frente e some atrás. */
function bolinhaGirando(p: Pincel, nome: string, cor: string, x: number, y: number, r: number, angulo: number) {
  bolinha(p, nome, cor, x, y, r, 0);
  const frente = Math.cos(angulo);
  if (frente <= 0.05) return;
  const { c } = p;
  c.save();
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.clip();
  c.translate(x + r * 0.9 * Math.sin(angulo), y);
  c.scale(frente, 1);
  escrever(p, nome, 0, 0, r * 1.72, r * 0.62, textoSobre(cor));
  c.restore();
}

export function pote({ nomes, ganhador, semente }: Elenco): Cena {
  const { r, entra, cai, quadros, batidas } = simularPote(nomes.length, semente);
  const barulhos: Barulho[] = [
    ...nomes.map((_, i): Barulho => ({ t: entra(i), som: 'sopro', forca: 0.25 })),
    ...batidas.map((b): Barulho => ({ ...b, som: 'toque' })),
    { t: TAMPA, som: 'tique', forca: 1 },
    { t: DESTAMPA, som: 'tique', forca: 0.8 },
    { t: SOBE, som: 'sopro', forca: 1 },
  ];

  return {
    duracaoMs: FIM,
    barulhos: barulhos.sort((a, b) => a.t - b.t),
    desenhar(p, t) {
      const { c } = p;
      const q = limitar(t / 1000 / QUADRO_S, 0, quadros.length - 1);
      const [a, b] = [quadros[Math.floor(q)], quadros[Math.min(quadros.length - 1, Math.floor(q) + 1)]];
      const lugar = (i: number) => ({ x: a[i].x + (b[i].x - a[i].x) * (q % 1), y: a[i].y + (b[i].y - a[i].y) * (q % 1) });
      const { x: dx, y: dy, inclina } = balanco(t);
      const { meia, fundo, canto } = POTE;
      const sobe = parte(t, SOBE, FIM);
      const vidro = () => {
        c.beginPath();
        c.roundRect(-meia - 12, -20, 2 * meia + 24, fundo + 32, [26, 26, canto + 12, canto + 12]);
      };

      // As bolinhas ainda na esteira, com o nome sendo escrito.
      nomes.forEach((nome, i) => {
        if (t < entra(i) || t >= cai(i)) return;
        const u = parte(t, entra(i), cai(i));
        const y = BOCA.y - 206;
        const x = BOCA.x + a[i].x - 640 * (1 - u) ** 1.2;
        c.globalAlpha = limitar(u * 6);
        bolinha(p, nome, corDe(i), x, y, r, parte(u, 0.15, 0.8));
        c.globalAlpha = 1;
      });

      c.save();
      // Gira em torno do fundo, como na mão de quem chacoalha.
      c.translate(BOCA.x + dx, BOCA.y + dy + fundo);
      c.rotate(inclina);
      c.translate(0, -fundo);
      vidro();
      c.fillStyle = 'rgb(255 255 255 / 0.12)';
      c.fill();
      nomes.forEach((nome, i) => {
        if (t < cai(i) || (i === ganhador && sobe > 0)) return;
        const { x, y } = lugar(i);
        c.globalAlpha = 1 - 0.45 * sobe;
        bolinha(p, nome, corDe(i), x, y, r);
        c.globalAlpha = 1;
      });
      vidro();
      c.lineWidth = 9;
      c.strokeStyle = 'rgb(255 255 255 / 0.75)';
      c.stroke();
      // O brilho do vidro e a fita na boca.
      c.beginPath();
      c.roundRect(-meia + 18, 60, 20, fundo - 210, 10);
      c.fillStyle = 'rgb(255 255 255 / 0.35)';
      c.fill();
      fita(c, -meia - 26, -34, 2 * meia + 52, 34);
      const tampada = suave(parte(t, TAMPA - 250, TAMPA)) * (1 - suave(parte(t, DESTAMPA, DESTAMPA + 250)));
      if (tampada > 0) {
        c.save();
        c.globalAlpha = tampada;
        c.translate(0, -34 - 150 * (1 - tampada));
        c.beginPath();
        c.roundRect(-meia - 14, -44, 2 * meia + 28, 46, [22, 22, 4, 4]);
        c.fillStyle = '#e30613';
        c.fill();
        c.beginPath();
        c.arc(0, -56, 24, 0, Math.PI * 2);
        c.fillStyle = '#f2b705';
        c.fill();
        c.restore();
      }
      c.restore();

      // A sorteada sobe, cresce e vai parando de girar com o nome de frente.
      if (sobe > 0) {
        const de = lugar(ganhador);
        const u = desacelerar(sobe, 2.4);
        const cresce = 1 + ((190 - r) / r) * suave(parte(sobe, 0.25, 1));
        const x = BOCA.x + de.x * (1 - u);
        const y = BOCA.y + de.y + (330 - BOCA.y - de.y) * u;
        bolinhaGirando(p, nomes[ganhador], corDe(ganhador), x, y, r * cresce, -Math.PI * 5 * (1 - desacelerar(sobe, 2)));
      }
    },
  };
}
