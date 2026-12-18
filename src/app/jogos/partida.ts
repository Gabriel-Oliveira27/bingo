'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { ChaveJogo } from '@/domain/catalogo';
import {
  ehPartidaJogada,
  juntarPartida,
  MAXIMO_PARTIDAS,
  nomeDoModo,
  partidaDoRecordeAntigo,
  type Jogador,
  type PartidaEnviada,
  type PartidaJogada,
} from '@/domain/placar';

/*
 * O que fica guardado neste navegador: a partida em andamento, as escolhas e os recordes. Cada usuário tem o seu canto
 * (jogos:u<id>:…), para duas pessoas no mesmo aparelho não misturarem recordes; o convidado fica com o canto de antes do
 * login (jogos:…).
 * O placar é do servidor (src/server/placar.ts): cada partida de quem entrou vai para uma fila e sobe de lá; só sai da fila
 * quando o servidor confirma, então sem rede ela espera a próxima vez. As partidas que o aparelho guardava antes do placar
 * ir para o servidor (jogos:placar) sobem uma vez, cada uma para o usuário de quem jogou.
 */

const PREFIXO = 'jogos:';
const CHAVE_PLACAR = `${PREFIXO}placar`;
const FILA = 'enviar';
const CONVIDADO: Jogador = { id: null, nome: 'Convidado' };

let jogador: Jogador = CONVIDADO;
const canto = () => (jogador.id === null ? PREFIXO : `${PREFIXO}u${jogador.id}:`);

/** Para quem já se mandou subir a fila nesta página: uma vez basta, a próxima partida manda de novo. */
let filaAgendada: number | null = null;

/**
 * Diz quem está jogando. Na primeira vez de um usuário neste aparelho, ele herda o que já estava guardado antes do login
 * (a partida em andamento, as escolhas e os recordes), e os recordes viram partidas no placar. Depois, o que ele jogou
 * aqui e ainda não está no servidor sobe.
 */
export function definirJogador(novo: Jogador | null) {
  jogador = novo ?? CONVIDADO;
  if (novo === null || novo.id === null) return;
  herdarDoConvidado(novo);
  try {
    const feito = `${canto()}placar-no-servidor`;
    if (!localStorage.getItem(feito)) {
      let fila = lerFila();
      for (const p of lerPartidas()) if (p.jogador.id === novo.id) fila = juntarPartida(fila, p);
      guardar(FILA, fila);
      localStorage.setItem(feito, '1');
    }
  } catch {}
  if (filaAgendada !== novo.id) {
    filaAgendada = novo.id;
    setTimeout(() => void enviarPartidas(), 0);
  }
}

function herdarDoConvidado(novo: Jogador) {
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

/** As partidas que o aparelho guardava antes do placar ir para o servidor, da mais velha para a mais nova. */
function lerPartidas(): PartidaJogada[] {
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
};

/**
 * Põe uma partida terminada no placar: vai para a fila e sobe dali. Sem usuário (o convidado, ou só o nick numa sala), não
 * entra: o placar é de quem tem conta.
 */
export function registrarPartida(p: NovaPartida) {
  const modo = p.modo ?? '';
  if (jogador.id === null) return;
  const partida: PartidaJogada = {
    id: p.id ?? `${p.jogo}:${Date.now()}:${Math.random().toString(36).slice(2, 8)}`,
    jogo: p.jogo,
    modo,
    nomeModo: p.nomeModo ?? nomeDoModo(p.jogo, modo),
    venceu: p.venceu,
    pontos: p.pontos ?? null,
    segundos: p.segundos ?? null,
    em: new Date().toISOString(),
    jogador,
  };
  guardar(FILA, juntarPartida(lerFila(), partida, MAXIMO_PARTIDAS));
  void enviarPartidas();
}

/** As partidas de quem está jogando que o servidor ainda não confirmou. As que vieram quebradas ficam de fora. */
function lerFila(): PartidaJogada[] {
  return (ler(FILA, Array.isArray) ?? []).filter(ehPartidaJogada);
}

/** Quantas sobem num pedido (o servidor aceita até 200). */
const POR_PEDIDO = 100;
let enviando: Promise<boolean> | null = null;
let deNovo = false;

/**
 * Manda a fila ao servidor, aos poucos, e tira dela o que ele confirmou. Sem rede, com a sessão vencida ou com o servidor
 * fora, para e tenta na próxima vez (a próxima partida ou a próxima página). Devolve se alguma partida subiu.
 */
export function enviarPartidas(): Promise<boolean> {
  if (enviando) {
    // Já está mandando: o que entrou na fila agora vai na volta seguinte.
    deNovo = true;
    return enviando;
  }
  enviando = (async () => {
    let subiu = false;
    do {
      deNovo = false;
      for (let lote = lerFila().slice(0, POR_PEDIDO); lote.length > 0; lote = lerFila().slice(0, POR_PEDIDO)) {
        const partidas: PartidaEnviada[] = lote.map((x) => ({
          id: x.id,
          jogo: x.jogo,
          modo: x.modo,
          nomeModo: x.nomeModo,
          venceu: x.venceu,
          pontos: x.pontos,
          segundos: x.segundos,
          em: x.em,
        }));
        const ok = await fetch('/api/placar', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ partidas }),
          // Uma partida que acabou de terminar sobe mesmo que a pessoa saia da página em seguida.
          keepalive: lote.length <= 10,
        }).then(
          (r) => r.ok,
          () => false,
        );
        if (!ok) return subiu;
        const foram = new Set(lote.map((x) => x.id));
        const resto = lerFila().filter((x) => !foram.has(x.id));
        guardar(FILA, resto.length ? resto : null);
        subiu = true;
      }
    } while (deNovo);
    return subiu;
  })().finally(() => {
    enviando = null;
  });
  return enviando;
}

/**
 * Para as telas do placar, que vêm do servidor: sobe o que estava na fila e, se subiu algo, lê o placar de novo, para quem
 * acabou de jogar já se ver. Com `aCadaMs`, lê de novo de tempos em tempos (com a aba à vista): o que os outros jogaram.
 */
export function usePlacarEmDia(eu: Jogador, aCadaMs?: number) {
  const router = useRouter();
  const { id, nome } = eu;
  useEffect(() => {
    definirJogador({ id, nome });
    let vivo = true;
    void enviarPartidas().then((subiu) => {
      if (vivo && subiu) router.refresh();
    });
    const relogio = aCadaMs
      ? setInterval(() => {
          if (!document.hidden) router.refresh();
        }, aCadaMs)
      : undefined;
    return () => {
      vivo = false;
      clearInterval(relogio);
    };
  }, [id, nome, aCadaMs, router]);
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
