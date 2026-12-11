'use client';

import { useEffect, useRef } from 'react';
import {
  ACELERACAO,
  GIRO_PARADO,
  GIRO_SORTEIO,
  PAREDE,
  SUBPASSOS,
  assentar,
  empilhar,
  passo,
  raioDaBola,
  type Bola3D,
} from './globo-fisica';

type Props = {
  /** Números que ainda estão dentro do globo: cada um é uma bola de verdade na simulação. */
  numeros: number[];
  /** Total de bolas do evento (define o tamanho das bolas, que não muda durante a rodada). */
  total: number;
  /** Sorteio em andamento: a manivela acelera. */
  girando: boolean;
};

/*
 * O globo de bingo de arame, como os de verdade: gaiola esférica com os arames se encontrando na tampa, eixo de lado
 * com manivela, dois suportes, base e o copinho onde cai a bola sorteada. A cena é 3D (unidades: raio da gaiola = 1,
 * y para cima, z na direção de quem assiste) projetada em perspectiva num canvas 2D.
 */
const YAW = -0.34; // a câmera olha um pouco de lado, para a manivela aparecer
const PITCH = 0.21; // e um pouco de cima
const DIST = 6; // distância da câmera: perspectiva suave
const MERIDIANOS = 28;
const PASSOS_ARCO = 22;
const PARALELOS = [-0.62, 0, 0.62]; // aros horizontais; o do meio, onde entra o eixo, é mais grosso
const TAMPA = 0.2;
const POSTE_X = 1.16;
const MANIVELA = { x: 1.27, braco: 0.36, cabo: 0.17 };
const BASE = { x: 1.3, topo: -1.3, fundo: -1.42, z: 0.5 };
const CONCHA = { r: 0.2, alto: 0.13 };
const SAIDA = { ate: 0.38, queda: 0.34, quique: 0.22 }; // segundos: até a boca, caindo, quicando no copinho
const SAIDA_TOTAL = SAIDA.ate + SAIDA.queda + SAIDA.quique;

const COR = {
  azul: '#312783',
  tinta: '#1f1960',
  vermelho: '#e30613',
  vermelhoEscuro: '#b0040e',
  arame: '#eef1f8',
  arameSombra: 'rgba(16, 12, 58, 0.55)',
  arameFundo: 'rgba(206, 212, 234, 0.26)',
  cromo: '#d9deea',
  cromoEscuro: '#8e96b0',
};

type Saida = { n: number; x: number; y: number; z: number; t: number };
type Ponto = { x: number; y: number; z: number; f: number };
type Vetor = [number, number, number];

const cosY = Math.cos(YAW);
const senY = Math.sin(YAW);
const cosP = Math.cos(PITCH);
const senP = Math.sin(PITCH);

/** Câmera: gira a cena (de lado e de cima) e aplica a perspectiva. Devolve coordenadas de tela unitárias. */
function projetar(x: number, y: number, z: number): Ponto {
  const x1 = x * cosY + z * senY;
  const z1 = -x * senY + z * cosY;
  const y2 = y * cosP - z1 * senP;
  const z2 = y * senP + z1 * cosP;
  const f = DIST / (DIST - z2);
  return { x: x1 * f, y: -y2 * f, z: z2, f };
}

/** Um ponto da superfície da gaiola está virado para a câmera? */
const naFrente = (zCamera: number) => zCamera > 1 / DIST;

/** Pontos da gaiola parada: meridianos da tampa até a boca e os aros horizontais. */
const MALHA = (() => {
  const t0 = Math.asin(TAMPA); // os arames começam na borda da tampa, não no polo
  const meridianos: Vetor[][] = [];
  for (let k = 0; k < MERIDIANOS; k++) {
    const fi = (k * 2 * Math.PI) / MERIDIANOS;
    const arco: Vetor[] = [];
    for (let i = 0; i <= PASSOS_ARCO; i++) {
      const t = t0 + ((Math.PI - t0 - 0.08) * i) / PASSOS_ARCO;
      arco.push([Math.sin(t) * Math.cos(fi), Math.cos(t), Math.sin(t) * Math.sin(fi)]);
    }
    meridianos.push(arco);
  }
  const aros = PARALELOS.map((y) => {
    const raio = Math.sqrt(1 - y * y);
    return Array.from({ length: 49 }, (_, i): Vetor => {
      const fi = (i * 2 * Math.PI) / 48;
      return [raio * Math.cos(fi), y, raio * Math.sin(fi)];
    });
  });
  return { meridianos, aros };
})();

