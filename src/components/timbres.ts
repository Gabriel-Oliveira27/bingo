/**
 * Os sons do bingo, feitos na hora com Web Audio (sem arquivos de áudio). Aqui ficam os timbres e o que cada momento
 * toca; `sons.ts` liga isto ao navegador. Cada função recebe a mesa e o instante em que o som começa.
 *
 * As batidas são síntese modal: um objeto batido soa como a soma de algumas frequências próprias, cada uma sumindo no
 * seu tempo. Plástico some em milésimos, arame canta um pouco, sino demora.
 */

import { CHOQUE_MINIMO, type Choque } from './globo-fisica';

/** Frequência (Hz), tempo para sumir (s) e volume de cada modo. */
type Modo = [freq: number, queda: number, volume: number];
type Timbre = 'bola' | 'arame' | 'copinho' | 'guizo' | 'trinco' | 'papelao' | 'prato' | 'ar' | 'carta' | 'neve' | 'vidro';

/** Os timbres são fabricados no primeiro uso: o celular, que só toca o BINGO, não paga pelo globo. */
export type Mesa = { c: BaseAudioContext; volume: GainNode; seco: GainNode; eco: GainNode; amostras: Partial<Record<Timbre, AudioBuffer[]>> };

const TAU = 2 * Math.PI;
const sorteio = (de: number, ate: number) => de + Math.random() * (ate - de);
const varios = <T>(n: number, um: () => T) => Array.from({ length: n }, um);

/* ─────────────── Mesa de som ─────────────── */

/** O corpo da batida: a soma dos modos, cada um num ressonador (duas contas por amostra, sem seno). */
function somarModos(d: Float32Array, taxa: number, modos: Modo[], desde = 0, volume = 1) {
  const i0 = Math.round(desde * taxa);
  for (const [f, queda, v] of modos) {
    const r = Math.exp(-1 / (queda * taxa));
    const a = 2 * r * Math.cos((TAU * f) / taxa);
    const b = r * r;
    let y1 = v * volume * r * Math.sin((TAU * f) / taxa);
    let y2 = 0;
    // Depois de 9 vezes o tempo de queda não sobra nada que se ouça.
    const fim = Math.min(d.length, i0 + Math.ceil(queda * 9 * taxa));
    for (let i = i0 + 1; i < fim; i++) {
      d[i] += y1;
      const y = a * y1 - b * y2;
      y2 = y1;
      y1 = y;
    }
  }
}

/** Chiado que some em `queda` segundos. `brilho` de 0 a 1: quanto de agudo passa. `sobe`: tempo do ataque. */
function somarChiado(d: Float32Array, taxa: number, brilho: number, queda: number, volume: number, sobe = 0) {
  let y = 0;
  for (let i = 0; i < d.length; i++) {
    const t = i / taxa;
    y += brilho * (Math.random() * 2 - 1 - y);
    d[i] += volume * y * Math.exp(-t / queda) * (sobe ? Math.min(1, t / sobe) : 1);
  }
}

function fabricar(c: BaseAudioContext, segundos: number, fazer: (d: Float32Array, taxa: number) => void) {
  const buf = c.createBuffer(1, Math.ceil(c.sampleRate * segundos), c.sampleRate);
  const d = buf.getChannelData(0);
  fazer(d, c.sampleRate);
  let maior = 0;
  for (const v of d) maior = Math.max(maior, Math.abs(v));
  // Todas com o mesmo pico, e o fim em zero para não estalar.
  const fim = Math.ceil(c.sampleRate * 0.004);
  for (let i = 0; i < d.length; i++) d[i] *= Math.min(1, (d.length - 1 - i) / fim) / (maior || 1);
  return buf;
}

