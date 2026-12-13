'use client';

import type { Choque } from './globo-fisica';
import * as timbres from './timbres';
import type { Cena, Mesa } from './timbres';

/**
 * Toca os sons de `timbres.ts` no navegador e fala as bolas. O navegador só libera áudio depois de um clique ou toque:
 * `liberarAudio` deve ser chamado num evento de usuário.
 */

let mesa: Mesa | null = null;

/* ── Volume: de 0 a 1, guardado neste aparelho. Vale para os sons e para a narração. ── */

const CHAVE_VOLUME = 'bingo-volume';
export const VOLUME_PADRAO = 0.7;
let volume: number | null = null;
const ouvintes = new Set<() => void>();

export function volumeAtual() {
  if (volume === null) {
    volume = VOLUME_PADRAO;
    try {
      const guardado = localStorage.getItem(CHAVE_VOLUME);
      if (guardado !== null && Number(guardado) >= 0 && Number(guardado) <= 1) volume = Number(guardado);
    } catch {}
  }
  return volume;
}

/** O ouvido não é linear: ao quadrado, metade do controle soa como metade do som. */
const ganho = () => volumeAtual() ** 2;

function avisarVolume() {
  mesa?.volume.gain.setTargetAtTime(ganho(), mesa.c.currentTime, 0.02);
  ouvintes.forEach((f) => f());
}

export function mudarVolume(novo: number) {
  volume = Math.min(1, Math.max(0, novo));
  try {
    localStorage.setItem(CHAVE_VOLUME, String(volume));
  } catch {}
  avisarVolume();
}

export function assinarVolume(f: () => void) {
  ouvintes.add(f);
  return () => void ouvintes.delete(f);
}

// Mudou em outra janela deste computador: o telão acompanha na hora.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key !== CHAVE_VOLUME) return;
    volume = null;
    avisarVolume();
  });
}

function contexto() {
  if (typeof window === 'undefined') return null;
  if (!mesa) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    mesa = timbres.montarMesa(new AC());
    mesa.volume.gain.value = ganho();
  }
  return { mesa, c: mesa.c as AudioContext };
}

export function liberarAudio() {
  const a = contexto();
  if (a && a.c.state !== 'running') void a.c.resume().catch(() => {});
}

/** Num clique ou toque, antes da cena começar: libera o áudio e deixa os sons dela prontos. */
export function prepararSons(cena: Cena) {
  liberarAudio();
  const a = contexto();
  if (a) timbres.aquecer(a.mesa, cena);
}

/** Toca agora. Se o áudio ainda estava dormindo, acorda e toca logo em seguida; se demorar a acordar, desiste. */
function tocar(som: (m: Mesa, t: number) => void) {
  const a = contexto();
  if (!a) return;
  const ja = () => som(a.mesa, a.c.currentTime + 0.01);
  if (a.c.state === 'running') return ja();
  const pedido = performance.now();
  a.c.resume().then(
    () => performance.now() - pedido < 400 && ja(),
    () => {},
  );
}

let soprar: ((velocidade: number) => void) | null = null;

/**
 * O globo girando, quadro a quadro: as batidas que a física acabou de calcular e a velocidade da gaiola. Cada "clac"
 * é de uma bola que está mesmo batendo na tela.
 */
export function somDoGlobo(choques: Choque[], velocidade: number) {
  const a = contexto();
  if (!a || a.c.state !== 'running') return;
  soprar ??= timbres.zunido(a.mesa);
  soprar(velocidade);
  timbres.batidas(a.mesa, a.c.currentTime + 0.005, choques);
}

export const somPortinhola = () => tocar(timbres.portinhola);
export const somQueda = () => tocar(timbres.queda);
/** `letra`: 0 (B) a 4 (O). Cada uma tem a sua nota. */
export const somRevelar = (letra: number) => tocar((m, t) => timbres.revelar(m, t, letra));
export const somPouso = () => tocar(timbres.pouso);
/** BINGO no telão. */
export const somVitoria = () => tocar(timbres.vitoria);
/** BINGO no celular e na central. */
export const somGanhou = () => tocar(timbres.ganhou);
export const somPresenteChega = () => tocar(timbres.presenteChega);
/** `golpes`: em que segundos a caixa balança. */
export const somPresenteBalanca = (golpes: number[]) => tocar((m, t) => timbres.presenteBalanca(m, t, golpes));
export const somPresenteAbre = () => tocar(timbres.presenteAbre);

/* Os jogos de passar o tempo. */
export const somNeve = (casas: number) => tocar((m, t) => timbres.neve(m, t, casas));
export const somBandeira = (pondo: boolean) => tocar((m, t) => timbres.bandeira(m, t, pondo));
export const somQuebrar = () => tocar(timbres.quebrar);
export const somCarta = (quantas = 1) => tocar((m, t) => timbres.carta(m, t, quantas));
export const somNaBase = (valor: number) => tocar((m, t) => timbres.naBase(m, t, valor));
export const somDeslizar = () => tocar(timbres.deslizar);
export const somJuntar = (nivel: number) => tocar((m, t) => timbres.juntar(m, t, nivel));
export const somAcabou = () => tocar(timbres.acabou);

/** A melhor voz em português do aparelho. As "naturais" do navegador precisam de internet: sem ela, usa a instalada. */
function melhorVoz() {
  const vozes = window.speechSynthesis.getVoices().filter((v) => /^pt[-_]BR/i.test(v.lang) && (navigator.onLine || v.localService));
  const nota = (v: SpeechSynthesisVoice) => (/natural/i.test(v.name) ? 3 : /google/i.test(v.name) ? 2 : v.default ? 1 : 0);
  return vozes.sort((a, b) => nota(b) - nota(a))[0] ?? null;
}

let fala: ReturnType<typeof setTimeout> | undefined;

/** Narra a bola em voz alta (pt-BR), depois de `esperaMs` (para não falar por cima do sino). */
export function narrar(texto: string, esperaMs = 0) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  clearTimeout(fala);
  window.speechSynthesis.cancel();
  if (volumeAtual() === 0) return;
  fala = setTimeout(() => {
    const u = new SpeechSynthesisUtterance(texto);
    u.lang = 'pt-BR';
    u.voice = melhorVoz();
    u.rate = 0.95;
    u.volume = volumeAtual();
    window.speechSynthesis.speak(u);
  }, esperaMs);
}
