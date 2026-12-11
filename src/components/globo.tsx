'use client';

import { useEffect, useRef } from 'react';

type Props = {
  /** Números que ainda estão dentro do globo: cada um é uma bola de verdade na simulação. */
  numeros: number[];
  /** Total de bolas do evento (define o tamanho das bolas, que não muda durante a rodada). */
  total: number;
  /** Sorteio em andamento: o tambor acelera. */
  girando: boolean;
};

type Corpo = {
  n: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Segundos desde que começou a sair pela boca do globo (null enquanto está dentro). */
  saindo: number | null;
  sx: number;
  sy: number;
};

/*
 * Simulação 2D de uma gaiola de bingo sextavada vista pela ponta do eixo. Unidades: raio do vértice = 1, y para baixo,
 * segundos. A gaiola gira o tempo todo; os cantos levantam as bolas, que tombam por gravidade, batem umas nas outras e
 * nas paredes (com atrito de Coulomb, que arrasta sem colar). Os números ficam sempre de pé para dar leitura.
 */
const GRAVIDADE = 14;
const GIRO_PARADO = 0.4; // rad/s, a gaiola nunca para
const GIRO_SORTEIO = 3.2; // abaixo do ponto em que a força centrífuga cola as bolas na parede
const ACELERACAO = 2.2; // quão rápido a gaiola muda de velocidade, como um motor
const LADOS = 6;
const APOTEMA = Math.cos(Math.PI / LADOS); // distância do centro ao meio de cada lado
const VOLTA_PAREDE = 0.5; // coeficientes de restituição
const VOLTA_BOLAS = 0.72;
const ATRITO_PAREDE = 0.2; // coeficiente de atrito (Coulomb)
const ARRASTO_AR = 0.12;
const SUBPASSOS = 5;
const SAIDA_S = 0.55;
const MUNDO = 1.14; // meia-largura do desenho, com folga para a boca de saída

const raioDaBola = (total: number) => Math.sqrt(0.26 / Math.max(total, 1));

