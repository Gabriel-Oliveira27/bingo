'use client';

import { useEffect, useState } from 'react';
import type { ChaveJogo } from '@/domain/catalogo';
import {
  ehPartidaJogada,
  juntarPartida,
  nomeDoModo,
  partidaDoRecordeAntigo,
  type Jogador,
  type PartidaJogada,
} from '@/domain/placar';

/*
 * O que fica guardado neste navegador: a partida em andamento, as escolhas, os recordes e as partidas do placar. Nada vai
 * para o servidor, por enquanto. Cada usuário tem o seu canto (jogos:u<id>:…), para duas pessoas no mesmo aparelho não
 * misturarem recordes; o convidado fica com o canto de antes do login (jogos:…). As partidas do placar são de todos que
 * jogaram neste aparelho, cada uma com o nome de quem jogou.
 */

const PREFIXO = 'jogos:';
const CHAVE_PLACAR = `${PREFIXO}placar`;
const CONVIDADO: Jogador = { id: null, nome: 'Convidado' };

let jogador: Jogador = CONVIDADO;
const canto = () => (jogador.id === null ? PREFIXO : `${PREFIXO}u${jogador.id}:`);

/** Quem está jogando agora neste aparelho (ver JogadorDaVez). */
export const jogadorDaVez = () => jogador;

/**
 * Diz quem está jogando. Na primeira vez de um usuário neste aparelho, ele herda o que já estava guardado antes do login
 * (a partida em andamento, as escolhas e os recordes), e os recordes viram partidas no placar.
 */
export function definirJogador(novo: Jogador | null) {
  jogador = novo ?? CONVIDADO;
  if (novo === null) return;
  try {
    const feito = `${canto()}migrado`;
    if (localStorage.getItem(feito)) return;
    const agora = new Date().toISOString();
    let placar = lerPartidas();
    // As chaves primeiro: gravar enquanto percorre mudaria a ordem delas.
    const antigas = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).filter(
      (c): c is string => !!c?.startsWith(PREFIXO) && c !== CHAVE_PLACAR && !/^jogos:u\d+:/.test(c),
    );
    for (const chave of antigas) {
      const resto = chave.slice(PREFIXO.length);
      const valor = localStorage.getItem(chave);
      if (valor === null) continue;
      if (localStorage.getItem(canto() + resto) === null) localStorage.setItem(canto() + resto, valor);
      if (resto.startsWith('recorde:')) {
        const p = partidaDoRecordeAntigo(resto.slice('recorde:'.length), Number(valor), novo, agora);
        if (p) placar = juntarPartida(placar, p);
      }
    }
    localStorage.setItem(CHAVE_PLACAR, JSON.stringify(placar));
    localStorage.setItem(feito, '1');
  } catch {}
}

/** Lê algo guardado. `null` se não há nada, se veio quebrado ou se o navegador não deixa. */
export function ler<T>(chave: string, valido: (x: unknown) => x is T): T | null {
  try {
    const x: unknown = JSON.parse(localStorage.getItem(canto() + chave) ?? 'null');
    return valido(x) ? x : null;
  } catch {
    return null;
  }
}

export function guardar(chave: string, valor: unknown) {
  try {
    if (valor === null) localStorage.removeItem(canto() + chave);
    else localStorage.setItem(canto() + chave, JSON.stringify(valor));
  } catch {}
}

/** Todas as partidas guardadas neste aparelho, da mais velha para a mais nova. */
export function lerPartidas(): PartidaJogada[] {
  try {
    const x: unknown = JSON.parse(localStorage.getItem(CHAVE_PLACAR) ?? '[]');
    return Array.isArray(x) ? x.filter(ehPartidaJogada) : [];
  } catch {
    return [];
  }
}

type NovaPartida = {
  jogo: ChaveJogo;
  /** A variação com placar próprio ('9x9', 'compra-3', '2'…); vazio, se o jogo só tem uma. */
  modo?: string;
  /** Só quando o domínio não sabe o nome do modo (as fases do Jogo Pixel). */
  nomeModo?: string;
  venceu: boolean;
  pontos?: number | null;
  segundos?: number | null;
  /** Para não contar duas vezes a mesma partida (a sala é vista a cada segundo). */
  id?: string;
  /** Quem jogou, se não for quem está no aparelho (o nick na sala). */
  quem?: Jogador;
};

/** Guarda uma partida terminada no placar deste aparelho. */
export function registrarPartida(p: NovaPartida) {
  const modo = p.modo ?? '';
  const quem = p.quem ?? jogador;
  const partida: PartidaJogada = {
    id: p.id ?? `${p.jogo}:${Date.now()}:${Math.random().toString(36).slice(2, 8)}`,
    jogo: p.jogo,
    modo,
    nomeModo: p.nomeModo ?? nomeDoModo(p.jogo, modo),
    venceu: p.venceu,
    pontos: p.pontos ?? null,
    segundos: p.segundos ?? null,
    em: new Date().toISOString(),
    jogador: quem,
  };
  try {
    localStorage.setItem(CHAVE_PLACAR, JSON.stringify(juntarPartida(lerPartidas(), partida)));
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