/** Bola desenhada uma vez (esfera branca com aro vermelho, como a bola grande) e reaproveitada a cada quadro. */
function desenharMolde(raioPx: number) {
  const tam = Math.ceil(raioPx * 2 + 2);
  const tela = document.createElement('canvas');
  tela.width = tela.height = tam;
  const c = tela.getContext('2d')!;
  const m = tam / 2;
  const g = c.createRadialGradient(m - raioPx * 0.32, m - raioPx * 0.44, raioPx * 0.05, m, m, raioPx);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.36, '#ffffff');
  g.addColorStop(0.7, '#efecf6');
  g.addColorStop(1, '#bdb6da');
  c.fillStyle = g;
  c.beginPath();
  c.arc(m, m, raioPx, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = COR.vermelho;
  c.lineWidth = Math.max(1, raioPx * 0.09);
  c.beginPath();
  c.arc(m, m, raioPx * 0.7, 0, Math.PI * 2);
  c.stroke();
  return tela;
}

const suave = (t: number) => t * t * (3 - 2 * t);

export function Globo({ numeros, total, girando }: Props) {
  const telaRef = useRef<HTMLCanvasElement>(null);
  const sim = useRef({
    bolas: [] as Bola3D[],
    saindo: [] as Saida[],
    /** A última bola sorteada, parada no copinho até a próxima sair. */
    concha: null as number | null,
    r: raioDaBola(total),
    ang: 0,
    w: GIRO_PARADO,
    girando,
    menosMovimento: false,
    iniciado: false,
  });

  // Sincroniza as bolas da simulação com os números que ainda estão no globo.
  useEffect(() => {
    const s = sim.current;
    const r = raioDaBola(total);
    const presentes = new Set(numeros);
    const dentro = new Set(s.bolas.map((b) => b.n));
    const novos = numeros.filter((n) => !dentro.has(n));

    // Primeira vez, outro tamanho de bola ou rodada nova: monta a pilha do zero, já assentada.
    if (!s.iniciado || r !== s.r || novos.length > 3) {
      s.iniciado = true;
      s.r = r;
      s.bolas = empilhar(numeros, r);
      assentar(s.bolas, r, 1.5);
      s.saindo = [];
      s.concha = null;
      return;
    }
    const saem = s.bolas.filter((b) => !presentes.has(b.n));
    if (saem.length) {
      s.bolas = s.bolas.filter((b) => presentes.has(b.n));
      s.concha = null;
      for (const b of saem) s.saindo.push({ n: b.n, x: b.x, y: b.y, z: b.z, t: s.menosMovimento ? SAIDA_TOTAL : 0 });
    }
    for (const n of novos)
      s.bolas.push({ n, x: (Math.random() - 0.5) * 0.3, y: 0.4, z: (Math.random() - 0.5) * 0.3, vx: 0, vy: 0, vz: 0 });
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

    // Enquadramento: cabe a cena inteira (base, manivela em qualquer posição, tampa no alto), centrada.
    let lado = 0;
    let escala = 0;
    let ox = 0;
    let oy = 0;
    let molde: HTMLCanvasElement | null = null;
    let moldeR = 0;
    let fonte = 'sans-serif';
    const medir = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      lado = Math.round(tela.clientWidth * dpr);
      tela.width = tela.height = lado;
      const pontos: Ponto[] = [];
      for (const x of [-BASE.x, BASE.x])
        for (const y of [BASE.topo, BASE.fundo]) for (const z of [-BASE.z, BASE.z]) pontos.push(projetar(x, y, z));
      for (let i = 0; i < 64; i++) {
        const a = (i * 2 * Math.PI) / 64;
        const giro = MANIVELA.braco + 0.04;
        pontos.push(projetar(MANIVELA.x + MANIVELA.cabo + 0.04, giro * Math.cos(a), giro * Math.sin(a)));
        pontos.push(projetar(0, 1.08 * Math.cos(a), 1.08 * Math.sin(a)));
        for (let j = 1; j < 16; j++) {
          const t = (j * Math.PI) / 16;
          pontos.push(projetar(Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a)));
        }
      }
      const xs = pontos.map((p) => p.x);
      const ys = pontos.map((p) => p.y);
      const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      escala = (lado * 0.98) / Math.max(x1 - x0, y1 - y0);
      ox = lado / 2 - ((x0 + x1) / 2) * escala;
      oy = lado / 2 - ((y0 + y1) / 2) * escala;
      fonte = getComputedStyle(tela).fontFamily || 'sans-serif';
    };
    medir();
    const obs = new ResizeObserver(medir);
    obs.observe(tela);

    // Utilitários de desenho, em pixels do canvas.
    const tela2 = (p: Ponto) => [ox + p.x * escala, oy + p.y * escala] as const;
    const linha = (pts: Ponto[]) =>
      pts.forEach((p, i) => {
        const [x, y] = tela2(p);
        if (i === 0) c.moveTo(x, y);
        else c.lineTo(x, y);
      });
    const poligono = (pts: Ponto[], cor: string | CanvasGradient) => {
      c.fillStyle = cor;
      c.beginPath();
      linha(pts);
      c.closePath();
      c.fill();
    };
    const tracar = (grupos: Ponto[][], cor: string | CanvasGradient, largura: number) => {
      c.strokeStyle = cor;
      c.lineWidth = largura;
      c.beginPath();
      for (const g of grupos) linha(g);
      c.stroke();
    };
    /** Círculo no plano perpendicular ao eixo X (mancais), ou horizontal (pés, copinho, sombra). */
    const circulo = (cx: number, cy: number, cz: number, raio: number, plano: 'x' | 'y', de = 0, ate = 2 * Math.PI) =>
      Array.from({ length: 25 }, (_, i) => {
        const a = de + ((ate - de) * i) / 24;
        return plano === 'x'
          ? projetar(cx, cy + Math.cos(a) * raio, cz + Math.sin(a) * raio)
          : projetar(cx + Math.cos(a) * raio, cy, cz + Math.sin(a) * raio);
      });

    const desenharBase = () => {
      const B = BASE;
      poligono(
        [projetar(-B.x, B.topo, B.z), projetar(B.x, B.topo, B.z), projetar(B.x, B.fundo, B.z), projetar(-B.x, B.fundo, B.z)],
        COR.vermelhoEscuro,
      );
      poligono(
        [projetar(B.x, B.topo, B.z), projetar(B.x, B.topo, -B.z), projetar(B.x, B.fundo, -B.z), projetar(B.x, B.fundo, B.z)],
        '#c7050f',
      );
      poligono(
        [projetar(-B.x, B.topo, -B.z), projetar(B.x, B.topo, -B.z), projetar(B.x, B.topo, B.z), projetar(-B.x, B.topo, B.z)],
        COR.vermelho,
      );
      c.strokeStyle = 'rgba(255,255,255,0.4)';
      c.lineWidth = Math.max(1, escala * 0.012);
      c.beginPath();
      linha([projetar(-B.x, B.topo, B.z), projetar(B.x, B.topo, B.z), projetar(B.x, B.topo, -B.z)]);
      c.stroke();
      // Sombra da gaiola na base.
      const sombra = Array.from({ length: 32 }, (_, i) => {
        const a = (i * 2 * Math.PI) / 32;
        return projetar(Math.cos(a) * 0.75, B.topo, Math.sin(a) * 0.4);
      });
      poligono(sombra, 'rgba(60, 0, 8, 0.28)');
    };

    /** Suporte de um lado: pé, coluna, ponta do eixo e mancal. */
    const desenharSuporte = (lado: 1 | -1) => {
      poligono(circulo(lado * POSTE_X, BASE.topo, 0, 0.11, 'y'), COR.cromoEscuro);
      const topo = tela2(projetar(lado * POSTE_X, 0, 0));
      const pe = tela2(projetar(lado * POSTE_X, BASE.topo, 0));
      const eixoDentro = tela2(projetar(lado, 0, 0));
      const eixoFora = tela2(projetar(lado === 1 ? MANIVELA.x : -(POSTE_X + 0.05), 0, 0));
      c.strokeStyle = COR.arameSombra;
      c.lineWidth = escala * 0.1;
      c.beginPath();
      c.moveTo(...topo);
      c.lineTo(...pe);
      c.moveTo(...eixoDentro);
      c.lineTo(...eixoFora);
      c.stroke();
      const metal = c.createLinearGradient(topo[0] - escala * 0.04, 0, topo[0] + escala * 0.04, 0);
      metal.addColorStop(0, '#ffffff');
      metal.addColorStop(1, COR.cromoEscuro);
      c.strokeStyle = metal;
      c.lineWidth = escala * 0.066;
      c.beginPath();
      c.moveTo(...topo);
      c.lineTo(...pe);
      c.stroke();
      c.strokeStyle = COR.cromo;
      c.lineWidth = escala * 0.05;
      c.beginPath();
      c.moveTo(...eixoDentro);
      c.lineTo(...eixoFora);
      c.stroke();
      const mancal = circulo(lado * POSTE_X, 0, 0, 0.075, 'x');
      poligono(mancal, COR.cromo);
      c.strokeStyle = COR.cromoEscuro;
      c.lineWidth = Math.max(1, escala * 0.012);
      c.beginPath();
      linha(mancal);
      c.stroke();
    };

    let ultimo = performance.now();
    let quadro = 0;
    const desenhar = (agora: number) => {
      quadro = requestAnimationFrame(desenhar);
      const dt = Math.min((agora - ultimo) / 1000, 1 / 20);
      ultimo = agora;
      if (!lado) return;

      // Física: a manivela muda de velocidade aos poucos, como um braço girando.
      const alvo = s.menosMovimento ? 0 : s.girando ? GIRO_SORTEIO : GIRO_PARADO;
      s.w += (alvo - s.w) * (1 - Math.exp(-ACELERACAO * dt));
      const h = dt / SUBPASSOS;
      for (let i = 0; i < SUBPASSOS; i++) {
        s.ang += s.w * h;
        passo(s.bolas, s.r, s.w, h);
      }
      for (const b of s.saindo) {
        b.t += dt;
        if (b.t >= SAIDA_TOTAL) s.concha = b.n;
      }
      s.saindo = s.saindo.filter((b) => b.t < SAIDA_TOTAL);

      const cosA = Math.cos(s.ang);
      const senA = Math.sin(s.ang);
      /** Ponto da gaiola (nas coordenadas dela) girado junto com a manivela. */
      const daGaiola = (x: number, y: number, z: number) => projetar(x, y * cosA - z * senA, y * senA + z * cosA);
      const rPx = s.r * escala;
      if (!molde || Math.abs(moldeR - rPx) > 0.5) {
        molde = desenharMolde(rPx * 1.2);
        moldeR = rPx;
      }
      c.clearRect(0, 0, lado, lado);
      c.lineCap = 'round';
      c.lineJoin = 'round';

      desenharBase();
      // O suporte de trás vai antes da gaiola; o da frente, depois.
      const ladoDeTras: 1 | -1 = projetar(1, 0, 0).z < projetar(-1, 0, 0).z ? 1 : -1;
      desenharSuporte(ladoDeTras);

      // Arames separados em trechos da frente e de trás da gaiola.
      const tras: Ponto[][] = [];
      const frente: Ponto[][] = [];
      const trasGrosso: Ponto[][] = [];
      const frenteGrosso: Ponto[][] = [];
      const separar = (arco: Vetor[], grosso: boolean) => {
        const pts = arco.map(([x, y, z]) => daGaiola(x, y, z));
        for (let i = 1; i < pts.length; i++) {
          const ehFrente = naFrente((pts[i - 1].z + pts[i].z) / 2);
          const destino = grosso ? (ehFrente ? frenteGrosso : trasGrosso) : ehFrente ? frente : tras;
          const atual = destino[destino.length - 1];
          if (atual && atual[atual.length - 1] === pts[i - 1]) atual.push(pts[i]);
          else destino.push([pts[i - 1], pts[i]]);
        }
      };
      for (const arco of MALHA.meridianos) separar(arco, false);
      MALHA.aros.forEach((aro, i) => separar(aro, PARALELOS[i] === 0));

      const tampa = () => {
        const borda = Array.from({ length: 25 }, (_, i) => {
          const a = (i * 2 * Math.PI) / 24;
          return daGaiola(Math.cos(a) * TAMPA, Math.sqrt(1 - TAMPA * TAMPA), Math.sin(a) * TAMPA);
        });
        poligono(borda, COR.tinta);
        c.strokeStyle = COR.cromo;
        c.lineWidth = escala * 0.022;
        c.beginPath();
        linha(borda);
        c.stroke();
        const pegador = daGaiola(0, 1.05, 0);
        const [kx, ky] = tela2(pegador);
        const raio = escala * 0.055 * pegador.f;
        const g = c.createRadialGradient(kx - raio * 0.4, ky - raio * 0.4, 0, kx, ky, raio);
        g.addColorStop(0, '#6d64c9');
        g.addColorStop(1, COR.tinta);
        c.fillStyle = g;
        c.beginPath();
        c.arc(kx, ky, raio, 0, Math.PI * 2);
        c.fill();
      };
      const boca = () => {
        const aro = Array.from({ length: 21 }, (_, i) => {
          const a = (i * 2 * Math.PI) / 20;
          return daGaiola(Math.cos(a) * 0.12, -0.993, Math.sin(a) * 0.12);
        });
        tracar([aro], COR.cromo, escala * 0.03);
      };
      const tampaNaFrente = naFrente(daGaiola(0, 1, 0).z);
      const bocaNaFrente = naFrente(daGaiola(0, -1, 0).z);

      // Arames de trás: finos e apagados.
      tracar(tras, COR.arameFundo, Math.max(1, escala * 0.011));
      tracar(trasGrosso, COR.arameFundo, Math.max(1, escala * 0.024));
      if (!tampaNaFrente) tampa();
      if (!bocaNaFrente) boca();

      // Bolas, da mais longe para a mais perto. A sorteada primeiro desce até a boca, depois cai no copinho.
      const lim = PAREDE - s.r;
      const repouso = BASE.topo + 0.025 + s.r;
      const posSaida = (b: Saida): Vetor => {
        if (b.t < SAIDA.ate) {
          const e = suave(b.t / SAIDA.ate);
          return [b.x * (1 - e), b.y + (-lim - b.y) * e, b.z * (1 - e)];
        }
        if (b.t < SAIDA.ate + SAIDA.queda) {
          const u = (b.t - SAIDA.ate) / SAIDA.queda;
          return [0, -lim + (repouso + lim) * u * u, 0];
        }
        const u = (b.t - SAIDA.ate - SAIDA.queda) / SAIDA.quique;
        return [0, repouso + s.r * 0.6 * Math.sin(Math.PI * u) * (1 - u), 0];
      };
      const dentro = s.bolas.map((b) => ({ n: b.n, p: projetar(b.x, b.y, b.z) }));
      const fora: typeof dentro = [];
      for (const b of s.saindo) (b.t < SAIDA.ate ? dentro : fora).push({ n: b.n, p: projetar(...posSaida(b)) });
      if (s.concha !== null) fora.push({ n: s.concha, p: projetar(0, repouso, 0) });
      dentro.sort((a, b) => a.p.z - b.p.z);

      c.textAlign = 'center';
      c.textBaseline = 'middle';
      const bola = ({ n, p }: { n: number; p: Ponto }) => {
        const [x, y] = tela2(p);
        const raio = rPx * p.f;
        const l = (molde!.width * raio) / (rPx * 1.2);
        c.drawImage(molde!, x - l / 2, y - l / 2, l, l);
        // As do fundo da gaiola ficam um pouco mais escuras.
        const escuro = Math.min(0.34, Math.max(0, (0.6 - p.z) * 0.2));
        if (escuro > 0.01) {
          c.fillStyle = `rgba(24, 18, 80, ${escuro})`;
          c.beginPath();
          c.arc(x, y, raio, 0, Math.PI * 2);
          c.fill();
        }
        if (raio < 5) return;
        c.fillStyle = COR.azul;
        c.font = `800 ${raio * (n >= 100 ? 0.7 : 0.92)}px ${fonte}`;
        c.fillText(String(n), x, y + raio * 0.06);
      };
      dentro.forEach(bola);

      // Arames da frente, por cima das bolas: contorno escuro e brilho de metal, mais claro em cima.
      const brilho = c.createLinearGradient(0, oy - escala, 0, oy + escala);
      brilho.addColorStop(0, '#ffffff');
      brilho.addColorStop(0.55, COR.arame);
      brilho.addColorStop(1, '#a9b1ca');
      tracar(frente, COR.arameSombra, escala * 0.027);
      tracar(frenteGrosso, COR.arameSombra, escala * 0.045);
      tracar(frente, brilho, Math.max(1, escala * 0.014));
      tracar(frenteGrosso, brilho, escala * 0.03);
      if (tampaNaFrente) tampa();
      if (bocaNaFrente) boca();

      // Suporte da frente e a manivela, que gira junto com a gaiola.
      desenharSuporte(ladoDeTras === 1 ? -1 : 1);
      const centro = tela2(projetar(MANIVELA.x, 0, 0));
      const cotovelo = projetar(MANIVELA.x, MANIVELA.braco * cosA, MANIVELA.braco * senA);
      const cabo = projetar(MANIVELA.x + MANIVELA.cabo, MANIVELA.braco * cosA, MANIVELA.braco * senA);
      tracar([[projetar(MANIVELA.x, 0, 0), cotovelo]], COR.arameSombra, escala * 0.07);
      tracar([[projetar(MANIVELA.x, 0, 0), cotovelo]], COR.cromo, escala * 0.045);
      tracar([[cotovelo, cabo]], COR.vermelhoEscuro, escala * 0.11 * cabo.f);
      tracar([[cotovelo, cabo]], COR.vermelho, escala * 0.075 * cabo.f);
      c.fillStyle = COR.cromo;
      c.beginPath();
      c.arc(...centro, escala * 0.045, 0, Math.PI * 2);
      c.fill();

      // Copinho: o fundo, a bola que caiu e a metade da frente do copinho por cima dela.
      const bocaConcha = BASE.topo + CONCHA.alto;
      poligono(circulo(0, bocaConcha, 0, CONCHA.r, 'y'), COR.tinta);
      fora.forEach(bola);
      // Metade da frente: os ângulos em que o ponto do aro fica mais perto da câmera que o centro.
      const frenteConcha = [
        ...circulo(0, bocaConcha, 0, CONCHA.r, 'y', YAW, YAW + Math.PI),
        ...circulo(0, BASE.topo, 0, CONCHA.r, 'y', YAW + Math.PI, YAW),
      ];
      const [, yBoca] = tela2(projetar(0, bocaConcha, 0));
      const [, yFundo] = tela2(projetar(0, BASE.topo, 0));
      const corpo = c.createLinearGradient(0, yBoca, 0, yFundo + escala * 0.1);
      corpo.addColorStop(0, '#4a3fae');
      corpo.addColorStop(1, COR.azul);
      poligono(frenteConcha, corpo);
      tracar([circulo(0, bocaConcha, 0, CONCHA.r, 'y')], '#8a84c0', Math.max(1, escala * 0.014));
    };
    quadro = requestAnimationFrame(desenhar);

    return () => {
      cancelAnimationFrame(quadro);
      obs.disconnect();
      consulta.removeEventListener('change', aoMudarMovimento);
    };
  }, []);

  return (
    <canvas
      ref={telaRef}
      className="block aspect-square w-full"
      role="img"
      aria-label={`Globo de bingo com ${numeros.length} de ${total} bolas`}
    />
  );
}