/** Cada timbre em algumas versões um pouco diferentes: duas batidas nunca soam iguais. */
const RECEITAS = {
  // Bola oca de plástico batendo em outra: um "clac" curto.
  bola: (c: BaseAudioContext) =>
    varios(6, () =>
      fabricar(c, 0.12, (d, taxa) => {
        const f = sorteio(1080, 1420);
        somarModos(d, taxa, [[f, 0.015, 1], [f * 2.31, 0.009, 0.55], [f * 3.87, 0.005, 0.3], [f * 0.52, 0.02, 0.35]]);
        somarChiado(d, taxa, 0.7, 0.0012, 0.8);
      }),
    ),
  // A mesma bola no arame da gaiola: o arame responde com um tinido.
  arame: (c: BaseAudioContext) =>
    varios(6, () =>
      fabricar(c, 0.4, (d, taxa) => {
        const f = sorteio(1000, 1300);
        const a = sorteio(0.92, 1.1);
        somarModos(d, taxa, [[f, 0.012, 0.9], [f * 2.4, 0.007, 0.4]]);
        somarModos(d, taxa, [[2350 * a, 0.07, 0.16], [3790 * a, 0.055, 0.13], [5480 * a, 0.04, 0.09], [7720 * a, 0.025, 0.05]]);
        somarChiado(d, taxa, 0.8, 0.001, 0.6);
      }),
    ),
  copinho: (c: BaseAudioContext) =>
    varios(3, () =>
      fabricar(c, 0.4, (d, taxa) => {
        const f = sorteio(385, 410);
        somarModos(d, taxa, [[f, 0.06, 1], [f * 1.98, 0.04, 0.6], [f * 3.36, 0.022, 0.4], [f * 5.4, 0.01, 0.25]]);
        somarChiado(d, taxa, 0.35, 0.003, 1.2);
      }),
    ),
  // Guizo de trenó: várias bolinhas de metal quase juntas.
  guizo: (c: BaseAudioContext) =>
    varios(5, () =>
      fabricar(c, 0.5, (d, taxa) => {
        const modos = varios(12, (): Modo => [sorteio(4200, 10500), sorteio(0.03, 0.11), sorteio(0.3, 1)]);
        [0, sorteio(0.012, 0.022), sorteio(0.035, 0.055)].forEach((quando, i) => somarModos(d, taxa, modos, quando, 1 - i * 0.3));
      }),
    ),
  trinco: (c: BaseAudioContext) =>
    varios(2, () =>
      fabricar(c, 0.2, (d, taxa) => somarModos(d, taxa, [[1650, 0.012, 1], [3120 * sorteio(0.98, 1.02), 0.018, 0.6], [5230, 0.026, 0.4]])),
    ),
  papelao: (c: BaseAudioContext) =>
    varios(3, () =>
      fabricar(c, 0.35, (d, taxa) => {
        somarChiado(d, taxa, 0.05, 0.045, 1);
        somarModos(d, taxa, [[96, 0.07, 0.12], [171, 0.04, 0.07]]);
      }),
    ),
  prato: (c: BaseAudioContext) =>
    varios(1, () =>
      fabricar(c, 2.2, (d, taxa) => {
        somarChiado(d, taxa, 1, 0.42, 0.6, 0.004);
        // Tira o grave do chiado: prato é só brilho.
        let y = 0;
        for (let i = 0; i < d.length; i++) {
          y += 0.45 * (d[i] - y);
          d[i] -= y;
        }
        somarModos(d, taxa, varios(24, (): Modo => [sorteio(2600, 11000), sorteio(0.2, 0.6), sorteio(0.02, 0.06)]));
      }),
    ),
  // Uma carta que desliza e bate na mesa: quase só o estalo do papel.
  carta: (c: BaseAudioContext) =>
    varios(4, () =>
      fabricar(c, 0.12, (d, taxa) => {
        somarChiado(d, taxa, 0.5, 0.018, 0.6, 0.012);
        somarModos(d, taxa, [[sorteio(380, 460), 0.008, 0.5], [sorteio(1500, 1900), 0.004, 0.3]], 0.016);
      }),
    ),
  // Neve pisada: vários grãos que cedem um atrás do outro.
  neve: (c: BaseAudioContext) =>
    varios(5, () =>
      fabricar(c, 0.16, (d, taxa) => {
        for (let i = 0; i < 26; i++) somarModos(d, taxa, [[sorteio(900, 3600), 0.0025, sorteio(0.2, 1)]], Math.random() ** 1.4 * 0.11);
        somarChiado(d, taxa, 0.12, 0.035, 0.9, 0.01);
      }),
    ),
  // Enfeite de vidro fino quebrando: o estouro e os cacos que caem depois.
  vidro: (c: BaseAudioContext) =>
    varios(3, () =>
      fabricar(c, 0.9, (d, taxa) => {
        somarChiado(d, taxa, 0.9, 0.006, 1);
        somarModos(d, taxa, varios(14, (): Modo => [sorteio(2400, 9800), sorteio(0.03, 0.12), sorteio(0.1, 0.4)]));
        for (let i = 0; i < 16; i++) somarModos(d, taxa, [[sorteio(3800, 11500), sorteio(0.012, 0.05), sorteio(0.06, 0.28)]], 0.05 + Math.random() ** 1.6 * 0.6);
      }),
    ),
  // Ar em movimento, para o zunido da gaiola e o voo da bola.
  ar: (c: BaseAudioContext) => varios(1, () => fabricar(c, 2, (d, taxa) => somarChiado(d, taxa, 0.25, 1e6, 1))),
};

