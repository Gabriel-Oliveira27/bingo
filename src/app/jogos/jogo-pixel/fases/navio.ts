import { clarao, Fumaca, naTela, pintar } from './pincel';
import { creme, CREME, type Fase, type Kit, type Mapa, VERMELHO } from './tipos';

/* O último navio: um transatlântico afunda de proa, com os tornados em volta. */

/** O meio do navio no mapa. Dentro dele, u vai da popa (-310) à proa (310). */
const MEIO = 780;
const METADE = 310;
const CHAMINES = [-90, -10, 70];
/** Em quanto tempo ele termina de afundar. */
const AFUNDA_EM = 165;

/** A altura do navio em u, ainda reto e na linha d'água. */
function perfil(u: number) {
  if (Math.abs(u) > METADE) return -Infinity;
  if (CHAMINES.some((c) => Math.abs(u - c) <= 11)) return 112;
  if (u >= -172 && u <= 152) return 76;
  return 44 + (u / METADE) ** 2 * 8;
}

const LADO = 12;
const ALTO = 138;
function desenharNavio(k: Kit, luz: boolean) {
  const w = METADE * 2 + LADO * 2;
  const { c, g } = pintar(k, w, ALTO + 74, (px, y) => {
    const u = px - LADO - METADE;
    const a = ALTO - y;
    const conves = Math.round(44 + (u / METADE) ** 2 * 8);
    if (a <= conves) {
      // Casco: a popa arredonda e a proa corta para a frente.
      const popa = -METADE + Math.max(0, (20 - a) * 0.45);
      const proa = METADE - Math.max(0, (conves - a) * 0.42);
      if (u < popa || u > proa) return null;
      if (a === conves) return 7;
      if (a > conves - 3) return 5.2;
      if (u < popa + 1 || u > proa - 1.4) return 4;
      if (a === 12 || a === 13) return 4.6;
      return a < 12 ? 0.5 + (k.hash(px * 1.9 + y * 4.7) < 0.08 ? 0.8 : 0) : 0.95 + (k.hash(px * 1.3 + y * 7.1) < 0.06 ? 0.9 : 0) - (conves - a) * 0.006;
    }
    if (a <= 76 && u >= -172 && u <= 152) {
      if (a === 76) return 7;
      if (u === -172 || u === 152) return 5;
      if (a === 61 || a === 62 || a === 75) return 5.4;
      return 3.5 - (76 - a) * 0.012 + (u < -60 ? 0.4 : 0);
    }
    const chamine = CHAMINES.find((x) => Math.abs(u - x) <= 11);
    if (chamine !== undefined && a <= 112) {
      const d = (u - chamine + 11) / 22;
      if (a === 112) return 7;
      return a > 100 ? 0.6 : 4.8 - d * 3;
    }
    return null;
  });
  const X = (u: number) => u + METADE + LADO;
  const R = (u: number, a: number, w2: number, h: number, cor: string) => {
    g.fillStyle = cor;
    g.fillRect(Math.round(X(u)), ALTO - a, w2, h);
  };
  for (const c2 of CHAMINES) R(c2 - 11, 98, 23, 8, VERMELHO);
  // Janelas dos dois andares e vigias do casco.
  for (const [a, h] of [[72, 6], [57, 7]]) for (let u = -165; u < 146; u += 9) R(u, a, 5, h, luz && k.hash(u * 1.7 + a) < 0.82 ? CREME : '#0a0a09');
  for (const a of [36, 24]) for (let u = -282; u < 268; u += 12) if (a < 30 || u < 176 || u > 256) R(u, a, 3, 3, luz && k.hash(u * 2.3 + a) < 0.7 ? creme(0.9) : '#050505');
  // Guarda-corpo, mastros e botes vazios pendurados.
  g.fillStyle = creme(0.4);
  for (let u = -300; u < 300; u += 8) {
    if (u > -176 && u < 154) continue;
    const a = Math.round(44 + (u / METADE) ** 2 * 8);
    g.fillRect(X(u), ALTO - a - 5, 1, 5);
    g.fillRect(X(u), ALTO - a - 5, 8, 1);
  }
  for (const u of [-252, 236]) {
    R(u, 124, 2, 76, creme(0.65));
    R(u - 7, 108, 16, 1, creme(0.5));
  }
  g.fillStyle = creme(0.28);
  k.ln(g, X(-251), ALTO - 122, X(-100), ALTO - 112);
  k.ln(g, X(81), ALTO - 112, X(237), ALTO - 122);
  g.drawImage(k.letras('ESPERANÇA', CREME), X(190), ALTO - 41);
  return c;
}

