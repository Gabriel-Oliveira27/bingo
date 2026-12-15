/**
 * Raio-x da rodada: números que contam a história do jogo para a conferência e para o telão.
 * TypeScript puro; recebe as cartelas e a ordem das bolas.
 */
import { LETRAS, letraDo, porColuna } from './bingo';
import { avaliarPremio, numerosQueCompletam, premiosEmJogo, type ResultadoPremio, type SituacaoPremio } from './premios';

export type CartelaParaEstatistica = { id: string; numeros: number[]; marcados: number[] };

export type Estatisticas = {
  bolas: number;
  totalBolas: number;
  /** Quantas cartelas ficaram a um número do último prêmio que saiu, na bola em que ele saiu. */
  naTrave: number;
  /** Quantas bolas saíram por letra. */
  porLetra: { letra: string; bolas: number }[];
  /** Maior sequência de bolas sem sair uma letra. */
  maiorSeca: { letra: string; bolas: number } | null;
  /** Média de números marcados no celular sobre os que já saíram na cartela (0–1). */
  atencao: number | null;
};

/** Mapa número → ordem considerando só as primeiras `ate` bolas. */
function ordemAte(bolas: number[], ate: number) {
  return new Map(bolas.slice(0, ate).map((n, i) => [n, i + 1]));
}

/** Quem ficou a um número do prêmio que saiu por último, na bola em que ele saiu. */
function contarNaTrave(cartelas: CartelaParaEstatistica[], bolas: number[], resultado: ResultadoPremio[]) {
  const ultimo = resultado.reduce<ResultadoPremio | null>((m, r) => (r.bola !== null && r.bola >= (m?.bola ?? 0) ? r : m), null);
  if (!ultimo) return 0;
  const naqueleMomento = ordemAte(bolas, ultimo.bola!);
  return cartelas.filter((c) => avaliarPremio(c.numeros, naqueleMomento, ultimo.premio).faltam === 1).length;
}

export function calcularEstatisticas(
  cartelas: CartelaParaEstatistica[],
  bolas: number[],
  resultado: ResultadoPremio[],
  totalBolas: number,
): Estatisticas {
  const porLetra = LETRAS.map((letra) => ({
    letra,
    bolas: bolas.filter((n) => letraDo(n, totalBolas) === letra).length,
  }));

  let maiorSeca: Estatisticas['maiorSeca'] = null;
  if (bolas.length) {
    for (const letra of LETRAS) {
      let seca = 0;
      let maior = 0;
      for (const n of bolas) {
        seca = letraDo(n, totalBolas) === letra ? 0 : seca + 1;
        maior = Math.max(maior, seca);
      }
      if (!maiorSeca || maior > maiorSeca.bolas) maiorSeca = { letra, bolas: maior };
    }
  }

  const saiu = new Set(bolas);
  const taxas = cartelas
    .map((c) => {
      const saidos = c.numeros.filter((n) => n && saiu.has(n));
      if (!saidos.length) return null;
      const m = new Set(c.marcados);
      return saidos.filter((n) => m.has(n)).length / saidos.length;
    })
    .filter((t): t is number => t !== null);

  return {
    bolas: bolas.length,
    totalBolas,
    naTrave: contarNaTrave(cartelas, bolas, resultado),
    porLetra,
    maiorSeca,
    atencao: taxas.length ? taxas.reduce((s, t) => s + t, 0) / taxas.length : null,
  };
}

/**
 * Números que, se saírem agora, dão um prêmio em jogo para alguém: número → quantas cartelas fecham com ele. Uma cartela
 * conta uma vez por número, mesmo que ele sirva para dois prêmios ou duas linhas dela.
 */
export function numerosQueFecham(cartelas: { numeros: number[] }[], saiu: { has(n: number): boolean }, situacao: SituacaoPremio[]) {
  const emJogo = premiosEmJogo(situacao);
  const fecha = new Map<number, number>();
  for (const { numeros } of cartelas) {
    const dela = new Set(emJogo.flatMap((premio) => numerosQueCompletam(numeros, saiu, premio)));
    dela.forEach((n) => fecha.set(n, (fecha.get(n) ?? 0) + 1));
  }
  return [...fecha.entries()]
    .map(([numero, cartelas]) => ({ numero, cartelas }))
    .sort((a, b) => b.cartelas - a.cartelas || a.numero - b.numero);
}

/** Faixa de números de uma letra, para textos ("B vai de 1 a 10"). */
export function faixaDaLetra(letra: (typeof LETRAS)[number], totalBolas: number) {
  const f = porColuna(totalBolas);
  const c = LETRAS.indexOf(letra);
  return { de: c * f + 1, ate: (c + 1) * f };
}