/** Eco de um salão: chiado que some em pouco mais de um segundo, perdendo brilho, diferente em cada ouvido. */
function salao(c: BaseAudioContext) {
  const n = Math.ceil(c.sampleRate * 1.5);
  const buf = c.createBuffer(2, n, c.sampleRate);
  for (let canal = 0; canal < 2; canal++) {
    const d = buf.getChannelData(canal);
    let y = 0;
    for (let i = 0; i < n; i++) {
      const t = i / c.sampleRate;
      y += (0.65 * Math.exp(-t * 1.6) + 0.06) * (Math.random() * 2 - 1 - y);
      d[i] = y * Math.exp(-t / 0.26) * Math.min(1, t / 0.012);
    }
  }
  return buf;
}

export function montarMesa(c: BaseAudioContext): Mesa {
  const soma = c.createGain();
  soma.gain.value = 0.85;
  // Segura os picos quando tudo soa junto (o BINGO no meio da narração), sem distorcer.
  const limite = c.createDynamicsCompressor();
  limite.threshold.value = -9;
  limite.knee.value = 8;
  limite.ratio.value = 10;
  limite.attack.value = 0.003;
  limite.release.value = 0.18;
  // O volume escolhido pela pessoa vem por último: muda a altura sem mudar o som.
  const volume = c.createGain();
  soma.connect(limite).connect(volume).connect(c.destination);

  const seco = c.createGain();
  seco.connect(soma);
  const eco = c.createGain();
  const sala = c.createConvolver();
  sala.buffer = salao(c);
  eco.connect(sala).connect(soma);
  return { c, volume, seco, eco, amostras: {} };
}

function amostra(m: Mesa, qual: Timbre) {
  const versoes = (m.amostras[qual] ??= RECEITAS[qual](m.c));
  return versoes[Math.floor(Math.random() * versoes.length)];
}

export type Cena = 'globo' | 'presente' | 'campo-minado' | 'paciencia' | 'casa-cheia';

/** Fabrica antes os timbres de uma cena, para o primeiro som dela não engasgar a animação. */
export function aquecer(m: Mesa, cena: Cena) {
  const timbres: Record<Cena, Timbre[]> = {
    globo: ['bola', 'arame', 'copinho', 'trinco', 'ar'],
    presente: ['papelao', 'guizo', 'prato', 'ar'],
    'campo-minado': ['neve', 'vidro', 'trinco', 'guizo'],
    paciencia: ['carta', 'trinco', 'guizo'],
    'casa-cheia': ['papelao', 'copinho', 'trinco', 'ar', 'guizo'],
  };
  for (const qual of timbres[cena]) amostra(m, qual);
}

