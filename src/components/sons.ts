'use client';

import { GIRO } from './globo-fisica';
import * as timbres from './timbres';
import { climaDeNatal } from './tema';
import type { Cena, Mesa } from './timbres';

/**
 * Toca os sons de `timbres.ts` no navegador e fala as bolas. O navegador só libera áudio depois de um clique ou toque:
 * `liberarAudio` deve ser chamado num evento de usuário.
 */

let mesa: Mesa | null = null;

/* ── Volume, de 0 a 1, e som do giro, ligado ou não: guardados neste aparelho. O volume vale também para a narração. ── */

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
export const ganhoAtual = () => volumeAtual() ** 2;

function avisarVolume() {
  mesa?.volume.gain.setTargetAtTime(ganhoAtual(), mesa.c.currentTime, 0.02);
  ouvintes.forEach((f) => f());
}

export function mudarVolume(novo: number) {
  volume = Math.min(1, Math.max(0, novo));
  try {
    localStorage.setItem(CHAVE_VOLUME, String(volume));
  } catch {}
  avisarVolume();
}

const CHAVE_GIRO = 'bingo-som-giro';
let giroLigado: boolean | null = null;

/** Se as bolinhas girando no globo fazem som. Começa ligado. */
export function somDoGiroLigado() {
  if (giroLigado === null) {
    giroLigado = true;
    try {
      giroLigado = localStorage.getItem(CHAVE_GIRO) !== 'nao';
    } catch {}
  }
  return giroLigado;
}

export function ligarSomDoGiro(ligado: boolean) {
  giroLigado = ligado;
  try {
    localStorage.setItem(CHAVE_GIRO, ligado ? 'sim' : 'nao');
  } catch {}
  ouvintes.forEach((f) => f());
  if (ligado) void provarGiro();
  else rolar?.(0);
}

export function assinarSons(f: () => void) {
  ouvintes.add(f);
  return () => void ouvintes.delete(f);
}

// Mudou em outra janela deste computador: o telão acompanha na hora.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key !== CHAVE_VOLUME && e.key !== CHAVE_GIRO) return;
    volume = giroLigado = null;
    avisarVolume();
  });
}

function contexto() {
  if (typeof window === 'undefined') return null;
  if (!mesa) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    mesa = timbres.montarMesa(new AC());
    mesa.volume.gain.value = ganhoAtual();
  }
  mesa.natal = climaDeNatal();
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
  if (!a) return;
  timbres.aquecer(a.mesa, cena);
  if (cena === 'globo') void carregarGiro();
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

/* ── As bolinhas girando ── */

let rolar: ((velocidade: number) => void) | null = null;
let carregando: Promise<void> | null = null;
let ultimoGiro = 0;

/** Busca a gravação uma vez. Sem ela o globo gira em silêncio, e a próxima chamada tenta de novo. */
function carregarGiro() {
  const a = contexto();
  if (!a) return Promise.resolve();
  carregando ??= fetch('/sons/globo-girando.mp3')
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
    .then((dados) => a.c.decodeAudioData(dados))
    .then((gravacao) => void (rolar = timbres.bolinhas(a.mesa, timbres.fazerLaco(a.c, gravacao))))
    .catch(() => void (carregando = null));
  return carregando;
}

/** O globo girando, quadro a quadro, na velocidade da gaiola (rad/s). */
export function somDoGlobo(velocidade: number) {
  ultimoGiro = performance.now();
  if (mesa && (mesa.c as AudioContext).state === 'running') rolar?.(somDoGiroLigado() ? velocidade : 0);
}

/** Um giro curto, para a pessoa ouvir o que acabou de ligar. Se o globo já está girando, não precisa. */
async function provarGiro() {
  liberarAudio();
  await carregarGiro();
  const inicio = performance.now();
  const quadro = () => {
    const u = (performance.now() - inicio) / 1800;
    // Desligou no meio da amostra, ou o globo começou a girar de verdade: quem manda no som já é outro.
    if (!somDoGiroLigado() || performance.now() - ultimoGiro < 200) return;
    rolar?.(u < 1 ? GIRO.normal * Math.sin(Math.PI * u) : 0);
    if (u < 1) requestAnimationFrame(quadro);
  };
  quadro();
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

/** Os sons das brincadeiras do desempate. `forca` de 0 a 1. */
const DO_DESEMPATE = { contagem: timbres.contagem, largada: timbres.largada, toque: timbres.toque, tique: timbres.tique, rufo: timbres.rufo, sopro: timbres.vento };
export const somDoDesempate = (qual: keyof typeof DO_DESEMPATE, forca: number) => tocar((m, t) => DO_DESEMPATE[qual](m, t, forca));
export const somDecidiu = () => tocar(timbres.decidiu);

/* Os jogos de passar o tempo. */
/** Ganhar num deles soa igual o ano inteiro: estes jogos não entram no clima de Natal. */
export const somVenceu = () => tocar((m, t) => timbres.ganhou({ ...m, natal: false }, t));
export const somVenceuGrande = () => tocar((m, t) => timbres.vitoria({ ...m, natal: false }, t));
export const somAbrirCasas = (casas: number) => tocar((m, t) => timbres.abrirCasas(m, t, casas));
export const somBandeira = (pondo: boolean) => tocar((m, t) => timbres.bandeira(m, t, pondo));
export const somExplodir = () => tocar(timbres.explodir);
export const somCarta = (quantas = 1) => tocar((m, t) => timbres.carta(m, t, quantas));
export const somNaBase = (valor: number) => tocar((m, t) => timbres.naBase(m, t, valor));
export const somDeslizar = () => tocar(timbres.deslizar);
export const somJuntar = (nivel: number) => tocar((m, t) => timbres.juntar(m, t, nivel));
export const somAcabou = () => tocar(timbres.acabou);

/* As salas ao vivo. */
export const somPedra = () => tocar(timbres.pedra);
export const somPassou = () => tocar(timbres.passou);
export const somLetraCerta = (casas: number) => tocar((m, t) => timbres.letraCerta(m, t, casas));
export const somLetraErrada = () => tocar(timbres.letraErrada);
export const somSuaVez = () => tocar(timbres.suaVez);
export const somChegou = () => tocar(timbres.chegou);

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
