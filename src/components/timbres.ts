/**
 * Os sons do bingo, feitos na hora com Web Audio. Só as bolinhas girando no globo são uma gravação. Aqui ficam os timbres
 * e o que cada momento toca; `sons.ts` liga isto ao navegador. Cada função recebe a mesa e o instante em que o som começa.
 *
 * As batidas são síntese modal: um objeto batido soa como a soma de algumas frequências próprias, cada uma sumindo no
 * seu tempo. Plástico some em milésimos, arame canta um pouco, sino demora.
 */

import { GIRO, GIRO_EMBALO } from './globo-fisica';

/** Frequência (Hz), tempo para sumir (s) e volume de cada modo. */
type Modo = [freq: number, queda: number, volume: number];
type Timbre = 'bola' | 'copinho' | 'guizo' | 'trinco' | 'prato' | 'ar' | 'carta' | 'placa' | 'terra';

/** Os timbres são fabricados no primeiro uso: o celular, que só toca o BINGO, não paga pelo globo. */
export type Mesa = {
  c: BaseAudioContext;
  volume: GainNode;
  seco: GainNode;
  eco: GainNode;
  amostras: Partial<Record<Timbre, AudioBuffer[]>>;
  /** Clima de Natal: guizos nas festas e "Jingle Bells" no BINGO. */
  natal: boolean;
};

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
  // Uma placa solta do encaixe: um "toc" seco, meio madeira, meio plástico.
  placa: (c: BaseAudioContext) =>
    varios(5, () =>
      fabricar(c, 0.11, (d, taxa) => {
        const f = sorteio(610, 700);
        somarModos(d, taxa, [[f, 0.016, 1], [f * 2.42, 0.008, 0.5], [f * 4.1, 0.004, 0.25]]);
        somarChiado(d, taxa, 0.5, 0.0025, 0.5);
      }),
    ),
  // Explosão: o estalo, o estrondo sem agudos e os pedaços de terra que caem depois.
  terra: (c: BaseAudioContext) =>
    varios(3, () =>
      fabricar(c, 1.1, (d, taxa) => {
        somarChiado(d, taxa, 0.8, 0.008, 0.7);
        somarChiado(d, taxa, 0.07, 0.24, 2.6, 0.004);
        for (let i = 0; i < 22; i++) somarModos(d, taxa, [[sorteio(180, 950), sorteio(0.006, 0.02), sorteio(0.05, 0.22)]], 0.12 + Math.random() ** 1.5 * 0.7);
      }),
    ),
  // Ar em movimento, para o voo da bola.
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
  return { c, volume, seco, eco, amostras: {}, natal: false };
}

function amostra(m: Mesa, qual: Timbre) {
  const versoes = (m.amostras[qual] ??= RECEITAS[qual](m.c));
  return versoes[Math.floor(Math.random() * versoes.length)];
}

export type Cena = 'globo' | 'desempate' | 'campo-minado' | 'paciencia' | 'casa-cheia' | 'sala';