function embaralhar<T>(lista: T[]) {
  const l = [...lista];
  for (let i = l.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l;
}

/** Empilha as bolas no fundo da gaiola, em fileiras alternadas, já misturadas. */
function empilhar(numeros: number[], r: number): Corpo[] {
  const pos: { x: number; y: number }[] = [];
  const raio = APOTEMA - r * 1.05;
  for (let linha = 0; pos.length < numeros.length && linha < 80; linha++) {
    const y = raio - linha * r * 1.74;
    if (y < -raio) break;
    const meia = Math.sqrt(Math.max(0, raio * raio - y * y));
    for (let x = -meia + (linha % 2 ? r : 0); x <= meia && pos.length < numeros.length; x += r * 2.04) pos.push({ x, y });
  }
  while (pos.length < numeros.length) pos.push({ x: (Math.random() - 0.5) * 0.6, y: -0.3 - Math.random() * 0.3 });
  return embaralhar(numeros).map((n, i) => ({ n, ...pos[i], vx: 0, vy: 0, saindo: null, sx: 0, sy: 0 }));
}

/** Um passo da física. */
function passo(corpos: Corpo[], r: number, ang: number, w: number, dt: number) {
  const dentro = corpos.filter((b) => b.saindo === null);
  const arrasto = 1 - ARRASTO_AR * dt;

  for (const b of dentro) {
    b.vy += GRAVIDADE * dt;
    b.vx *= arrasto;
    b.vy *= arrasto;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
  }

  // Bola com bola: separa e troca impulso na direção do choque.
  const d2min = 4 * r * r;
  for (let i = 0; i < dentro.length; i++) {
    const a = dentro[i];
    for (let j = i + 1; j < dentro.length; j++) {
      const b = dentro[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d2 = dx * dx + dy * dy;
      if (d2 >= d2min || d2 === 0) continue;
      const d = Math.sqrt(d2);
      const nx = dx / d;
      const ny = dy / d;
      const sobra = (2 * r - d) / 2;
      a.x -= nx * sobra;
      a.y -= ny * sobra;
      b.x += nx * sobra;
      b.y += ny * sobra;
      const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (vn < 0) {
        const imp = (-(1 + VOLTA_BOLAS) * vn) / 2;
        a.vx -= imp * nx;
        a.vy -= imp * ny;
        b.vx += imp * nx;
        b.vy += imp * ny;
      }
    }
  }

  // Paredes: cada lado do sextavado é um semiplano que gira com a gaiola. Rebate a bola e, pelo atrito, a parede em
  // movimento a arrasta no sentido do giro; nos cantos a bola é levantada e depois tomba.
  const lim = APOTEMA - r;
  for (const b of dentro) {
    for (let k = 0; k < LADOS; k++) {
      const t = ang + ((k + 0.5) * 2 * Math.PI) / LADOS;
      const ux = Math.cos(t);
      const uy = Math.sin(t);
      const d = b.x * ux + b.y * uy;
      if (d <= lim) continue;
      b.x -= (d - lim) * ux;
      b.y -= (d - lim) * uy;
      const wx = -w * b.y;
      const wy = w * b.x;
      let rx = b.vx - wx;
      let ry = b.vy - wy;
      const vn = rx * ux + ry * uy;
      let jn = 0;
      if (vn > 0) {
        jn = (1 + VOLTA_PAREDE) * vn;
        rx -= jn * ux;
        ry -= jn * uy;
      }
      const vt = rx * -uy + ry * ux;
      const jt = Math.sign(vt) * Math.min(Math.abs(vt), ATRITO_PAREDE * jn);
      rx -= jt * -uy;
      ry -= jt * ux;
      b.vx = wx + rx;
      b.vy = wy + ry;
    }
  }
}

/** Bola desenhada uma vez (esfera branca com aro vermelho, como a bola grande) e reaproveitada a cada quadro. */
function desenharMolde(raioPx: number) {
  const tam = Math.ceil(raioPx * 2 + 2);
  const tela = document.createElement('canvas');
  tela.width = tela.height = tam;
  const c = tela.getContext('2d')!;
  const m = tam / 2;
  const g = c.createRadialGradient(m - raioPx * 0.32, m - raioPx * 0.44, raioPx * 0.05, m, m, raioPx);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.34, '#ffffff');
  g.addColorStop(0.66, '#f1eef8');
  g.addColorStop(1, '#c9c2e2');
  c.fillStyle = g;
  c.beginPath();
  c.arc(m, m, raioPx, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = '#e30613';
  c.lineWidth = Math.max(1, raioPx * 0.09);
  c.beginPath();
  c.arc(m, m, raioPx * 0.68, 0, Math.PI * 2);
  c.stroke();
  return tela;
}

export function Globo({ numeros, total, girando }: Props) {
  const telaRef = useRef<HTMLCanvasElement>(null);
  const sim = useRef({
    corpos: [] as Corpo[],
    r: raioDaBola(total),
    ang: 0,
    w: GIRO_PARADO,
    girando,
    menosMovimento: false,
  });

  // Sincroniza as bolas da simulação com os números que ainda estão no globo.
  useEffect(() => {
    const s = sim.current;
    const r = raioDaBola(total);
    const presentes = new Set(numeros);
    const dentro = new Set(s.corpos.filter((b) => b.saindo === null).map((b) => b.n));
    const novos = numeros.filter((n) => !dentro.has(n));

    if (r !== s.r || dentro.size === 0 || novos.length > 3) {
      s.r = r;
      s.corpos = empilhar(numeros, r);
      return;
    }
    for (const b of s.corpos) {
      if (b.saindo === null && !presentes.has(b.n)) {
        b.saindo = s.menosMovimento ? SAIDA_S : 0;
        b.sx = b.x;
        b.sy = b.y;
      }
    }
    for (const n of novos)
      s.corpos.push({ n, x: (Math.random() - 0.5) * 0.6, y: -0.55, vx: 0, vy: 0, saindo: null, sx: 0, sy: 0 });
  }, [numeros, total]);

  useEffect(() => {
    sim.current.girando = girando;
  }, [girando]);

  useEffect(() => {
    const tela = telaRef.current;
    const c = tela?.getContext('2d');
    if (!tela || !c) return;
    const s = sim.current;
    const consulta = window.matchMedia('(prefers-reduced-motion: reduce)');
    s.menosMovimento = consulta.matches;
    const aoMudarMovimento = () => (s.menosMovimento = consulta.matches);
    consulta.addEventListener('change', aoMudarMovimento);

    let lado = 0;
    let escala = 0;
    let molde: HTMLCanvasElement | null = null;
    let moldeR = 0;
    let fonte = 'sans-serif';
    const medir = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      lado = Math.round(tela.clientWidth * dpr);
      tela.width = tela.height = lado;
      escala = lado / (2 * MUNDO);
      fonte = getComputedStyle(tela).fontFamily || 'sans-serif';
    };
    medir();
    const obs = new ResizeObserver(medir);
    obs.observe(tela);

    let ultimo = performance.now();
    let quadro = 0;
    const desenhar = (agora: number) => {
      quadro = requestAnimationFrame(desenhar);
      const dt = Math.min((agora - ultimo) / 1000, 1 / 20);
      ultimo = agora;
      if (!lado) return;

      // Física: o giro muda de velocidade aos poucos, como um motor.
      const alvo = s.menosMovimento ? 0 : s.girando ? GIRO_SORTEIO : GIRO_PARADO;
      s.w += (alvo - s.w) * (1 - Math.exp(-ACELERACAO * dt));
      const h = dt / SUBPASSOS;
      for (let i = 0; i < SUBPASSOS; i++) {
        s.ang += s.w * h;
        passo(s.corpos, s.r, s.ang, s.w, h);
      }
      for (const b of s.corpos) if (b.saindo !== null) b.saindo += dt;
      s.corpos = s.corpos.filter((b) => b.saindo === null || b.saindo < SAIDA_S);

      // Desenho.
      const m = lado / 2;
      const px = (u: number) => m + u * escala;
      const R = escala;
      const rPx = s.r * escala;
      if (!molde || Math.abs(moldeR - rPx) > 0.5) {
        molde = desenharMolde(rPx);
        moldeR = rPx;
      }
      c.clearRect(0, 0, lado, lado);

      // Boca de saída, embaixo, ligando ao pé do globo.
      c.fillStyle = 'rgba(255,255,255,0.9)';
      c.beginPath();
      c.roundRect(px(-s.r * 1.45), px(0.9), s.r * 2.9 * escala, (MUNDO - 0.9) * escala, [0, 0, rPx * 0.5, rPx * 0.5]);
      c.fill();

      // Contorno sextavado da gaiola, girando com o ângulo atual.
      const sextavado = (escalaLado: number) => {
        c.beginPath();
        for (let k = 0; k <= LADOS; k++) {
          const a = s.ang + (k * 2 * Math.PI) / LADOS;
          const x = px(Math.cos(a) * escalaLado);
          const y = px(Math.sin(a) * escalaLado);
          if (k === 0) c.moveTo(x, y);
          else c.lineTo(x, y);
        }
        c.closePath();
      };

      // Vidro.
      const vidro = c.createRadialGradient(m, m * 1.05, R * 0.2, m, m, R);
      vidro.addColorStop(0, 'rgba(255,255,255,0.05)');
      vidro.addColorStop(1, 'rgba(255,255,255,0.2)');
      c.fillStyle = vidro;
      sextavado(1);
      c.fill();

      // Bolas dentro da gaiola.
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = '#312783';
      const bola = (n: number, x: number, y: number, alfa = 1, esc = 1) => {
        c.globalAlpha = alfa;
        const l = molde!.width * esc;
        c.drawImage(molde!, x - l / 2, y - l / 2, l, l);
        c.font = `900 ${rPx * (n >= 100 ? 0.56 : 0.74) * esc}px ${fonte}`;
        c.fillText(String(n), x, y + rPx * 0.05 * esc);
        c.globalAlpha = 1;
      };
      for (const b of s.corpos) if (b.saindo === null) bola(b.n, px(b.x), px(b.y));

      // Armação: aro externo grosso, aro interno fino e travessas nos cantos.
      c.lineJoin = 'round';
      c.lineCap = 'round';
      c.strokeStyle = 'rgba(255,255,255,0.92)';
      c.lineWidth = R * 0.04;
      sextavado(1);
      c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.35)';
      c.lineWidth = R * 0.012;
      sextavado(0.93);
      c.stroke();
      for (let k = 0; k < LADOS; k++) {
        const a = s.ang + (k * 2 * Math.PI) / LADOS;
        c.beginPath();
        c.moveTo(px(Math.cos(a) * 0.93), px(Math.sin(a) * 0.93));
        c.lineTo(px(Math.cos(a)), px(Math.sin(a)));
        c.stroke();
      }

      // Reflexo do vidro.
      const brilho = c.createRadialGradient(px(-0.36), px(-0.46), 0, px(-0.36), px(-0.46), R * 0.4);
      brilho.addColorStop(0, 'rgba(255,255,255,0.32)');
      brilho.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = brilho;
      sextavado(1);
      c.fill();

      // A bola sorteada desce até a boca e some por ela.
      for (const b of s.corpos) {
        if (b.saindo === null) continue;
        const t = Math.min(1, b.saindo / SAIDA_S);
        const e = t * t * (3 - 2 * t);
        bola(
          b.n,
          px(b.sx * (1 - e)),
          px(b.sy + (1.02 - b.sy) * e),
          t > 0.7 ? 1 - (t - 0.7) / 0.3 : 1,
          1 + 0.15 * Math.sin(Math.PI * t),
        );
      }
    };
    quadro = requestAnimationFrame(desenhar);

    return () => {
      cancelAnimationFrame(quadro);
      obs.disconnect();
      consulta.removeEventListener('change', aoMudarMovimento);
    };
  }, []);

  return (
    <div>
      <canvas
        ref={telaRef}
        className="block aspect-square w-full"
        role="img"
        aria-label={`Globo com ${numeros.length} de ${total} bolas`}
      />
      <div className="globo-suporte" />
    </div>
  );
}
