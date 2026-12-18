import { CHAVES_JOGOS, ehJogo, type ChaveJogo } from './catalogo';
import { FORMATOS, NIVEIS, NOME_NIVEL } from './jogos/campo-minado';

/**
 * O placar: cada partida terminada vira uma linha (quem jogou, o jogo, o modo, se ganhou, o tempo ou os pontos), e o placar
 * de cada jogo e modo sai da conta sobre essas linhas. Aqui só as regras. As partidas ficam no banco, que soma o resumo de
 * cada pessoa (src/server/placar.ts); o aparelho guarda só as que ainda não subiram (src/app/jogos/partida.ts).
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

/** O máximo que o servidor aceita numa partida. Passando disso, é engano (ou trapaça). */
export const MAXIMO_PONTOS = 1_000_000_000;
export const MAXIMO_SEGUNDOS = 1_000_000;
/** Antes disso o placar não existia. */
const INICIO_DO_PLACAR = Date.UTC(2024, 0, 1);

/** A partida que o navegador manda para o banco: a mesma, sem o jogador (quem jogou vem da sessão). */
export type PartidaEnviada = Omit<PartidaJogada, 'jogador'>;

/** Confere uma partida mandada ao servidor. Aceita uma folga de 5 minutos no relógio do aparelho. */
export function ehPartidaEnviada(x: unknown, agora = Date.now()): x is PartidaEnviada {
  if (typeof x !== 'object' || x === null) return false;
  const p = x as Record<string, unknown>;
  if (!ehPartidaJogada({ ...p, jogador: { id: null, nome: '' } })) return false;
  const em = Date.parse(p.em as string);
  return (
    (p.pontos === null || (p.pontos as number) <= MAXIMO_PONTOS) &&
    (p.segundos === null || (p.segundos as number) <= MAXIMO_SEGUNDOS) &&
    em >= INICIO_DO_PLACAR &&
    em <= agora + 5 * 60_000
  );
}

/**
 * O que o placar precisa de cada pessoa em cada jogo e modo. É o que o banco soma (src/server/placar.ts), para o ranking
 * não ler partida por partida; `resumir` faz a mesma conta sobre uma lista de partidas.
 */
export type Resumo = {
  jogo: ChaveJogo;
  modo: string;
  /** O nome do modo na partida mais nova que tinha um, e quando foi. */
  nomeModo: string;
  nomeModoEm: string | null;
  jogador: Jogador;
  partidas: number;
  vitorias: number;
  /** O menor tempo entre as vitórias, e a primeira vez que foi feito. */
  melhorTempo: number | null;
  melhorTempoEm: string | null;
  /** A maior pontuação, ganhando ou não, e a primeira vez que foi feita. */
  melhorPontos: number | null;
  melhorPontosEm: string | null;
  primeiraEm: string;
  ultimaEm: string;
  ultimaVitoriaEm: string | null;
};

export function resumir(partidas: PartidaJogada[]): Resumo[] {
  const resumos = new Map<string, Resumo>();
  // Na ordem em que foram jogadas: "a primeira vez" e "a mais nova" dependem dela.
  for (const p of [...partidas].sort((a, b) => a.em.localeCompare(b.em))) {
    const chave = `${chaveDoJogador(p.jogador)}|${p.jogo}|${p.modo}`;
    const r: Resumo = resumos.get(chave) ?? {
      jogo: p.jogo,
      modo: p.modo,
      nomeModo: '',
      nomeModoEm: null,
      jogador: p.jogador,
      partidas: 0,
      vitorias: 0,
      melhorTempo: null,
      melhorTempoEm: null,
      melhorPontos: null,
      melhorPontosEm: null,
      primeiraEm: p.em,
      ultimaEm: p.em,
      ultimaVitoriaEm: null,
    };
    const tempo = p.venceu && p.segundos !== null && (r.melhorTempo === null || p.segundos < r.melhorTempo);
    const pontos = p.pontos !== null && (r.melhorPontos === null || p.pontos > r.melhorPontos);
    resumos.set(chave, {
      ...r,
      jogador: p.jogador,
      ...(p.nomeModo ? { nomeModo: p.nomeModo, nomeModoEm: p.em } : {}),
      partidas: r.partidas + 1,
      vitorias: r.vitorias + (p.venceu ? 1 : 0),
      ...(tempo ? { melhorTempo: p.segundos, melhorTempoEm: p.em } : {}),
      ...(pontos ? { melhorPontos: p.pontos, melhorPontosEm: p.em } : {}),
      ultimaEm: p.em,
      ultimaVitoriaEm: p.venceu ? p.em : r.ultimaVitoriaEm,
    });
  }
  return [...resumos.values()];
}