/** Fabrica antes os timbres de uma cena, para o primeiro som dela não engasgar a animação. */
export function aquecer(m: Mesa, cena: Cena) {
  const timbres: Record<Cena, Timbre[]> = {
    globo: ['bola', 'copinho', 'trinco', 'ar'],
    desempate: ['bola', 'copinho', 'trinco', 'ar', 'prato'],
    'campo-minado': ['placa', 'terra', 'trinco'],
    paciencia: ['carta', 'trinco'],
    'casa-cheia': ['copinho', 'trinco', 'ar'],
    sala: ['carta', 'placa', 'trinco', 'ar'],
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

/** Guizos só soam no clima de Natal. */
const guizos = (m: Mesa, t: number, volume: number) => {
  if (m.natal) tocar(m, t, 'guizo', { volume, tom: sorteio(0.94, 1.06), lado: sorteio(-0.4, 0.4), eco: 0.2 });
};

/* ─────────────── O globo ─────────────── */

/** Segundos do fim da gravação que se misturam ao começo, para a emenda não aparecer. */
const EMENDA = 0.6;

/** A gravação das bolinhas num laço sem emenda, sempre com a mesma força. */
export function fazerLaco(c: BaseAudioContext, gravacao: AudioBuffer) {
  const de = gravacao.getChannelData(0);
  const taxa = gravacao.sampleRate;
  const emenda = Math.round(EMENDA * taxa);
  const n = de.length - emenda;
  const laco = c.createBuffer(1, n, taxa);
  const d = laco.getChannelData(0);
  let soma = 0;
  for (let i = 0; i < n; i++) {
    const u = Math.min(1, i / emenda);
    // O começo entra enquanto a sobra do fim sai, sem o volume afundar no meio.
    d[i] = u < 1 ? de[i] * Math.sin((u * Math.PI) / 2) + de[n + i] * Math.cos((u * Math.PI) / 2) : de[i];
    soma += d[i] ** 2;
  }
  const ajuste = 0.1 / (Math.sqrt(soma / n) || 1);
  for (let i = 0; i < n; i++) d[i] *= ajuste;
  return laco;
}

const entre0e1 = (v: number) => Math.min(1, Math.max(0, v));

/**
 * As bolinhas rolando na gaiola. Devolve quem acompanha a velocidade dela, quadro a quadro: mais rápido soa mais forte,
 * mais claro e um pouco mais agudo, e no embalo entra uma segunda camada, como se houvesse mais bolas batendo.
 */
export function bolinhas(m: Mesa, laco: AudioBuffer) {
  const camadas = [0, 0.47].map((onde, i) => {
    const s = m.c.createBufferSource();
    s.buffer = laco;
    s.loop = true;
    // Dois filtros seguidos tiram o ronco da rede elétrica que ficou na gravação.
    const semRonco = [0.54, 1.31].map((q) => {
      const f = m.c.createBiquadFilter();
      f.type = 'highpass';
      f.frequency.value = 260;
      f.Q.value = 20 * Math.log10(q);
      return f;
    });
    const brilho = m.c.createBiquadFilter();
    brilho.type = 'lowpass';
    brilho.Q.value = 0.4;
    const g = saida(m, { volume: 0, lado: i ? 0.25 : -0.12, eco: 0.1 });
    s.connect(semRonco[0]).connect(semRonco[1]).connect(brilho).connect(g);
    s.start(0, onde * laco.duration);
    return { s, brilho, g };
  });
  return (velocidade: number) => {
    const t = m.c.currentTime;
    const embalo = entre0e1((velocidade - GIRO.rapida) / (GIRO_EMBALO - GIRO.rapida));
    const forca = entre0e1(velocidade / GIRO.rapida) ** 1.4;
    camadas.forEach(({ s, brilho, g }, i) => {
      s.playbackRate.setTargetAtTime((i ? 1.06 : 1) * (0.86 + 0.16 * entre0e1(velocidade / GIRO.rapida) + 0.22 * embalo), t, 0.1);
      brilho.frequency.setTargetAtTime(2200 + 3000 * forca + 2300 * embalo, t, 0.08);
      g.gain.cancelScheduledValues(t);
      g.gain.setTargetAtTime(forca * (i ? 0.12 + 0.45 * embalo : 0.8), t, 0.07);
      // Se a tela sair de vista no meio do giro, ninguém mais avisa a velocidade: o som some sozinho.
      g.gain.setTargetAtTime(0, t + 0.4, 0.1);
    });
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

/** Nota, quantos tempos dura e o acorde embaixo dela. Cada uma fecha 12 tempos, e depois vem o acorde final. */
type Melodia = { notas: [nota: string, dura: number, acorde: string[]][]; baixos: string[] };

/** "Jingle Bells" (1857, domínio público), para o clima de Natal. */
const JINGLE_BELLS: Melodia = {
  notas: [
    ['E5', 1, ['C5', 'G4']],
    ['E5', 1, ['C5', 'G4']],
    ['E5', 2, ['C5', 'G4']],
    ['E5', 1, ['C5', 'G4']],
    ['E5', 1, ['C5', 'G4']],
    ['E5', 2, ['C5', 'G4']],
    ['E5', 1, ['C5', 'G4']],
    ['G5', 1, ['D5', 'B4']],
    ['C5', 1.5, ['A4', 'E4']],
    ['D5', 0.5, ['B4', 'G4']],
  ],
  baixos: ['C3', 'G2', 'C3', 'G2', 'C3', 'A2'],
};

/** Fanfarra do resto do ano: sobe o acorde, passa pelo fá e chega de novo no dó. */
const FANFARRA: Melodia = {
  notas: [
    ['G4', 0.5, ['E4', 'C4']],
    ['G4', 0.5, ['E4', 'C4']],
    ['C5', 1, ['G4', 'E4']],
    ['E5', 2, ['C5', 'G4']],
    ['A4', 0.5, ['F4', 'C4']],
    ['A4', 0.5, ['F4', 'C4']],
    ['C5', 1, ['A4', 'F4']],
    ['F5', 2, ['C5', 'A4']],
    ['D5', 1, ['B4', 'G4']],
    ['E5', 1, ['C5', 'G4']],
    ['F5', 1, ['D5', 'B4']],
    ['G5', 1, ['D5', 'B4']],
  ],
  baixos: ['C3', 'C3', 'F2', 'F2', 'G2', 'G2'],
};

/** Uma oitava acima: "E5" vira "E6". */
const oitava = (nota: string) => nota.slice(0, -1) + (Number(nota.at(-1)) + 1);

/** BINGO no telão: metais, sinos e tímpano. A música é a do clima do site. */
export function vitoria(m: Mesa, t: number) {
  const tempo = 0.2;
  const em = (n: number) => t + n * tempo;
  const { notas, baixos } = m.natal ? JINGLE_BELLS : FANFARRA;
  let n = 0;
  for (const [nota, dura, acorde] of notas) {
    metais(m, em(n), [nota, ...acorde], dura * tempo * 0.92, 0.34);
    sino(m, em(n), oitava(nota), 0.15, 0.7, 0.25);
    n += dura;
  }
  baixos.forEach((b, i) => baixo(m, em(i * 2), b, 0.36, 0.34));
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

/* ─────────────── O desempate ─────────────── */

/** 3, 2, 1: a mesma nota, mais forte a cada número. `forca` de 0 a 1. */
export function contagem(m: Mesa, t: number, forca: number) {
  sino(m, t, 'G5', 0.24 * forca, 0.5);
  grave(m, t, 110, 70, 0.3, 0.5 * forca);
}

/** Já: a nota de cima e o prato. */
export function largada(m: Mesa, t: number) {
  sino(m, t, 'G6', 0.3, 1.1);
  tocar(m, t, 'trinco', { volume: 0.3 });
  tocar(m, t, 'prato', { volume: 0.2, eco: 0.2 });
}

/** Uma bolinha bate em algo. */
export function toque(m: Mesa, t: number, forca: number) {
  tocar(m, t, 'bola', { volume: 0.08 + 0.42 * forca, tom: sorteio(0.85, 1.2), lado: sorteio(-0.35, 0.35), eco: 0.1 });
}

/** A roleta passa por um pino, a lista passa por um nome. */
export function tique(m: Mesa, t: number, forca: number) {
  tocar(m, t, 'trinco', { volume: 0.34 * forca, tom: sorteio(0.97, 1.03), eco: 0.1 });
  tocar(m, t, 'copinho', { volume: 0.16 * forca, tom: 2, eco: 0.05 });
}

/** Rufo de tambor que cresce até a largada. */
export function rufo(m: Mesa, t: number, forca: number) {
  const dura = 2.65;
  for (let d = 0; d < dura; d += 0.065) grave(m, t + d, 98 + (d * 20) % 9, 84, 0.12, forca * (0.05 + 0.3 * (d / dura) ** 2));
}

/** Ar passando: a roleta arranca, a bolinha sobe do pote. */
export function vento(m: Mesa, t: number, forca: number) {
  sopro(m, t, 0.25 + 0.45 * forca, 300, 1400, 0.22 * forca);
}

/** Já dá para ver quem levou: o acorde que abre a festa, antes da música do prêmio. */
export function decidiu(m: Mesa, t: number) {
  ['C5', 'E5', 'G5', 'C6'].forEach((s, i) => sino(m, t + i * 0.07, s, 0.22, 1.2, (i - 1.5) * 0.2));
  metais(m, t + 0.28, ['C4', 'E4', 'G4', 'C5'], 0.7, 0.3);
  grave(m, t + 0.28, 130, 70, 0.7, 0.6);
}

/* ─────────────── Os jogos de passar o tempo ─────────────── */

/** Campo minado: as casas abrem. Quanto mais de uma vez, mais comprido, e subindo. */
export function abrirCasas(m: Mesa, t: number, casas: number) {
  const vezes = Math.min(8, 1 + Math.floor(Math.sqrt(casas) / 1.4));
  for (let i = 0; i < vezes; i++) tocar(m, t + i * 0.038, 'placa', { volume: 0.3 * 0.88 ** i, tom: 0.95 + i * 0.07 + sorteio(-0.03, 0.03), lado: sorteio(-0.3, 0.3), eco: 0.08 });
}

/** Campo minado: a bandeira finca na casa, ou sai dela. */
export function bandeira(m: Mesa, t: number, pondo: boolean) {
  tocar(m, t, 'placa', { volume: 0.22, tom: pondo ? 0.75 : 1.2, eco: 0.05 });
  tocar(m, t + 0.02, 'trinco', { volume: 0.12, tom: pondo ? 0.9 : 1.2, eco: 0.1 });
}

/** Campo minado: uma mina explode, e as outras vão atrás, mais longe. */
export function explodir(m: Mesa, t: number) {
  grave(m, t, 120, 38, 0.7, 0.6);
  tocar(m, t, 'terra', { volume: 0.5, eco: 0.25 });
  for (let i = 0; i < 4; i++) {
    const quando = t + 0.3 + i * 0.17;
    tocar(m, quando, 'terra', { volume: 0.18 * 0.82 ** i, tom: sorteio(1.1, 1.5), lado: sorteio(-0.6, 0.6), eco: 0.35 });
    grave(m, quando, 110, 45, 0.3, 0.16 * 0.82 ** i);
  }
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

/** Dominó: a pedra batida na mesa. */
export function pedra(m: Mesa, t: number) {
  tocar(m, t, 'placa', { volume: 0.5, tom: sorteio(1.25, 1.4), eco: 0.1 });
  tocar(m, t, 'trinco', { volume: 0.12, tom: 0.7, eco: 0.05 });
  grave(m, t, 170, 90, 0.09, 0.2);
}

/** Dominó: alguém não tinha o que jogar e passou. Dois toques na mesa. */
export function passou(m: Mesa, t: number) {
  for (const d of [0, 0.13]) tocar(m, t + d, 'placa', { volume: 0.16, tom: 0.62, eco: 0.05 });
}

/** Forca: a letra cai na folha, uma nota mais alta para cada casa em que ela aparece. */
export function letraCerta(m: Mesa, t: number, casas: number) {
  for (let i = 0; i < Math.min(casas, 8); i++) {
    tocar(m, t + i * 0.11, 'carta', { volume: 0.28, tom: sorteio(1.15, 1.3), eco: 0.05 });
    sino(m, t + 0.02 + i * 0.11, ESCALA[2 + i] ?? 'C6', 0.15, 0.6);
  }
}

/** Forca: a letra não tem. Dois riscos de caneta e um baque. */
export function letraErrada(m: Mesa, t: number) {
  sopro(m, t, 0.09, 2600, 4200, 0.3);
  sopro(m, t + 0.12, 0.11, 3800, 2300, 0.34);
  grave(m, t + 0.1, 130, 62, 0.3, 0.32);
}

/** Chegou a vez de quem está com este aparelho: duas notas que sobem. */
export function suaVez(m: Mesa, t: number) {
  sino(m, t, 'E5', 0.13, 0.5);
  sino(m, t + 0.11, 'A5', 0.15, 0.8);
}

/** Alguém sentou à mesa. */
export function chegou(m: Mesa, t: number) {
  sino(m, t, 'C5', 0.12, 0.5);
  sino(m, t + 0.09, 'G5', 0.12, 0.7);
}

/** Acabou sem ganhar: duas notas que descem, sem drama. */
export function acabou(m: Mesa, t: number) {
  sino(m, t, 'G5', 0.14, 0.7);
  sino(m, t + 0.2, 'D5', 0.14, 1.1);
}
