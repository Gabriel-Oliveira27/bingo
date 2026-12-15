'use client';

import { useEffect, useImperativeHandle, useRef, type Ref } from 'react';
import { QUEDA_MS, type Velocidade } from '@/domain/jogo';
import {
  ACELERACAO,
  ACELERACAO_EMBALO,
  GIRO,
  GIRO_EMBALO,
  GIRO_PARADO,
  PAREDE,
  PASSO,
  assentar,
  empilhar,
  ensaiarGiro,
  naBoca,
  novaBola,
  passo,
  passosDoGiro,
  planejarGiro,
  raioDaBola,
  sorteCom,
  type Bola3D,
  type Choque,
  type PlanoDeGiro,
} from './globo-fisica';
import { avancarFogo, desenharFogo, forcaDoFogo, semFogo } from './globo-fogo';

/** Um sorteio em andamento: o globo gira por `giroMs`, para com a boca para baixo e a bola cai no copinho. */
export type SorteioNoGlobo = {
  numero: number;
  /** Quando começou, em performance.now(). Quem manda no tempo é a tela; o globo só acompanha. */
  inicio: number;
  giroMs: number;
  velocidade: Velocidade;
};

export type GloboApi = {
  /** Onde a bola está parada no copinho, em coordenadas da janela (de lá sai a bola grande). */
  copinho: () => { x: number; y: number; tamanho: number } | null;
};

type Props = {
  ref?: Ref<GloboApi>;
  /** Números que ainda estão dentro do globo: cada um é uma bola de verdade na simulação. */
  numeros: number[];
  /** Total de bolas do evento (define o tamanho das bolas, que não muda durante a rodada). */
  total: number;
  /** Do começo do giro até a bola grande aparecer. Nulo: gira devagar, sem parar. */
  sorteio: SorteioNoGlobo | null;
  /** Alguém está segurando a tecla de sortear: gira cada vez mais rápido, até pegar fogo. Sem isto, não há embalo na tela. */
  embalando?: boolean;
  /** A cada quadro do embalo e do giro: as batidas das bolas e a velocidade da gaiola (para o som). Zero quando para. */
  aoGirar?: (choques: Choque[], velocidade: number) => void;
};

/*
 * O globo de bingo de arame, como os de verdade: gaiola esférica com uma boca em cada polo, eixo de lado com manivela,
 * dois suportes, base e o copinho onde cai a bola sorteada. A cena é 3D (unidades: raio da gaiola = 1,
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
const BASE = { x: 1.3, topo: -1.5, fundo: -1.62, z: 0.5 };
const CONCHA = { r: 0.2, alto: 0.13 };
const BOCA = 0.15;
// Segundos desde que a gaiola parou: a portinhola abre e a bola rola até o buraco, cai, quica no copinho e sossega.
const SAIDA = { ate: 0.2, queda: 0.3, quique: 0.26 };
const CAIU = SAIDA.ate + SAIDA.queda + SAIDA.quique; // cabe em QUEDA_MS
/** Em que parte do giro a bola que vai sair recebe o número sorteado: com tudo rolando, ninguém vê a troca. */
const MOMENTO_TROCA = 0.45;
const ADESIVO = 0.66; // raio do número impresso, em raios da bola
/** Rápido, os arames da frente deixam rastro, cada vez mais comprido entre estas duas velocidades (rad/s). */
const RASTRO = { de: 4, ate: 8, fica: 0.62 };
/** Quanto as camadas do fogo passam de cada lado do globo (em lados do globo). Igual ao CSS de .globo-fogo. */
const SOBRA_FOGO = 0.25;
/** Pixels do fogo por pixel do globo. Ele é todo macio: um terço não se nota, e computador fraco aguenta. */
const NITIDEZ_FOGO = 1 / 3;

const COR = {
  azul: '#312783',
  tinta: '#1f1960',
  vermelho: '#e30613',
  vermelhoEscuro: '#b0040e',
  arameSombra: 'rgba(16, 12, 58, 0.55)',
  arameFundo: 'rgba(206, 212, 234, 0.26)',
  cromo: '#d9deea',
  cromoEscuro: '#8e96b0',
};