/** Um placar com partidas: o jogo, o modo e quantas partidas tem. Na ordem do catálogo e, dentro do jogo, de quem tem mais. */
export type Quadro = { jogo: ChaveJogo; modo: string; nomeModo: string; medida: Medida; partidas: number };

export function quadrosDe(resumos: Resumo[]): Quadro[] {
  const quadros = new Map<string, Quadro>();
  const nomeDe = new Map<string, string>();
  for (const r of resumos) {
    const chave = `${r.jogo}|${r.modo}`;
    const q = quadros.get(chave) ?? { jogo: r.jogo, modo: r.modo, nomeModo: '', medida: medidaDe(r.jogo, r.modo), partidas: 0 };
    // O nome mais novo vale: se o nome de um modo mudar, o placar acompanha.
    const nomeNovo = r.nomeModoEm !== null && r.nomeModoEm >= (nomeDe.get(chave) ?? '');
    if (nomeNovo) nomeDe.set(chave, r.nomeModoEm ?? '');
    quadros.set(chave, { ...q, nomeModo: nomeNovo ? r.nomeModo : q.nomeModo, partidas: q.partidas + r.partidas });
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
export function placarDe(resumos: Resumo[], jogo: ChaveJogo, modo: string): LinhaPlacar[] {
  const medida = medidaDe(jogo, modo);
  const linhas = resumos
    .filter((r) => r.jogo === jogo && r.modo === modo)
    .map((r): LinhaPlacar => {
      const [melhor, em] =
        medida === 'tempo'
          ? [r.melhorTempo, r.melhorTempoEm ?? r.ultimaEm]
          : medida === 'pontos'
            ? [r.melhorPontos, r.melhorPontosEm ?? r.ultimaEm]
            : // Nas vitórias, quando chegou ao número de agora (sem nenhuma, quando começou).
              [r.vitorias, r.ultimaVitoriaEm ?? r.primeiraEm];
      return { chave: chaveDoJogador(r.jogador), jogador: r.jogador, melhor, partidas: r.partidas, vitorias: r.vitorias, em };
    });
  const ordem = (a: LinhaPlacar, b: LinhaPlacar) => {
    if (a.melhor === null || b.melhor === null) return a.melhor === null ? (b.melhor === null ? 0 : 1) : -1;
    if (a.melhor !== b.melhor) return medida === 'tempo' ? a.melhor - b.melhor : b.melhor - a.melhor;
    // Nas vitórias, quem precisou de menos partidas para chegar lá.
    if (medida === 'vitorias' && a.partidas !== b.partidas) return a.partidas - b.partidas;
    return a.em.localeCompare(b.em);
  };
  return linhas.sort(ordem);
}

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
export function rankingDe(resumos: Resumo[], categoria: Categoria): LinhaRanking[] {
  type Soma = { jogador: Jogador; vitorias: number; partidas: number; primeira: string; ultimaVitoria: string | null };
  const somas = new Map<string, Soma>();
  for (const r of resumos) {
    if (!daCategoria(categoria, r.jogo)) continue;
    const chave = chaveDoJogador(r.jogador);
    const s = somas.get(chave) ?? { jogador: r.jogador, vitorias: 0, partidas: 0, primeira: r.primeiraEm, ultimaVitoria: null };
    const venceuDepois = r.ultimaVitoriaEm !== null && (s.ultimaVitoria === null || r.ultimaVitoriaEm > s.ultimaVitoria);
    somas.set(chave, {
      jogador: r.jogador,
      vitorias: s.vitorias + r.vitorias,
      partidas: s.partidas + r.partidas,
      primeira: r.primeiraEm < s.primeira ? r.primeiraEm : s.primeira,
      ultimaVitoria: venceuDepois ? r.ultimaVitoriaEm : s.ultimaVitoria,
    });
  }
  return [...somas.entries()]
    .map(([chave, s]) => ({
      chave,
      jogador: s.jogador,
      vitorias: s.vitorias,
      partidas: s.partidas,
      // Quando chegou ao número de vitórias de agora (sem nenhuma, quando começou).
      em: s.ultimaVitoria ?? s.primeira,
    }))
    .sort((a, b) => b.vitorias - a.vitorias || a.partidas - b.partidas || a.em.localeCompare(b.em));
}