type Jeito = { volume?: number; /** 1 = tom original. */ tom?: number; /** −1 esquerda, 1 direita. */ lado?: number; eco?: number };

/** Para onde o som vai: volume, lado e quanto dele passa pelo eco. */
function saida(m: Mesa, { volume = 1, lado = 0, eco = 0.15 }: Jeito) {
  const g = m.c.createGain();
  g.gain.value = volume;
  let fim: AudioNode = g;
  if (lado && m.c.createStereoPanner) {
    const p = m.c.createStereoPanner();
    p.pan.value = lado;
    fim = g.connect(p);
  }
  fim.connect(m.seco);
  if (eco > 0) {
    const e = m.c.createGain();
    e.gain.value = eco;
    fim.connect(e).connect(m.eco);
  }
  return g;
}

function tocar(m: Mesa, t: number, qual: Timbre, jeito: Jeito = {}) {
  const s = m.c.createBufferSource();
  s.buffer = amostra(m, qual);
  s.playbackRate.value = jeito.tom ?? 1;
  s.connect(saida(m, jeito));
  s.start(t);
}

/* ─────────────── Instrumentos ─────────────── */

/** Nota pelo nome: "C5", "F#4". */
export function hz(nota: string) {
  const [, letra, sustenido, oitava] = /^([A-G])(#?)(\d)$/.exec(nota)!;
  const semitom = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[letra]! + (sustenido ? 1 : 0);
  return 440 * 2 ** ((semitom - 9) / 12 + (Number(oitava) - 4));
}

/** Sino pequeno de metal, como o de um carrilhão de orquestra. */
function sino(m: Mesa, t: number, nota: string, volume: number, dura = 1.3, lado = 0) {
  const f = hz(nota);
  const para = saida(m, { volume, lado, eco: 0.4 });
  for (const [razao, v, q] of [
    [1, 1, 1],
    [2.756, 0.38, 0.4],
    [5.404, 0.14, 0.18],
  ]) {
    if (f * razao > 15000) continue;
    const o = m.c.createOscillator();
    o.frequency.value = f * razao;
    const g = m.c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0006, t + dura * q);
    o.connect(g).connect(para);
    o.start(t);
    o.stop(t + dura * q + 0.02);
  }
  tocar(m, t, 'trinco', { volume: volume * 0.12, tom: 1.8, lado, eco: 0 });
}

/** Naipe de metais: três ondas quase afinadas, e o brilho que abre no ataque. */
function metais(m: Mesa, t: number, notas: string[], dura: number, volume: number) {
  const brilho = m.c.createBiquadFilter();
  brilho.type = 'lowpass';
  brilho.Q.value = 0.8;
  brilho.frequency.setValueAtTime(500, t);
  brilho.frequency.linearRampToValueAtTime(3400, t + 0.05);
  brilho.frequency.setTargetAtTime(1900, t + 0.06, 0.12);
  const env = m.c.createGain();
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(1, t + 0.028);
  env.gain.setTargetAtTime(0.75, t + 0.04, 0.1);
  env.gain.setTargetAtTime(0, t + dura * 0.86, 0.045);
  brilho.connect(env).connect(saida(m, { volume: volume / Math.sqrt(notas.length), eco: 0.3 }));
  for (const nota of notas)
    for (const desafino of [-7, 0, 6]) {
      const o = m.c.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = hz(nota);
      o.detune.value = desafino;
      const g = m.c.createGain();
      g.gain.value = 0.34;
      o.connect(g).connect(brilho);
      o.start(t);
      o.stop(t + dura + 0.3);
    }
}

