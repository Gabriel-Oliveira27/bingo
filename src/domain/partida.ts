/** Uma rodada como fica no arquivo: tudo o que é preciso para contar como ela foi, sem depender de mais nada. Sem banco. */
import type { Centro } from './bingo';
import type { Jogo } from './desempate';
import type { Modo } from './jogo';
import type { Premio, Regras } from './premios';

/** Com cartelas impressas não há código, só o nome que digitaram na conferência (que pode vir vazio). */
export type Pessoa = { codigo: number | null; nome: string };

export type PremioNaPartida = {
  premio: Premio;
  /** A bola em que saiu. Nulo: ninguém levou. */
  bola: number | null;
  /** Com bola e sem ganhador, o empate não chegou a ser decidido. */
  ganhador: Pessoa | null;
  empatados: Pessoa[];
  /** Fecharam também, mas já tinham ganhado. */
  deFora: Pessoa[];
  /** Como foi o desempate, se houve um no telão. */
  jogo: Jogo | null;
};

export type CartelaNaPartida = Pessoa & {
  id: string;
  numeros: number[];
  /** Os números marcados no fim da rodada. */
  marcados: number[];
  automarcacao: boolean;
  entregueEm: string;
};

export type Partida = {
  /** Como o evento se chamava. */
  evento: string;
  modo: Modo;
  totalBolas: number;
  /** O que vai no centro das cartelas do evento. */
  centro: Centro;
  regras: Regras;
  /** `automatico` nulo: bola de antes de isso ser anotado. */
  bolas: { numero: number; ordem: number; em: string; automatico: boolean | null }[];
  cartelas: CartelaNaPartida[];
  premios: PremioNaPartida[];
};

/** "Ana (cartela 12)", "Ana", "sem nome" */
export const nomeDaPessoa = ({ nome, codigo }: Pessoa) => (codigo === null ? nome || 'sem nome' : `${nome} (cartela ${codigo})`);

/** Quando a rodada começou e a última bola dela, em ISO. Nulos se nenhuma bola saiu. */
export const inicioEFim = ({ bolas }: Pick<Partida, 'bolas'>) => ({ comecou: bolas[0]?.em ?? null, terminou: bolas.at(-1)?.em ?? null });
