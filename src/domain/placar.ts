import { CHAVES_JOGOS, ehJogo, type ChaveJogo } from './catalogo';
import { FORMATOS, NIVEIS, NOME_NIVEL } from './jogos/campo-minado';

/**
 * O placar: cada partida terminada vira uma linha (quem jogou, o jogo, o modo, se ganhou, o tempo ou os pontos), e o placar
 * de cada jogo e modo sai da conta sobre essas linhas. Aqui só as regras; onde as partidas ficam guardadas é com quem chama
 * (por enquanto, o próprio aparelho: ver src/app/jogos/partida.ts).
 */

/** Quem jogou. `id` nulo: convidado, ou quem entrou numa sala só com um nick. */
export type Jogador = { id: number | null; nome: string };

export type PartidaJogada = {
  /** Único: a mesma partida não entra duas vezes (a sala, por exemplo, é vista a cada segundo). */
  id: string;
  jogo: ChaveJogo;
  /** A variação que tem placar próprio: o tamanho do campo, a compra, os naipes, a fase. Vazio: o jogo só tem um. */
  modo: string;
  /** O nome do modo, para mostrar ("Fácil", "Compra de 3"). */
  nomeModo: string;
  venceu: boolean;
  pontos: number | null;
  segundos: number | null;
  /** Quando terminou (ISO). */
  em: string;
  jogador: Jogador;
};

/** O que decide o placar de um jogo: o menor tempo ganhando, a maior pontuação ou quem ganhou mais vezes. */
export type Medida = 'tempo' | 'pontos' | 'vitorias';

export function medidaDe(jogo: ChaveJogo, modo: string): Medida {
  if (jogo === 'casa-cheia') return 'pontos';
  // No Jogo Pixel, o arcade ("sem-fim") e a campanha contam quem resgatou mais; cada fase, o menor tempo.
  if (jogo === 'jogo-pixel') return modo === 'sem-fim' || modo === 'campanha' ? 'pontos' : 'tempo';
  if (jogo === 'domino' || jogo === 'pife' || jogo === 'forca') return 'vitorias';
  return 'tempo';
}

export const NOME_MEDIDA: Record<Medida, string> = { tempo: 'Melhor tempo', pontos: 'Melhor pontuação', vitorias: 'Vitórias' };

/** O nome dos modos que os jogos conhecem. Os do Jogo Pixel (as fases) vêm junto com a partida. */
export function nomeDoModo(jogo: ChaveJogo, modo: string): string {
  if (jogo === 'campo-minado') {
    for (const n of NIVEIS) {
      const { deitado, emPe } = FORMATOS[n];
      const tamanho = (f: typeof deitado) => `${f.colunas}x${f.linhas}`;
      if (modo === tamanho(deitado)) return NOME_NIVEL[n];
      if (modo === tamanho(emPe)) return `${NOME_NIVEL[n]}, celular em pé`;
    }
  }
  if (jogo === 'paciencia') return modo === 'compra-3' ? 'Compra de 3' : 'Compra de 1';
  if (jogo === 'spider') return modo === '1' ? '1 naipe' : `${modo} naipes`;
  return '';
}

const ehTexto = (x: unknown, max = 80): x is string => typeof x === 'string' && x.length <= max;
const ehNumeroOuNulo = (x: unknown): x is number | null => x === null || (typeof x === 'number' && Number.isFinite(x) && x >= 0);

/** Confere uma partida lida do armazenamento. O que veio quebrado é ignorado. */
export function ehPartidaJogada(x: unknown): x is PartidaJogada {
  if (typeof x !== 'object' || x === null) return false;
  const p = x as Record<string, unknown>;
  const j = p.jogador as Record<string, unknown> | null;
  return (
    ehTexto(p.id, 120) &&
    ehJogo(p.jogo) &&
    ehTexto(p.modo) &&
    ehTexto(p.nomeModo) &&
    typeof p.venceu === 'boolean' &&
    ehNumeroOuNulo(p.pontos) &&
    ehNumeroOuNulo(p.segundos) &&
    ehTexto(p.em, 40) &&
    !Number.isNaN(Date.parse(p.em)) &&
    typeof j === 'object' &&
    j !== null &&
    (j.id === null || (typeof j.id === 'number' && Number.isInteger(j.id))) &&
    ehTexto(j.nome, 60)
  );
}