function baixo(m: Mesa, t: number, nota: string, dura: number, volume: number) {
  const env = m.c.createGain();
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(1, t + 0.012);
  env.gain.exponentialRampToValueAtTime(0.001, t + dura);
  env.connect(saida(m, { volume, eco: 0.08 }));
  for (const [tipo, mult, v] of [
    ['triangle', 1, 0.8],
    ['sine', 2, 0.25],
  ] as const) {
    const o = m.c.createOscillator();
    o.type = tipo;
    o.frequency.value = hz(nota) * mult;
    const g = m.c.createGain();
    g.gain.value = v;
    o.connect(g).connect(env);
    o.start(t);
    o.stop(t + dura + 0.02);
  }
}

/** Batida grave: tímpano na música, peso na caixa que cai. */
function grave(m: Mesa, t: number, de: number, ate: number, dura: number, volume: number) {
  const o = m.c.createOscillator();
  o.frequency.setValueAtTime(de, t);
  o.frequency.exponentialRampToValueAtTime(ate, t + dura * 0.35);
  const g = m.c.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(1, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.001, t + dura);
  o.connect(g).connect(saida(m, { volume, eco: 0.25 }));
  o.start(t);
  o.stop(t + dura + 0.02);
}

/** Um sopro de ar que passa. */
function sopro(m: Mesa, t: number, dura: number, de: number, ate: number, volume: number) {
  const s = m.c.createBufferSource();
  s.buffer = amostra(m, 'ar');
  const f = m.c.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = 1.1;
  f.frequency.setValueAtTime(de, t);
  f.frequency.exponentialRampToValueAtTime(ate, t + dura);
  const g = m.c.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(1, t + dura * 0.45);
  g.gain.linearRampToValueAtTime(0, t + dura);
  s.connect(f).connect(g).connect(saida(m, { volume, eco: 0.2 }));
  s.start(t, sorteio(0, 1));
  s.stop(t + dura + 0.02);
}

const guizos = (m: Mesa, t: number, volume: number) => tocar(m, t, 'guizo', { volume, tom: sorteio(0.94, 1.06), lado: sorteio(-0.4, 0.4), eco: 0.2 });

/* ─────────────── O globo ─────────────── */

/** Quantas batidas cabem num quadro (1/60 s). Mais que isso vira chiado, em vez de bolas. */
const POR_QUADRO = 2;

/** As batidas de um quadro do giro: toca só as mais fortes, como o ouvido faz. */
export function batidas(m: Mesa, t: number, choques: Choque[]) {
  const fortes = choques.sort((a, b) => b.v - a.v).slice(0, POR_QUADRO);
  for (const { v, x, arame } of fortes) {
    const forca = Math.min(1, (v - CHOQUE_MINIMO * 0.9) / 4.5);
    // Batida forte soa também mais aguda.
    const tom = 0.82 + 0.3 * forca + sorteio(-0.07, 0.07);
    tocar(m, t + Math.random() * 0.015, arame ? 'arame' : 'bola', { volume: 0.5 * forca ** 1.5, tom, lado: x * 0.65, eco: 0.14 });
  }
}

/** O zunido da gaiola girando: um ar contínuo, que segue a velocidade dela. */
export function zunido(m: Mesa) {
  const s = m.c.createBufferSource();
  s.buffer = amostra(m, 'ar');
  s.loop = true;
  const f = m.c.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = 0.7;
  f.frequency.value = 200;
  const g = saida(m, { volume: 0, eco: 0.1 });
  s.connect(f).connect(g);
  s.start();
  return (velocidade: number) => {
    g.gain.setTargetAtTime(0.16 * Math.min(1, velocidade / 4) ** 1.5, m.c.currentTime, 0.05);
    f.frequency.setTargetAtTime(180 + 130 * velocidade, m.c.currentTime, 0.05);
  };
}