let arte: { aceso: HTMLCanvasElement; apagado: HTMLCanvasElement; brilho: HTMLCanvasElement } | null = null;

export const navio: Fase = {
  chave: 'navio',
  nome: 'O ÚLTIMO NAVIO',
  meta: 18,
  tempo: 210,
  base: { nome: 'PORTA-AVIÕES', ao: 'AO PORTA-AVIÕES' },
  aviso: 'O NAVIO AFUNDA PELA PROA. COMECE POR LÁ',
  historia:
    'Este é o último chamado da noite. O transatlântico Esperança bateu e está afundando de proa, com gente no convés inteiro. Os tornados voltaram, mais fortes do que nunca. Quem cair na água ainda dá para salvar com a corda. Depois deste, piloto, todo mundo volta para casa.',
  falas: ['O NAVIO TÁ INDO!', 'A PROA JÁ FOI!', 'NÃO TEM MAIS BOTE!', 'AQUI, NO CONVÉS!'],
  mini(g, k) {
    for (let x = 0; x < 34; x++) {
      const y = Math.round(9 + x * 0.36);
      g.fillStyle = '#33322c';
      g.fillRect(5 + x, y + 4, 1, 12);
      g.fillStyle = CREME;
      g.fillRect(5 + x, y + 4, 1, 1);
      if (x > 8 && x < 25) {
        g.fillStyle = creme(0.75);
        g.fillRect(5 + x, y - 1, 1, 5);
        if (x % 3 === 0) {
          g.fillStyle = '#0a0a09';
          g.fillRect(5 + x, y + 1, 1, 1);
        }
      }
      if ([11, 12, 13, 19, 20, 21].includes(x)) {
        g.fillStyle = VERMELHO;
        g.fillRect(5 + x, y - 6, 1, 5);
      }
    }
    g.fillStyle = '#161615';
    g.fillRect(0, 21, 46, 9);
    g.fillStyle = creme(0.55);
    for (let x = 0; x < 46; x++) if (k.hash(x) < 0.7) g.fillRect(x, 21 - (x % 11 === 0 ? 1 : 0), 1, 1);
  },
  criar(k): Mapa {
    arte ??= { aceso: desenharNavio(k, true), apagado: desenharNavio(k, false), brilho: clarao(k, 70) };
    const { aceso, apagado, brilho } = arte;
    const fumaca = new Fumaca(k, 40);
    let solta = 0;
    const quanto = () => {
      const f = Math.min(1, (k.G?.t ?? 0) / AFUNDA_EM);
      return f * f * (3 - 2 * f);
    };
    const inclina = () => 0.012 + 0.125 * quanto() + 0.004 * Math.sin((k.G?.t ?? 0) * 0.6);
    const desceu = () => 64 * quanto() + 1.5 * Math.sin((k.G?.t ?? 0) * 0.45);
    /** Do ponto (u, altura) do navio para o mapa, com ele inclinado. */
    const noMapa = (u: number, a: number) => {
      const i = inclina();
      return { x: MEIO + u * Math.cos(i) + a * Math.sin(i), altura: a * Math.cos(i) - u * Math.sin(i) - desceu() };
    };
    const grupo = (u: number, pessoas: number) => ({ x: MEIO + u, pessoas, firme: true, mover: () => noMapa(u, perfil(u)).x - MEIO - u });
    // Um sinalizador sobe do convés de vez em quando.
    const foguete = { x: 0, alt: 0, vx: 0, vy: 0, t: 99, proximo: 4 };
    const luzes = () => {
      const t = k.G.t;
      if (t > 120) return false;
      // Cada vez mais a energia falha.
      return k.hash(Math.floor(t * 9) * 1.37) > t / 210;
    };

    return {
      fim: 1460,
      tempestade: 0.95,
      tornado: { em: 38, nivel: 1 },
      mar: (x, t) => k.onda(x, t, x > MEIO - METADE - 60 && x < MEIO + METADE + 60 ? 0.4 : 0.4 + 0.5 * Math.min(1, Math.max(MEIO - METADE - 60 - x, x - MEIO - METADE - 60) / 140)),
      chao(x) {
        // O contorno foi feito com o navio reto: acha de que ponto dele é este x.
        const i = inclina();
        let u = x - MEIO;
        for (let n = 0; n < 2; n++) {
          const a = perfil(u);
          if (a === -Infinity && Math.abs(u) > METADE + 16) return -Infinity;
          u = (x - MEIO - Math.max(0, a) * Math.sin(i)) / Math.cos(i);
        }
        return noMapa(u, perfil(u)).altura;
      },
      grupos: [
        { x: 352, pessoas: 2 },
        grupo(-286, 3),
        grupo(-222, 2),
        grupo(-134, 3),
        grupo(-50, 2),
        grupo(30, 2),
        grupo(114, 3),
        grupo(198, 3),
        grupo(266, 3),
        { x: 1228, pessoas: 2 },
      ],
      passo(dt) {
        const { G } = k;
        fumaca.passo(dt);
        solta -= dt;
        if (solta <= 0) {
          solta = 0.24;
          const u = CHAMINES[Math.floor(k.rnd(3))];
          const p = noMapa(u, 114);
          if (quanto() < 0.8 && Math.abs(p.x - G.heli.x) < k.W + 160) fumaca.soltar(p.x, p.altura, 12, 24, 4.4);
        }
        if (G.t > 60) k.dica('proa', 'A PROA ESTÁ SUMINDO! BUSQUE QUEM CAIU', 3.6);
        // Espuma onde o casco encontra a água.
        if (k.rnd(1) < dt * 9) {
          const x = MEIO + k.rnd(-METADE, METADE);
          k.estilhacos(x, k.py(k.onda(x, G.t, 0.4)), 2, CREME, 22, 26, 0.6);
        }
        foguete.proximo -= dt;
        if (foguete.proximo <= 0) {
          const p = noMapa(-200, 48);
          Object.assign(foguete, { x: p.x, alt: p.altura, vx: k.rnd(-16, 26), vy: 170, t: 0, proximo: k.rnd(11, 17) });
          if (Math.abs(p.x - G.heli.x) < 420) k.bipe(300, 1100, 0.5, 0.05);
        }
        if (foguete.t < 7) {
          foguete.t += dt;
          foguete.vy = Math.max(-13, foguete.vy - 74 * dt);
          foguete.x += foguete.vx * dt;
          foguete.alt += foguete.vy * dt;
        }
      },
      fundo() {
        const { ctx } = k;
        if (foguete.t < 7) {
          const f = Math.min(1, foguete.t * 2, (7 - foguete.t) * 0.8);
          const x = k.px(foguete.x);
          const y = k.py(foguete.alt);
          ctx.globalAlpha = 0.75 * f;
          ctx.drawImage(brilho, x - 70, y - 70);
          ctx.globalAlpha = 1;
          ctx.fillStyle = CREME;
          ctx.fillRect(x - 1, y - 1, 3, 3);
          ctx.fillStyle = VERMELHO;
          for (let i = 1; i < 6; i++) ctx.fillRect(x - Math.round(foguete.vx * 0.03 * i), y + Math.round(foguete.vy * 0.03 * i), 1, 2);
        }
        fumaca.desenhar();
        if (!naTela(k, MEIO - METADE - 30, MEIO + METADE + 30)) return;
        ctx.save();
        ctx.translate(k.px(MEIO), k.py(-desceu()));
        ctx.rotate(inclina());
        ctx.drawImage(luzes() ? aceso : apagado, -METADE - LADO, -ALTO);
        ctx.restore();
      },
    };
  },
};