/** Quantas partidas o aparelho guarda. Passando disso, saem as mais antigas. */
export const MAXIMO_PARTIDAS = 1000;

/** Acrescenta a partida (a não ser que ela já esteja lá) e corta as mais antigas. */
export function juntarPartida(lista: PartidaJogada[], nova: PartidaJogada, maximo = MAXIMO_PARTIDAS): PartidaJogada[] {
  if (lista.some((p) => p.id === nova.id)) return lista;
  const junta = [...lista, nova];
  return junta.length > maximo ? junta.slice(junta.length - maximo) : junta;
}

/** A mesma pessoa em todas as partidas: pelo usuário; sem usuário, pelo nome. */
export const chaveDoJogador = (j: Jogador) => (j.id !== null ? `u${j.id}` : `n:${j.nome.trim().toLocaleLowerCase('pt-BR')}`);

/** Um placar com partidas: o jogo, o modo e quantas partidas tem. Na ordem do catálogo e, dentro do jogo, de quem tem mais. */
export type Quadro = { jogo: ChaveJogo; modo: string; nomeModo: string; medida: Medida; partidas: number };

export function quadrosDe(partidas: PartidaJogada[]): Quadro[] {
  const quadros = new Map<string, Quadro>();
  for (const p of partidas) {
    const chave = `${p.jogo}|${p.modo}`;
    const q = quadros.get(chave);
    // O nome mais novo vale: se o nome de um modo mudar, o placar acompanha.
    if (q) quadros.set(chave, { ...q, nomeModo: p.nomeModo || q.nomeModo, partidas: q.partidas + 1 });
    else quadros.set(chave, { jogo: p.jogo, modo: p.modo, nomeModo: p.nomeModo, medida: medidaDe(p.jogo, p.modo), partidas: 1 });
  }
  return [...quadros.values()].sort((a, b) => CHAVES_JOGOS.indexOf(a.jogo) - CHAVES_JOGOS.indexOf(b.jogo) || b.partidas - a.partidas);
}

export type LinhaPlacar = {
  chave: string;
  jogador: Jogador;
  /** O tempo, os pontos ou as vitórias. Nulo: jogou, mas ainda não tem marca (no tempo, nunca ganhou). */
  melhor: number | null;
  partidas: number;
  vitorias: number;
  /** Quando fez a melhor marca (ou a última partida, se não tem). */
  em: string;
};

/** O placar de um jogo e modo, do primeiro ao último. Empate: quem chegou lá antes fica na frente. */
export function placarDe(partidas: PartidaJogada[], jogo: ChaveJogo, modo: string): LinhaPlacar[] {
  const medida = medidaDe(jogo, modo);
  const linhas = new Map<string, LinhaPlacar>();
  for (const p of partidas) {
    if (p.jogo !== jogo || p.modo !== modo) continue;
    const chave = chaveDoJogador(p.jogador);
    const antes = linhas.get(chave) ?? { chave, jogador: p.jogador, melhor: null, partidas: 0, vitorias: 0, em: p.em };
    const linha = { ...antes, jogador: p.jogador, partidas: antes.partidas + 1, vitorias: antes.vitorias + (p.venceu ? 1 : 0) };
    const marca = medida === 'tempo' ? (p.venceu ? p.segundos : null) : medida === 'pontos' ? p.pontos : null;
    const melhorou =
      marca !== null && (linha.melhor === null || (medida === 'tempo' ? marca < linha.melhor : marca > linha.melhor));
    if (melhorou) Object.assign(linha, { melhor: marca, em: p.em });
    else if (linha.melhor === null && medida !== 'vitorias') linha.em = p.em;
    if (medida === 'vitorias') Object.assign(linha, { melhor: linha.vitorias, em: p.venceu ? p.em : antes.em });
    linhas.set(chave, linha);
  }
  const ordem = (a: LinhaPlacar, b: LinhaPlacar) => {
    if (a.melhor === null || b.melhor === null) return a.melhor === null ? (b.melhor === null ? 0 : 1) : -1;
    if (a.melhor !== b.melhor) return medida === 'tempo' ? a.melhor - b.melhor : b.melhor - a.melhor;
    // Nas vitórias, quem precisou de menos partidas para chegar lá.
    if (medida === 'vitorias' && a.partidas !== b.partidas) return a.partidas - b.partidas;
    return a.em.localeCompare(b.em);
  };
  return [...linhas.values()].sort(ordem);
}