/** A portinhola destrava. */
export function portinhola(m: Mesa, t: number) {
  tocar(m, t, 'trinco', { volume: 0.22, eco: 0.2 });
  tocar(m, t + 0.045, 'trinco', { volume: 0.12, tom: 0.8, eco: 0.2 });
}

/** A bola cai no copinho e quica, cada vez mais baixo e mais junto. */
export function queda(m: Mesa, t: number) {
  for (const [quando, volume, tom] of [
    [0, 0.75, 1],
    [0.26, 0.3, 1.06],
    [0.36, 0.14, 1.1],
    [0.42, 0.06, 1.14],
  ]) {
    tocar(m, t + quando, 'copinho', { volume, tom, eco: 0.22 });
    tocar(m, t + quando, 'bola', { volume: volume * 0.45, tom: 0.9, eco: 0.1 });
  }
}

/** Cada letra do BINGO tem a sua nota: de ouvido, dá para saber a coluna. */
const NOTA_DA_LETRA = ['C6', 'D6', 'E6', 'G6', 'A6'];

/** A bola sobe do copinho, passa e para grande ao lado do globo. `letra`: 0 (B) a 4 (O). */
export function revelar(m: Mesa, t: number, letra: number) {
  sopro(m, t, 0.4, 350, 1500, 0.2);
  sino(m, t + 0.28, 'G5', 0.14, 0.6, -0.2);
  sino(m, t + 0.38, NOTA_DA_LETRA[letra] ?? 'C6', 0.28, 1.5);
}

/** A bola pousa no histórico. */
export function pouso(m: Mesa, t: number) {
  tocar(m, t, 'bola', { volume: 0.3, tom: 0.8, lado: -0.5 });
  tocar(m, t + 0.07, 'bola', { volume: 0.1, tom: 0.86, lado: -0.5 });
}

/* ─────────────── Músicas ─────────────── */

/** BINGO no telão: "Jingle Bells" (1857, domínio público) com metais, sinos, guizos e tímpano. */
export function vitoria(m: Mesa, t: number) {
  const tempo = 0.2;
  const em = (n: number) => t + n * tempo;
  const melodia: [string, number, string[]][] = [
    ['E', 1, ['C5', 'G4']],
    ['E', 1, ['C5', 'G4']],
    ['E', 2, ['C5', 'G4']],
    ['E', 1, ['C5', 'G4']],
    ['E', 1, ['C5', 'G4']],
    ['E', 2, ['C5', 'G4']],
    ['E', 1, ['C5', 'G4']],
    ['G', 1, ['D5', 'B4']],
    ['C', 1.5, ['A4', 'E4']],
    ['D', 0.5, ['B4', 'G4']],
  ];
  let n = 0;
  for (const [nota, dura, acorde] of melodia) {
    metais(m, em(n), [`${nota}5`, ...acorde], dura * tempo * 0.92, 0.34);
    sino(m, em(n), `${nota}6`, 0.15, 0.7, 0.25);
    n += dura;
  }
  ['C3', 'G2', 'C3', 'G2', 'C3', 'A2'].forEach((b, i) => baixo(m, em(i * 2), b, 0.36, 0.34));
  for (let i = 0; i < 12; i += 0.5) guizos(m, em(i), i % 1 ? 0.06 : 0.14);
  grave(m, t, 120, 88, 0.6, 0.6);
  tocar(m, t, 'prato', { volume: 0.12, eco: 0.2 });
  // Rufo curto e o acorde final, aberto.
  for (let i = 0; i < 6; i++) grave(m, em(11 + i / 6), 104, 92, 0.2, 0.12 + i * 0.05);
  metais(m, em(12), ['C4', 'G4', 'C5', 'E5', 'G5', 'C6'], 1.5, 0.5);
  baixo(m, em(12), 'C2', 1.6, 0.5);
  grave(m, em(12), 130, 65, 1.1, 0.8);
  tocar(m, em(12), 'prato', { volume: 0.34, eco: 0.3 });
  ['C6', 'E6', 'G6', 'C7', 'E7', 'C7', 'G6', 'C7'].forEach((s, i) => sino(m, em(12) + i * 0.1, s, 0.13, 1.1, i % 2 ? 0.45 : -0.45));
  for (let i = 0; i < 8; i++) guizos(m, em(12) + i * 0.1, 0.12 - i * 0.011);
}