/** A bola que está saindo: de onde partiu, há quanto tempo e com que orientação. */
type Saida = { bola: Bola3D; desde: number };
type Giro = {
  plano: PlanoDeGiro;
  inicio: number;
  numero: number;
  passos: number;
  feitos: number;
  sorte: () => number;
  /** Índice, na lista de bolas, da que termina na boca (achado no ensaio). */
  daBoca: number;
  trocou: boolean;
};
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

/** Orientação em que o número da bola fica de frente para a câmera e de pé (quatérnio da inversa da câmera). */
const DE_FRENTE = (() => {
  // Colunas da matriz: direita, cima e frente da câmera, em coordenadas da cena.
  const [ax, , az] = [cosY, 0, senY];
  const [bx, by, bz] = [senY * senP, cosP, -cosY * senP];
  const [cx, cy, cz] = [-senY * cosP, senP, cosY * cosP];
  const w = Math.sqrt(1 + ax + by + cz) / 2;
  return { x: (bz - cy) / (4 * w), y: (cx - az) / (4 * w), z: (0 - bx) / (4 * w), w };
})();

/** Pontos da gaiola parada: meridianos de uma boca à outra e os aros horizontais. */
const MALHA = (() => {
  const t0 = Math.asin(TAMPA); // os arames começam na borda da tampa, não no polo, e terminam na de baixo
  const meridianos: Vetor[][] = [];
  for (let k = 0; k < MERIDIANOS; k++) {
    const fi = (k * 2 * Math.PI) / MERIDIANOS;
    const arco: Vetor[] = [];
    for (let i = 0; i <= PASSOS_ARCO; i++) {
      const t = t0 + ((Math.PI - 2 * t0) * i) / PASSOS_ARCO;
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

/** Esfera branca sem número, desenhada uma vez e reaproveitada a cada quadro. */
function desenharEsfera(raioPx: number) {
  const tam = Math.ceil(raioPx * 2 + 2);
  const tela = document.createElement('canvas');
  tela.width = tela.height = tam;
  const c = tela.getContext('2d')!;
  const m = tam / 2;
  const g = c.createRadialGradient(m - raioPx * 0.3, m - raioPx * 0.42, raioPx * 0.05, m, m, raioPx);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.42, '#fbfaff');
  g.addColorStop(0.74, '#e6e2f2');
  g.addColorStop(1, '#a9a1cd');
  c.fillStyle = g;
  c.beginPath();
  c.arc(m, m, raioPx, 0, Math.PI * 2);
  c.fill();
  return tela;
}

/** De cabeça para baixo estes viram outro número; como nas bolas de verdade, levam um traço embaixo. */
const PRECISA_TRACO = /^(?=.*[69])[0689]+$/;

/** O número impresso na bola: aro vermelho e algarismos. É colado na esfera com a inclinação de cada momento. */
function desenharAdesivo(n: number, raioPx: number, fonte: string) {
  const tam = Math.ceil(raioPx * 2 + 2);
  const tela = document.createElement('canvas');
  tela.width = tela.height = tam;
  const c = tela.getContext('2d')!;
  const m = tam / 2;
  c.strokeStyle = COR.vermelho;
  c.lineWidth = raioPx * 0.13;
  c.beginPath();
  c.arc(m, m, raioPx * 0.93, 0, Math.PI * 2);
  c.stroke();
  c.fillStyle = COR.azul;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const texto = String(n);
  const corpo = raioPx * (texto.length > 2 ? 0.86 : 1.16);
  c.font = `800 ${corpo}px ${fonte}`;
  const traco = PRECISA_TRACO.test(texto);
  c.fillText(texto, m, m + corpo * (traco ? 0 : 0.06));
  if (traco) c.fillRect(m - corpo * 0.36, m + corpo * 0.46, corpo * 0.72, corpo * 0.09);
  return tela;
}

const suave = (t: number) => t * t * (3 - 2 * t);
/** Uma cor entre duas (vermelho, verde e azul). */
const misturar = (a: Vetor, b: Vetor, t: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(', ')})`;

export function Globo({ ref, numeros, total, sorteio, embalando, aoGirar }: Props) {
  const telaRef = useRef<HTMLCanvasElement>(null);
  const fogoAtrasRef = useRef<HTMLCanvasElement>(null);
  const fogoFrenteRef = useRef<HTMLCanvasElement>(null);
  const avisarGiro = useRef(aoGirar);
  avisarGiro.current = aoGirar;
  const sim = useRef({
    bolas: [] as Bola3D[],
    giro: null as Giro | null,
    saindo: null as Saida | null,
    r: raioDaBola(total),
    ang: 0,
    w: GIRO_PARADO,
    sobra: 0,
    embalando: false,
    fogo: semFogo(),
    menosMovimento: false,
    iniciado: false,
    /** Centro do copinho no canvas e tamanho da bola nele, em pixels CSS. */
    copinho: null as { x: number; y: number; tamanho: number } | null,
  });

  useImperativeHandle(
    ref,
    () => ({
      copinho: () => {
        const c = sim.current.copinho;
        const caixa = telaRef.current?.getBoundingClientRect();
        return c && caixa ? { x: caixa.left + c.x, y: caixa.top + c.y, tamanho: c.tamanho } : null;
      },
    }),
    [],
  );

  // Sincroniza as bolas da simulação com os números que ainda estão no globo.
  useEffect(() => {
    const s = sim.current;
    const r = raioDaBola(total);
    const saindo = s.giro?.numero ?? s.saindo?.bola.n;
    const dentro = new Set(s.bolas.map((b) => b.n));
    const novos = numeros.filter((n) => !dentro.has(n) && n !== saindo);

    // Primeira vez, outro tamanho de bola ou rodada nova: monta a pilha do zero, já assentada.
    if (!s.iniciado || r !== s.r || novos.length > 3) {
      s.iniciado = true;
      s.r = r;
      s.bolas = empilhar(numeros, r);
      assentar(s.bolas, r, 1.5);
      s.giro = null;
      s.saindo = null;
      return;
    }
    const presentes = new Set(numeros);
    const ficam = s.bolas.filter((b) => presentes.has(b.n) || b.n === s.giro?.numero);
    // O ensaio do giro vale para a lista inteira de bolas: se ela mudou, o globo escolhe a da boca na hora.
    if (s.giro && (ficam.length !== s.bolas.length || novos.length)) s.giro.daBoca = -1;
    s.bolas = ficam;
    for (const n of novos) s.bolas.push(novaBola(n, (Math.random() - 0.5) * 0.3, 0.4, (Math.random() - 0.5) * 0.3));
  }, [numeros, total]);

  useEffect(() => {
    sim.current.embalando = !!embalando;
  }, [embalando]);

  // Começo e fim de um sorteio.
  useEffect(() => {
    const s = sim.current;
    if (!sorteio) {
      // A bola grande assumiu: o copinho esvazia e a gaiola volta a girar devagar.
      if (s.giro) s.bolas = s.bolas.filter((b) => b.n !== s.giro!.numero);
      s.giro = null;
      s.saindo = null;
      return;
    }
    const plano = planejarGiro(sorteio.giroMs / 1000, s.ang, s.w, GIRO[sorteio.velocidade]);
    const semente = Math.floor(Math.random() * 2 ** 32);
    s.giro = {
      plano,
      inicio: sorteio.inicio,
      numero: sorteio.numero,
      passos: passosDoGiro(plano),
      feitos: 0,
      sorte: sorteCom(semente),
      daBoca: s.menosMovimento ? -1 : ensaiarGiro(s.bolas, s.r, plano, semente),
      trocou: false,
    };
    s.saindo = null;
  }, [sorteio]);

  useEffect(() => {
    const tela = telaRef.current;
    const c = tela?.getContext('2d');
    const camadas = [fogoAtrasRef.current, fogoFrenteRef.current].flatMap((x) => x?.getContext('2d') ?? []);
    if (!tela || !c || camadas.length < 2) return;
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
    let esfera: HTMLCanvasElement | null = null;
    let moldeR = 0;
    const adesivos = new Map<number, HTMLCanvasElement>();
    let fonte = 'sans-serif';
    const medir = () => {
      // Numa TV 4K o canvas não passa de 1400 px: a diferença não se vê de longe e o desenho continua leve.
      const dpr = Math.min(window.devicePixelRatio || 1, 2, 1400 / Math.max(tela.clientWidth, 1));
      lado = Math.round(tela.clientWidth * dpr);
      tela.width = tela.height = lado;
      for (const { canvas } of camadas) canvas.width = canvas.height = Math.round(lado * (1 + 2 * SOBRA_FOGO) * NITIDEZ_FOGO);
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
      const p = projetar(0, BASE.topo + 0.025 + s.r, 0);
      s.copinho = { x: (ox + p.x * escala) / dpr, y: (oy + p.y * escala) / dpr, tamanho: (2 * s.r * escala * p.f) / dpr };
    };
    medir();
    // Os números são desenhados uma vez: se a fonte chegar depois, refaz.
    void document.fonts?.load(`800 20px ${fonte}`).then(() => adesivos.clear());
    const obs = new ResizeObserver(medir);
    obs.observe(tela);

    // Utilitários de desenho, em pixels do canvas.
    const tela2 = (p: Ponto) => [ox + p.x * escala, oy + p.y * escala] as const;
    const linha = (pts: Ponto[], em = c) =>
      pts.forEach((p, i) => {
        const [x, y] = tela2(p);
        if (i === 0) em.moveTo(x, y);
        else em.lineTo(x, y);
      });
    const poligono = (pts: Ponto[], cor: string | CanvasGradient) => {
      c.fillStyle = cor;
      c.beginPath();
      linha(pts);
      c.closePath();
      c.fill();
    };
    const tracar = (grupos: Ponto[][], cor: string | CanvasGradient, largura: number, em = c) => {
      em.strokeStyle = cor;
      em.lineWidth = largura;
      em.beginPath();
      for (const g of grupos) linha(g, em);
      em.stroke();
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

    /** Dá o número sorteado à bola de índice `i`; a que estava com ele fica com o número dela. */
    const trocarNumero = (giro: Giro, i: number) => {
      giro.trocou = true;
      const destino = s.bolas[i];
      const atual = s.bolas.find((b) => b.n === giro.numero);
      if (!destino || !atual || destino === atual) return;
      [destino.n, atual.n] = [atual.n, destino.n];
    };

    let ultimo = performance.now();
    let quadro = 0;
    let girava = false;
    let ardia = false;
    const telaRastro = document.createElement('canvas');
    const cRastro = telaRastro.getContext('2d')!;
    telaRastro.width = telaRastro.height = 1;
    const desenhar = (agora: number) => {
      quadro = requestAnimationFrame(desenhar);
      // A física não dá saltos grandes; o embalo e o fogo seguem o relógio, mesmo se o computador engasgar.
      const passou = Math.min((agora - ultimo) / 1000, 1 / 4);
      const dt = Math.min(passou, 1 / 20);
      ultimo = agora;
      if (!lado) return;

      const giro = s.giro;
      if (giro) {
        // Giro do sorteio: passos fixos até o instante de agora, para repetir o ensaio.
        const ate = Math.min(giro.passos, Math.floor((agora - giro.inicio) / 1000 / PASSO));
        if (s.menosMovimento) giro.feitos = ate;
        const choques: Choque[] = [];
        for (; giro.feitos < ate; giro.feitos++) {
          if (!giro.trocou && giro.feitos >= giro.passos * MOMENTO_TROCA) trocarNumero(giro, giro.daBoca);
          passo(s.bolas, s.r, giro.plano.em(giro.feitos * PASSO).w, PASSO, giro.sorte, choques);
        }
        if (!s.menosMovimento) ({ ang: s.ang, w: s.w } = giro.plano.em(Math.max(0, (agora - giro.inicio) / 1000)));
        girava = true;
        avisarGiro.current?.(choques, s.menosMovimento ? 0 : s.w);
        if (giro.feitos >= giro.passos) {
          const daBoca = naBoca(s.bolas, s.r);
          if (daBoca && daBoca.n !== giro.numero) trocarNumero(giro, s.bolas.indexOf(daBoca));
          const bola = s.bolas.find((b) => b.n === giro.numero);
          if (bola) {
            s.bolas = s.bolas.filter((b) => b !== bola);
            s.saindo = { bola, desde: giro.inicio + giro.plano.duracao * 1000 };
          }
          s.giro = null;
          s.w = 0;
          s.sobra = 0;
        }
      } else {
        // Entre os sorteios a gaiola gira devagar, sem parar; enquanto a bola cai, ela espera parada. Com a tecla de
        // sortear segurada, ganha cada vez mais embalo.
        const alvo = s.menosMovimento || s.saindo ? 0 : s.embalando ? GIRO_EMBALO : GIRO_PARADO;
        if (s.saindo) s.w = 0;
        else if (alvo === GIRO_EMBALO) s.w = Math.min(alvo, s.w + ACELERACAO_EMBALO * passou);
        else s.w += (alvo - s.w) * (1 - Math.exp(-ACELERACAO * dt));
        // Devagar, ela é silenciosa.
        const soa = s.w > GIRO_PARADO * 1.2;
        const choques: Choque[] = [];
        s.sobra += dt;
        while (s.sobra >= PASSO) {
          s.sobra -= PASSO;
          s.ang += s.w * PASSO;
          passo(s.bolas, s.r, s.w, PASSO, Math.random, soa ? choques : undefined);
        }
        if (soa || girava) avisarGiro.current?.(choques, soa ? s.w : 0);
        girava = soa;
      }

      avancarFogo(s.fogo, s.embalando && !giro && s.w >= GIRO_EMBALO, passou);
      const brasa = forcaDoFogo(s.fogo);

      const cosA = Math.cos(s.ang);
      const senA = Math.sin(s.ang);
      /** Ponto da gaiola (nas coordenadas dela) girado junto com a manivela. */
      const daGaiola = (x: number, y: number, z: number) => projetar(x, y * cosA - z * senA, y * senA + z * cosA);
      const rPx = s.r * escala;
      if (!esfera || Math.abs(moldeR - rPx) > 0.5) {
        esfera = desenharEsfera(rPx * 1.2);
        adesivos.clear();
        moldeR = rPx;
      }
      c.clearRect(0, 0, lado, lado);
      c.lineCap = 'round';
      c.lineJoin = 'round';

      // Fumaça e fogo, em canvas próprios e maiores que o do globo: um atrás dele, outro na frente.
      const arde = s.fogo.particulas.length > 0 || brasa > 0;
      if (arde || ardia) {
        const [centroX, centroY] = tela2(projetar(0, 0, 0)).map((v) => (v + lado * SOBRA_FOGO) * NITIDEZ_FOGO);
        camadas.forEach((camada, i) => {
          camada.clearRect(0, 0, camada.canvas.width, camada.canvas.height);
          desenharFogo(camada, s.fogo, i === 1, centroX, centroY, escala * NITIDEZ_FOGO);
        });
      }
      ardia = arde;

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

      /** Uma das bocas: a chapa no polo (`polo` +1 ou −1) com o aro da portinhola. */
      const boca = (polo: 1 | -1) => {
        const aro = (raio: number, y: number) =>
          Array.from({ length: 25 }, (_, i) => {
            const a = (i * 2 * Math.PI) / 24;
            return daGaiola(Math.cos(a) * raio, polo * y, Math.sin(a) * raio);
          });
        const borda = aro(TAMPA, Math.sqrt(1 - TAMPA * TAMPA));
        poligono(borda, COR.azul);
        poligono(aro(BOCA, 0.995), COR.tinta);
        tracar([borda], COR.cromo, escala * 0.022);
        tracar([aro(BOCA, 0.995)], COR.cromoEscuro, escala * 0.014);
      };
      const polos = ([1, -1] as const).map((polo) => ({ polo, frente: naFrente(daGaiola(0, polo, 0).z) }));

      // Arames de trás: finos e apagados.
      tracar(tras, COR.arameFundo, Math.max(1, escala * 0.011));
      tracar(trasGrosso, COR.arameFundo, Math.max(1, escala * 0.024));
      for (const p of polos) if (!p.frente) boca(p.polo);

      // Bolas, da mais longe para a mais perto. A que sai rola até a boca, cai e quica no copinho.
      const lim = PAREDE - s.r;
      const repouso = BASE.topo + 0.025 + s.r;
      const dentro = s.bolas.map((bola) => ({ bola, p: projetar(bola.x, bola.y, bola.z) }));
      let fora: (typeof dentro)[number] | null = null;
      let abertura = 0; // da portinhola, de 0 a 1
      if (s.saindo) {
        const { bola, desde } = s.saindo;
        const t = s.menosMovimento ? CAIU : Math.min((agora - desde) / 1000, QUEDA_MS / 1000);
        abertura = Math.min(suave(Math.min(1, t / 0.14)), 1 - suave(Math.max(0, Math.min(1, (t - 0.62) / 0.2))));
        let pos: Vetor;
        if (t < SAIDA.ate) {
          const e = suave(t / SAIDA.ate);
          pos = [bola.x * (1 - e), bola.y + (-lim - bola.y) * e, bola.z * (1 - e)];
        } else if (t < SAIDA.ate + SAIDA.queda) {
          const u = (t - SAIDA.ate) / SAIDA.queda;
          pos = [0, -lim + (repouso + lim) * u * u, 0];
        } else {
          const u = Math.min(1, (t - SAIDA.ate - SAIDA.queda) / SAIDA.quique);
          pos = [0, repouso + s.r * 0.75 * Math.sin(Math.PI * u) * (1 - u), 0];
        }
        // Na queda ela vira e termina com o número de frente para o público.
        const e = suave(Math.min(1, t / (SAIDA.ate + SAIDA.queda + SAIDA.quique * 0.5)));
        // O número está impresso dos dois lados da bola: usa o que estiver mais perto de ficar de frente.
        const costas = { x: -DE_FRENTE.z, y: DE_FRENTE.w, z: DE_FRENTE.x, w: -DE_FRENTE.y };
        const com = (q: typeof DE_FRENTE) => bola.qx * q.x + bola.qy * q.y + bola.qz * q.z + bola.qw * q.w;
        const alvo = Math.abs(com(DE_FRENTE)) >= Math.abs(com(costas)) ? DE_FRENTE : costas;
        const sinal = com(alvo) < 0 ? -1 : 1;
        const qx = bola.qx * (1 - e) + sinal * alvo.x * e;
        const qy = bola.qy * (1 - e) + sinal * alvo.y * e;
        const qz = bola.qz * (1 - e) + sinal * alvo.z * e;
        const qw = bola.qw * (1 - e) + sinal * alvo.w * e;
        const m = 1 / Math.hypot(qx, qy, qz, qw);
        const item = { bola: { ...bola, qx: qx * m, qy: qy * m, qz: qz * m, qw: qw * m }, p: projetar(...pos) };
        if (t < SAIDA.ate) dentro.push(item);
        else fora = item;
      }
      dentro.sort((a, b) => a.p.z - b.p.z);

      /** Cola o número na esfera: `d` é a direção em que ele aponta, `e` e `f` os eixos dele, tudo visto da câmera. */
      const colar = (n: number, x: number, y: number, raio: number, d: Vetor, e: Vetor, f: Vetor) => {
        if (d[2] < 0.08) return; // do outro lado da bola
        let adesivo = adesivos.get(n);
        if (!adesivo) adesivos.set(n, (adesivo = desenharAdesivo(n, rPx * 1.2 * ADESIVO, fonte)));
        const fundo = Math.sqrt(1 - ADESIVO * ADESIVO) * raio;
        const k = (raio * ADESIVO * 2) / (adesivo.width - 2);
        c.globalAlpha = Math.min(1, (d[2] - 0.08) / 0.2);
        c.setTransform(e[0] * k, -e[1] * k, -f[0] * k, f[1] * k, x + d[0] * fundo, y - d[1] * fundo);
        c.drawImage(adesivo, -adesivo.width / 2, -adesivo.height / 2);
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.globalAlpha = 1;
      };
      /** Direção da cena vista da câmera (sem perspectiva, que numa bola não se nota). */
      const daCamera = (x: number, y: number, z: number): Vetor => {
        const z1 = -x * senY + z * cosY;
        return [x * cosY + z * senY, y * cosP - z1 * senP, y * senP + z1 * cosP];
      };
      const desenharBola = ({ bola: b, p }: (typeof dentro)[number]) => {
        const [x, y] = tela2(p);
        const raio = rPx * p.f;
        const l = (esfera!.width * raio) / (rPx * 1.2);
        c.drawImage(esfera!, x - l / 2, y - l / 2, l, l);
        if (raio > 4) {
          const { qx, qy, qz, qw } = b;
          const e = daCamera(1 - 2 * (qy * qy + qz * qz), 2 * (qx * qy + qz * qw), 2 * (qx * qz - qy * qw));
          const f = daCamera(2 * (qx * qy - qz * qw), 1 - 2 * (qx * qx + qz * qz), 2 * (qy * qz + qx * qw));
          const d = daCamera(2 * (qx * qz + qy * qw), 2 * (qy * qz - qx * qw), 1 - 2 * (qx * qx + qy * qy));
          colar(b.n, x, y, raio, d, e, f);
          colar(b.n, x, y, raio, [-d[0], -d[1], -d[2]], [-e[0], -e[1], -e[2]], f);
        }
        // As do fundo da gaiola ficam um pouco mais escuras.
        const escuro = Math.min(0.36, Math.max(0, (0.6 - p.z) * 0.21));
        if (escuro > 0.01) {
          c.fillStyle = `rgba(24, 18, 80, ${escuro})`;
          c.beginPath();
          c.arc(x, y, raio, 0, Math.PI * 2);
          c.fill();
        }
      };
      dentro.forEach(desenharBola);

      // Arames da frente, por cima das bolas: contorno escuro e brilho de metal, mais claro em cima.
      const brilho = c.createLinearGradient(0, oy - escala, 0, oy + escala);
      // Em chamas, o metal fica em brasa.
      brilho.addColorStop(0, misturar([255, 255, 255], [255, 214, 120], brasa));
      brilho.addColorStop(0.55, misturar([238, 241, 248], [255, 150, 40], brasa));
      brilho.addColorStop(1, misturar([169, 177, 202], [226, 66, 12], brasa));
      const rapido = Math.max(0, Math.min(1, (s.w - RASTRO.de) / (RASTRO.ate - RASTRO.de)));
      if (rapido > 0) {
        // O rastro é o que os últimos quadros deixaram, apagando aos poucos: custa quase nada, por mais rápido que gire.
        if (telaRastro.width !== lado) telaRastro.width = telaRastro.height = lado;
        cRastro.globalCompositeOperation = 'destination-out';
        cRastro.fillStyle = `rgba(0, 0, 0, ${1 - RASTRO.fica * rapido})`;
        cRastro.fillRect(0, 0, lado, lado);
        cRastro.globalCompositeOperation = 'source-over';
        cRastro.lineCap = cRastro.lineJoin = 'round';
        tracar(frente, brilho, Math.max(1, escala * 0.014), cRastro);
        tracar(frenteGrosso, brilho, escala * 0.03, cRastro);
        c.drawImage(telaRastro, 0, 0);
      } else {
        if (telaRastro.width > 1) telaRastro.width = telaRastro.height = 1;
        tracar(frente, COR.arameSombra, escala * 0.027);
        tracar(frenteGrosso, COR.arameSombra, escala * 0.045);
        tracar(frente, brilho, Math.max(1, escala * 0.014));
        tracar(frenteGrosso, brilho, escala * 0.03);
      }
      for (const p of polos) if (p.frente) boca(p.polo);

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
      // A portinhola, pendurada na dobradiça enquanto a bola passa.
      if (abertura > 0.02) {
        const a = (abertura * Math.PI) / 2;
        const [px, py] = [-BOCA + 2 * BOCA * Math.cos(a), -0.995 - 2 * BOCA * Math.sin(a)];
        const chapa = [projetar(-BOCA, -0.995, -0.1), projetar(px, py, -0.1), projetar(px, py, 0.1), projetar(-BOCA, -0.995, 0.1)];
        poligono(chapa, COR.cromoEscuro);
        tracar([[...chapa, chapa[0]]], COR.cromo, Math.max(1, escala * 0.012));
      }
      if (fora) desenharBola(fora);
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
      if (girava) avisarGiro.current?.([], 0);
      obs.disconnect();
      consulta.removeEventListener('change', aoMudarMovimento);
    };
  }, []);

  return (
    <div className="relative">
      <canvas ref={fogoAtrasRef} className="globo-fogo" hidden={embalando === undefined} aria-hidden />
      <canvas
        ref={telaRef}
        className="relative block aspect-square w-full"
        role="img"
        aria-label={`Globo de bingo com ${numeros.length} de ${total} bolas`}
      />
      <canvas ref={fogoFrenteRef} className="globo-fogo" hidden={embalando === undefined} aria-hidden />
    </div>
  );
}