/** As últimas partidas de alguém, da mais nova para a mais velha. */
export const partidasDe = (partidas: PartidaJogada[], jogador: Jogador, quantas = 20) => {
  const chave = chaveDoJogador(jogador);
  return partidas.filter((p) => chaveDoJogador(p.jogador) === chave).slice(-quantas).reverse();
};

/**
 * Os recordes que os jogos já guardavam no aparelho (antes do placar) viram uma partida cada, para o placar não começar
 * vazio. A chave é a do recorde: 'campo-minado:9x9', 'paciencia:compra-3', 'spider:2' ou 'casa-cheia'.
 */
export function partidaDoRecordeAntigo(chave: string, valor: number, jogador: Jogador, em: string): PartidaJogada | null {
  const [jogo, modo = ''] = chave.split(':');
  if (!ehJogo(jogo) || !['campo-minado', 'paciencia', 'spider', 'casa-cheia'].includes(jogo)) return null;
  if (!Number.isFinite(valor) || valor < 0) return null;
  const pontos = medidaDe(jogo, modo) === 'pontos';
  return {
    id: `recorde-antigo:${chave}:${chaveDoJogador(jogador)}`,
    jogo,
    modo,
    nomeModo: nomeDoModo(jogo, modo),
    venceu: !pontos,
    pontos: pontos ? valor : null,
    segundos: pontos ? null : valor,
    em,
    jogador,
  };
}

/* ─────────────── Ranking do início ─────────────── */

/**
 * As abas do ranking do início. Como cada jogo mede de um jeito (tempo, pontos), o que dá para somar entre jogos é quantas
 * partidas a pessoa ganhou: é a medida das abas. Um jogo pode estar em mais de uma.
 */
export const CATEGORIAS = ['geral', 'cartas', 'ao-vivo', 'acao'] as const;
export type Categoria = (typeof CATEGORIAS)[number];

export const NOME_CATEGORIA: Record<Categoria, string> = { geral: 'Geral', cartas: 'Cartas', 'ao-vivo': 'Ao vivo', acao: 'Ação' };

const JOGOS_DA_CATEGORIA: Record<Exclude<Categoria, 'geral'>, readonly ChaveJogo[]> = {
  cartas: ['paciencia', 'spider', 'pife'],
  'ao-vivo': ['domino', 'pife', 'forca'],
  acao: ['jogo-pixel', 'campo-minado', 'casa-cheia'],
};

export const daCategoria = (c: Categoria, jogo: ChaveJogo) => c === 'geral' || JOGOS_DA_CATEGORIA[c].includes(jogo);

export type LinhaRanking = { chave: string; jogador: Jogador; vitorias: number; partidas: number; em: string };

/**
 * Quem mais ganhou partidas nos jogos da categoria. Empate: quem jogou menos partidas para chegar lá, e depois quem chegou
 * primeiro. Quem jogou e não ganhou nenhuma fica no fim, para aparecer também.
 */
export function rankingDe(partidas: PartidaJogada[], categoria: Categoria): LinhaRanking[] {
  const linhas = new Map<string, LinhaRanking>();
  for (const p of partidas) {
    if (!daCategoria(categoria, p.jogo)) continue;
    const chave = chaveDoJogador(p.jogador);
    const antes = linhas.get(chave) ?? { chave, jogador: p.jogador, vitorias: 0, partidas: 0, em: p.em };
    linhas.set(chave, {
      chave,
      jogador: p.jogador,
      vitorias: antes.vitorias + (p.venceu ? 1 : 0),
      partidas: antes.partidas + 1,
      // Quando chegou ao número de vitórias de agora.
      em: p.venceu ? p.em : antes.em,
    });
  }
  return [...linhas.values()].sort((a, b) => b.vitorias - a.vitorias || a.partidas - b.partidas || a.em.localeCompare(b.em));
}