/** Aviso de BINGO no celular e na central: curto, no mesmo tom da música do telão, para os dois soarem juntos. */
export function ganhou(m: Mesa, t: number) {
  ['G5', 'C6', 'E6', 'G6', 'C7'].forEach((s, i) => sino(m, t + i * 0.085, s, 0.24, 0.9, (i - 2) * 0.2));
  ['C6', 'E6', 'G6'].forEach((s) => sino(m, t + 0.55, s, 0.2, 1.7));
  [0, 0.17, 0.34, 0.55].forEach((d) => guizos(m, t + d, 0.12));
}

/* ─────────────── O presente ─────────────── */

/** Bolas soltas dentro da caixa: o mesmo plástico, abafado pelo papelão. */
function chocalho(m: Mesa, t: number, dura: number, quantas: number, volume: number) {
  const abafado = m.c.createBiquadFilter();
  abafado.type = 'lowpass';
  abafado.frequency.value = 1500;
  abafado.connect(saida(m, { volume, eco: 0.12 }));
  for (let i = 0; i < quantas; i++) {
    const s = m.c.createBufferSource();
    s.buffer = amostra(m, 'bola');
    s.playbackRate.value = sorteio(0.55, 0.85);
    const g = m.c.createGain();
    g.gain.value = sorteio(0.35, 1);
    s.connect(g).connect(abafado);
    s.start(t + Math.random() ** 1.3 * dura);
  }
}

/** A caixa pousa: peso, papelão e as bolas lá dentro. */
export function presenteChega(m: Mesa, t: number) {
  grave(m, t, 150, 62, 0.26, 0.6);
  tocar(m, t, 'papelao', { volume: 0.5 });
  chocalho(m, t + 0.015, 0.16, 7, 0.7);
  tocar(m, t + 0.2, 'papelao', { volume: 0.14, tom: 1.3 });
  guizos(m, t + 0.02, 0.1);
}

/** A caixa balança, cada vez mais forte. `golpes`: segundos de cada balanço. */
export function presenteBalanca(m: Mesa, t: number, golpes: number[]) {
  golpes.forEach((g, i) => {
    const forca = 0.55 + (0.45 * i) / Math.max(1, golpes.length - 1);
    chocalho(m, t + g, 0.1, 5 + i, 0.85 * forca);
    tocar(m, t + g, 'papelao', { volume: 0.22 * forca, tom: 1.15 });
  });
}

