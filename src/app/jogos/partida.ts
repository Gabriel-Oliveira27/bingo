'use client';

import { useEffect, useState } from 'react';

/* O que fica guardado neste navegador: a partida em andamento, as escolhas e os recordes. Nada vai para o servidor. */

const PREFIXO = 'jogos:';

/** Lê algo guardado. `null` se não há nada, se veio quebrado ou se o navegador não deixa. */
export function ler<T>(chave: string, valido: (x: unknown) => x is T): T | null {
  try {
    const x: unknown = JSON.parse(localStorage.getItem(PREFIXO + chave) ?? 'null');
    return valido(x) ? x : null;
  } catch {
    return null;
  }
}

export function guardar(chave: string, valor: unknown) {
  try {
    if (valor === null) localStorage.removeItem(PREFIXO + chave);
    else localStorage.setItem(PREFIXO + chave, JSON.stringify(valor));
  } catch {}
}

const ehNumero = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x) && x >= 0;

/** Recorde guardado em `chave`. */
export const lerRecorde = (chave: string) => ler(`recorde:${chave}`, ehNumero);

/** Guarda se for melhor que o anterior. Devolve se bateu o recorde (a primeira vez também conta). */
export function tentarRecorde(chave: string, valor: number, melhor: 'menor' | 'maior') {
  const antes = lerRecorde(chave);
  const bateu = antes === null || (melhor === 'menor' ? valor < antes : valor > antes);
  if (bateu) guardar(`recorde:${chave}`, valor);
  return bateu;
}

/** Segundos de jogo. Para sozinho quando a aba fica escondida. */
export function useCronometro(rodando: boolean) {
  const [segundos, setSegundos] = useState(0);
  useEffect(() => {
    if (!rodando) return;
    const t = setInterval(() => !document.hidden && setSegundos((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [rodando]);
  return [segundos, setSegundos] as const;
}

/**
 * Um aviso que abre um instante depois de `ligado`, para dar tempo de ver o que aconteceu no palco. Fecha sozinho quando
 * `ligado` deixa de valer e, se a pessoa fechou, só volta a abrir na próxima vez.
 */
export function useAviso(ligado: boolean, esperaMs: number) {
  const [aberto, setAberto] = useState(false);
  useEffect(() => {
    if (!ligado) return;
    const t = setTimeout(() => setAberto(true), esperaMs);
    return () => {
      clearTimeout(t);
      setAberto(false);
    };
  }, [ligado, esperaMs]);
  return [ligado && aberto, () => setAberto(false)] as const;
}

/** 75 → "1:15"; 3675 → "1:01:15". */
export function relogio(segundos: number) {
  const dois = (n: number) => String(n).padStart(2, '0');
  const h = Math.floor(segundos / 3600);
  const m = Math.floor((segundos % 3600) / 60);
  return h ? `${h}:${dois(m)}:${dois(segundos % 60)}` : `${m}:${dois(segundos % 60)}`;
}

export const semMovimento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
