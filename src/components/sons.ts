'use client';

/**
 * Sons sintetizados na hora com Web Audio (sem arquivos): giro do globo, bola caindo e aparecendo, fanfarra de BINGO.
 * O navegador só libera áudio depois de um clique ou toque; `liberarAudio` deve ser chamado num evento de usuário.
 */

let ctx: AudioContext | null = null;

function contexto() {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  return ctx;
}

export function liberarAudio() {
  const c = contexto();
  if (c && c.state === 'suspended') void c.resume();
}

function ruido(c: AudioContext, segundos: number) {
  const buf = c.createBuffer(1, Math.ceil(c.sampleRate * segundos), c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}

/** Bolinhas batendo no arame enquanto o globo gira, com um ronco grave por baixo. Vai rareando até a gaiola parar. */
export function somGiro(giroMs: number) {
  const c = contexto();
  if (!c || c.state !== 'running') return;
  const t0 = c.currentTime;
  // A gaiola para um instante antes do fim do giro (ver planejarGiro).
  const duracaoMs = giroMs - Math.min(500, giroMs * 0.16);
  const fim = t0 + duracaoMs / 1000;
  const freada = Math.min(1.1, (duracaoMs / 1000) * 0.38);

  const ronco = c.createBufferSource();
  ronco.buffer = ruido(c, duracaoMs / 1000 + 0.3);
  const passaBaixa = c.createBiquadFilter();
  passaBaixa.type = 'lowpass';
  passaBaixa.frequency.value = 180;
  const gRonco = c.createGain();
  gRonco.gain.setValueAtTime(0, t0);
  gRonco.gain.linearRampToValueAtTime(0.35, t0 + 0.3);
  gRonco.gain.setValueAtTime(0.35, fim - freada);
  gRonco.gain.linearRampToValueAtTime(0, fim);
  ronco.connect(passaBaixa).connect(gRonco).connect(c.destination);
  ronco.start(t0);
  ronco.stop(fim + 0.1);

  const clique = ruido(c, 0.03);
  const espaco = (t: number) => (0.03 + Math.random() * 0.06) * (1 + 4 * Math.max(0, 1 - (fim - t) / freada));
  for (let t = t0 + 0.05; t < fim; t += espaco(t)) {
    const s = c.createBufferSource();
    s.buffer = clique;
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 1800 + Math.random() * 2600;
    f.Q.value = 6;
    const g = c.createGain();
    const v = 0.15 + Math.random() * 0.25;
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.025);
    s.connect(f).connect(g).connect(c.destination);
    s.start(t);
  }
}

function nota(c: AudioContext, freq: number, inicio: number, duracao: number, tipo: OscillatorType, volume: number) {
  const o = c.createOscillator();
  o.type = tipo;
  o.frequency.value = freq;
  const g = c.createGain();
  g.gain.setValueAtTime(0, inicio);
  g.gain.linearRampToValueAtTime(volume, inicio + 0.015);
  g.gain.exponentialRampToValueAtTime(0.001, inicio + duracao);
  o.connect(g).connect(c.destination);
  o.start(inicio);
  o.stop(inicio + duracao + 0.05);
}

/** A bola cai no copinho: dois "tocs" secos, o segundo do quique. */
export function somQueda() {
  const c = contexto();
  if (!c || c.state !== 'running') return;
  for (const [quando, volume] of [
    [0, 0.5],
    [0.2, 0.2],
  ]) {
    const t = c.currentTime + quando;
    const o = c.createOscillator();
    o.frequency.setValueAtTime(520, t);
    o.frequency.exponentialRampToValueAtTime(140, t + 0.12);
    const g = c.createGain();
    g.gain.setValueAtTime(volume, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + 0.2);
  }
}

/** A bola aparece grande ao lado do globo: um sininho. */
export function somRevelar() {
  const c = contexto();
  if (!c || c.state !== 'running') return;
  const t = c.currentTime;
  nota(c, 1318.5, t + 0.08, 0.9, 'sine', 0.22);
  nota(c, 1975.5, t + 0.14, 0.8, 'sine', 0.12);
}

/** Fanfarra de BINGO com sinos de Natal. */
export function somVitoria() {
  const c = contexto();
  if (!c || c.state !== 'running') return;
  const t = c.currentTime;
  const subida = [523.25, 659.25, 783.99, 1046.5];
  subida.forEach((f, i) => nota(c, f, t + i * 0.11, 0.35, 'triangle', 0.28));
  [523.25, 659.25, 783.99, 1046.5].forEach((f) => nota(c, f, t + 0.5, 1.4, 'triangle', 0.16));
  [2093, 2637, 2093, 3136, 2637].forEach((f, i) => nota(c, f, t + 0.55 + i * 0.16, 0.6, 'sine', 0.08));
}

/** Vinheta da abertura: guizos de trenó e um acorde subindo. */
export function somAbertura() {
  const c = contexto();
  if (!c) return;
  if (c.state !== 'running') void c.resume();
  const t = c.currentTime + 0.05;
  const guizo = ruido(c, 0.08);
  for (let i = 0; i < 10; i++) {
    const s = c.createBufferSource();
    s.buffer = guizo;
    const f = c.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 6000;
    const g = c.createGain();
    const ti = t + i * 0.12 + (i % 2 ? 0.03 : 0);
    g.gain.setValueAtTime(0.18, ti);
    g.gain.exponentialRampToValueAtTime(0.001, ti + 0.08);
    s.connect(f).connect(g).connect(c.destination);
    s.start(ti);
  }
  [392, 523.25, 659.25, 783.99, 1046.5].forEach((fr, i) => nota(c, fr, t + 0.15 + i * 0.13, 0.9, 'triangle', 0.2));
  [1568, 2093].forEach((fr, i) => nota(c, fr, t + 0.85 + i * 0.12, 1.2, 'sine', 0.09));
}

/** Narra a bola em voz alta (pt-BR). */
export function narrar(texto: string) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  const u = new SpeechSynthesisUtterance(texto);
  u.lang = 'pt-BR';
  u.rate = 0.9;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
}