/** A tampa pula, as bolas saem voando e o evento aparece. */
export function presenteAbre(m: Mesa, t: number) {
  const pop = m.c.createOscillator();
  pop.frequency.setValueAtTime(210, t);
  pop.frequency.exponentialRampToValueAtTime(760, t + 0.07);
  const g = m.c.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(1, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
  pop.connect(g).connect(saida(m, { volume: 0.5, eco: 0.3 }));
  pop.start(t);
  pop.stop(t + 0.14);
  tocar(m, t, 'papelao', { volume: 0.5, tom: 1.5 });
  sopro(m, t + 0.02, 0.6, 500, 3200, 0.3);
  for (let i = 0; i < 5; i++) tocar(m, t + 0.05 + i * 0.035, 'bola', { volume: 0.3, tom: 0.95 + i * 0.08, lado: (i - 2) * 0.35, eco: 0.3 });
  // O evento sobe de dentro da caixa.
  ['C5', 'E5', 'G5', 'C6', 'E6', 'G6'].forEach((s, i) => sino(m, t + 0.22 + i * 0.07, s, 0.15 + i * 0.012, 0.9, (i - 2.5) * 0.18));
  const chega = t + 0.72;
  ['C6', 'E6', 'G6', 'C7'].forEach((s) => sino(m, chega, s, 0.17, 1.8));
  metais(m, chega, ['C4', 'G4', 'C5', 'E5'], 0.55, 0.2);
  for (let i = 0; i < 6; i++) guizos(m, t + 0.22 + i * 0.1, 0.12);
  tocar(m, chega, 'prato', { volume: 0.08, eco: 0.3 });
}

/* ─────────────── Os jogos de passar o tempo ─────────────── */

/** Campo minado: a neve sai. Quanto mais casas abrem de uma vez, mais comprido. */
export function neve(m: Mesa, t: number, casas: number) {
  const vezes = Math.min(7, 1 + Math.floor(Math.sqrt(casas) / 1.6));
  for (let i = 0; i < vezes; i++) tocar(m, t + i * 0.045, 'neve', { volume: 0.34 * 0.86 ** i, tom: sorteio(0.85, 1.15), lado: sorteio(-0.3, 0.3), eco: 0.06 });
}

/** Campo minado: a bandeira finca na neve, ou sai dela. */
export function bandeira(m: Mesa, t: number, pondo: boolean) {
  tocar(m, t, 'neve', { volume: 0.2, tom: pondo ? 0.8 : 1.3, eco: 0.05 });
  tocar(m, t + 0.02, 'trinco', { volume: 0.12, tom: pondo ? 0.9 : 1.2, eco: 0.1 });
}

/** Campo minado: um enfeite quebra, e os outros vão atrás. */
export function quebrar(m: Mesa, t: number) {
  tocar(m, t, 'vidro', { volume: 0.5, eco: 0.3 });
  for (let i = 0; i < 5; i++) tocar(m, t + 0.28 + i * 0.13, 'vidro', { volume: 0.17 * 0.85 ** i, tom: sorteio(1.05, 1.4), lado: sorteio(-0.6, 0.6), eco: 0.35 });
}

/** Paciência: uma carta pousa. Comprar três soa como três. */
export function carta(m: Mesa, t: number, quantas = 1) {
  for (let i = 0; i < quantas; i++) tocar(m, t + i * 0.055, 'carta', { volume: 0.4, tom: sorteio(0.92, 1.1), eco: 0.05 });
}

const ESCALA = ['C5', 'D5', 'E5', 'F5', 'G5', 'A5', 'B5', 'C6', 'D6', 'E6', 'F6', 'G6', 'A6'];

/** Paciência: a carta chega na base. Cada valor tem a sua nota, então a base sobe de ouvido. */
export function naBase(m: Mesa, t: number, valor: number) {
  carta(m, t);
  sino(m, t + 0.05, ESCALA[valor - 1] ?? 'C6', 0.13, 0.7);
}

/** Casa cheia: os produtos deslizam no chão. */
export function deslizar(m: Mesa, t: number) {
  sopro(m, t, 0.13, 260, 620, 0.16);
}

/** Casa cheia: dois viram um. Quanto maior o produto, mais peso na batida e mais alta a nota. */
export function juntar(m: Mesa, t: number, nivel: number) {
  tocar(m, t + 0.09, 'copinho', { volume: 0.3, tom: 1.25 - nivel * 0.05, eco: 0.12 });
  if (nivel >= 5) grave(m, t + 0.09, 150, 70, 0.16, 0.1 + nivel * 0.025);
  sino(m, t + 0.1, ESCALA[nivel] ?? 'C6', 0.1 + nivel * 0.008, 0.6 + nivel * 0.05);
}

/** Acabou sem ganhar: duas notas que descem, sem drama. */
export function acabou(m: Mesa, t: number) {
  sino(m, t, 'G5', 0.14, 0.7);
  sino(m, t + 0.2, 'D5', 0.14, 1.1);
}
