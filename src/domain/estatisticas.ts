/**
 * Raio-x da rodada: números que contam a história do jogo para a conferência e para o telão.
 * TypeScript puro; recebe as cartelas e a ordem das bolas.
 */
import { avaliarCartela, GRUPOS, LETRAS, letraDo, type Padrao, porColuna } from './bingo';

export type CartelaParaEstatistica = { id: string; nome: string; numeros: number[]; marcados: number[] };

export type Estatisticas = {
  bolas: number;
  totalBolas: number;
  /** Quantas pessoas faltavam N números (no padrão mais adiantado) no momento do primeiro BINGO, ou agora. */
  distribuicao: { faltam: number; pessoas: number }[];
  /** Momento usado na distribuição: a bola do primeiro BINGO, ou a última bola. */
  momento: number;
  /** Quem ficou a um número quando alguém ganhou (ou está a um agora). */
  naTrave: { nome: string; numero: number }[];
  /**
   * Número que mais pessoas esperam: conta cada cartela (ainda sem BINGO) que fica completa ou a um número dele, em
   * qualquer das formas valendo. Uma cartela conta uma vez por número, mesmo que ele sirva para duas linhas dela.
   */
  bolaDeOuro: { numero: number; pessoas: number } | null;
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

export function calcularEstatisticas(
  cartelas: CartelaParaEstatistica[],
  bolas: number[],
  padroes: Padrao[],
  totalBolas: number,
): Estatisticas {
  const agora = ordemAte(bolas, bolas.length);
  const avaliadas = cartelas.map((c) => ({ c, p: avaliarCartela(c.numeros, agora, padroes) }));
  const primeiro = avaliadas
    .filter((a) => a.p.ganhou)
    .reduce<number | null>((m, a) => (m === null || a.p.ganhouNaBola! < m ? a.p.ganhouNaBola! : m), null);
  const momento = primeiro ?? bolas.length;
  const naqueleMomento = ordemAte(bolas, momento);

  const contagem = new Map<number, number>();
  const naTrave: Estatisticas['naTrave'] = [];
  const esperados = new Map<number, number>();
  const formas = padroes.length ? padroes : (['cheia'] as Padrao[]);
  for (const { c, p: atual } of avaliadas) {
    const p = avaliarCartela(c.numeros, naqueleMomento, padroes);
    contagem.set(p.faltam, (contagem.get(p.faltam) ?? 0) + 1);
    if (p.faltam === 1) naTrave.push({ nome: c.nome, numero: p.numerosFaltando[0] });
    if (atual.ganhou) continue;
    const dela = new Set<number>();
    for (const forma of formas)
      for (const grupo of GRUPOS[forma]) {
        const faltando = grupo.map((i) => c.numeros[i]).filter((n) => n && !agora.has(n));
        if (faltando.length <= 2) faltando.forEach((n) => dela.add(n));
      }
    dela.forEach((n) => esperados.set(n, (esperados.get(n) ?? 0) + 1));
  }

  const bolaDeOuro = [...esperados.entries()]
    .sort((a, b) => b[1] - a[1] || a[0] - b[0])
    .map(([numero, pessoas]) => ({ numero, pessoas }))[0] ?? null;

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
    distribuicao: [...contagem.entries()].sort((a, b) => a[0] - b[0]).map(([faltam, pessoas]) => ({ faltam, pessoas })),
    momento,
    naTrave,
    bolaDeOuro,
    porLetra,
    maiorSeca,
    atencao: taxas.length ? taxas.reduce((s, t) => s + t, 0) / taxas.length : null,
  };
}

/**
 * Números que, se saírem agora, dão BINGO para alguém: número → quantas cartelas fecham com ele. Olha todas as formas de
 * ganhar, porque uma cartela pode estar a um número por uma linha e por uma coluna ao mesmo tempo.
 */
export function numerosQueFecham(cartelas: { numeros: number[] }[], bolas: Iterable<number>, padroes: Padrao[]) {
  const saiu = new Set(bolas);
  const formas = padroes.length ? padroes : (['cheia'] as Padrao[]);
  const fecha = new Map<number, number>();
  for (const { numeros } of cartelas) {
    const dela = new Set<number>();
    let ganhou = false;
    for (const forma of formas)
      for (const grupo of GRUPOS[forma]) {
        const faltando = grupo.map((i) => numeros[i]).filter((n) => n && !saiu.has(n));
        if (faltando.length === 0) ganhou = true;
        else if (faltando.length === 1) dela.add(faltando[0]);
      }
    if (!ganhou) dela.forEach((n) => fecha.set(n, (fecha.get(n) ?? 0) + 1));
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
