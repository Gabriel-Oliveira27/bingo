/**
 * O que dá prêmio e quem leva. Cada forma de ganhar que estiver valendo é um prêmio à parte, de uma pessoa só: sai para
 * quem completar primeiro, e o sorteio segue, com as mesmas cartelas, para o próximo. TypeScript puro, sem banco.
 */

/** Do mais fácil para o mais difícil de sair. */
export const PREMIOS = ['linha', 'coluna', 'cantos', 'diagonal', 'linha-coluna', 'x', 'z', 'cheia'] as const;
export type Premio = (typeof PREMIOS)[number];
/** Saíram da configuração. Um evento antigo que já tinha continua com eles. */
export const PREMIOS_ANTIGOS: readonly Premio[] = ['cantos', 'diagonal'];

export const NOME_PREMIO: Record<Premio, string> = {
  linha: 'Linha',
  coluna: 'Coluna',
  cantos: 'Quatro cantos',
  diagonal: 'Uma diagonal',
  'linha-coluna': 'Linha + coluna',
  x: 'Diagonais (X)',
  z: 'Z',
  cheia: 'Cartela completa',
};
/** O que completar, em poucas palavras. */
export const EXPLICA_PREMIO: Record<Premio, string> = {
  linha: 'Qualquer uma das cinco deitadas',
  coluna: 'Qualquer uma das cinco em pé',
  cantos: 'Os quatro números das pontas',
  diagonal: 'Qualquer uma das duas',
  'linha-coluna': 'Uma deitada e uma em pé, juntas',
  x: 'As duas diagonais juntas',
  z: 'O desenho do Z da Zenir',
  cheia: 'Todos os números',
};
/** O nome no meio de uma frase: "ganhou com uma linha", "ainda vale o Z". */
const NA_FRASE: Record<Premio, string> = {
  linha: 'uma linha',
  coluna: 'uma coluna',
  cantos: 'os quatro cantos',
  diagonal: 'uma diagonal',
  'linha-coluna': 'a linha + coluna',
  x: 'as diagonais (X)',
  z: 'o Z',
  cheia: 'a cartela completa',
};

const CINCO = [0, 1, 2, 3, 4];
/** Casas da grade, de 0 a 24, em ordem de linha. */
export const TODAS = Array.from({ length: 25 }, (_, i) => i);
const LINHAS = CINCO.map((l) => CINCO.map((c) => l * 5 + c));
const COLUNAS = CINCO.map((c) => CINCO.map((l) => l * 5 + c));
const DESCE = CINCO.map((i) => i * 6);
const SOBE = CINCO.map((i) => 4 + i * 4);

/** Junta linhas num desenho só, sem repetir a casa em que elas se cruzam. */
const juntar = (...linhas: number[][]) => [...new Set(linhas.flat())].sort((a, b) => a - b);

/** Cada desenho que leva o prêmio: basta completar um deles. O primeiro é o que aparece de exemplo. */
export const DESENHOS: Record<Premio, number[][]> = {
  linha: LINHAS,
  coluna: COLUNAS,
  cantos: [[0, 4, 20, 24]],
  diagonal: [DESCE, SOBE],
  // Qualquer linha com qualquer coluna: 25 pares.
  'linha-coluna': LINHAS.flatMap((l) => COLUNAS.map((c) => juntar(l, c))),
  x: [juntar(DESCE, SOBE)],
  // O Z da Zenir: a primeira linha, a última e a diagonal que liga o fim de uma ao começo da outra.
  z: [juntar(LINHAS[0], SOBE, LINHAS[4])],
  cheia: [TODAS],
};

/* ─────────────── O que está valendo no evento ─────────────── */

/** O que se ganha em cada prêmio ("Fogão"). Opcional: sem ele, o aviso diz só a forma de ganhar. */
export type Brindes = Partial<Record<Premio, string>>;
export const MAX_BRINDE = 60;

export type Regras = { premios: Premio[]; brindes: Brindes };

/** Como as regras ficam no banco: a lista dos prêmios e, no fim, os brindes que tiverem nome. */
export type RegrasGravadas = (string | { brindes: Brindes })[];

/** Só os prêmios marcados que têm brinde escrito, com o texto limpo. */
function limparBrindes(brutos: unknown, premios: Premio[]): Brindes {
  if (typeof brutos !== 'object' || brutos === null) return {};
  return Object.fromEntries(
    premios.flatMap((p) => {
      const texto = (brutos as Record<string, unknown>)[p];
      const limpo = typeof texto === 'string' ? texto.replace(/[\p{Cc}\p{Cs}]/gu, ' ').trim().replace(/\s+/g, ' ') : '';
      return limpo ? [[p, Array.from(limpo).slice(0, MAX_BRINDE).join('')]] : [];
    }),
  );
}

/** Lê as regras gravadas no evento. Sem nada que sirva, vale a cartela completa. */
export function lerRegras(gravado: unknown): Regras {
  const lista: unknown[] = Array.isArray(gravado) ? gravado : [];
  const achados = PREMIOS.filter((p) => lista.includes(p));
  const premios: Premio[] = achados.length ? achados : ['cheia'];
  const guardados = lista.find((x): x is { brindes: unknown } => typeof x === 'object' && x !== null && 'brindes' in x);
  return { premios, brindes: limparBrindes(guardados?.brindes, premios) };
}

/** A lista que vai para o banco. */
export function gravarRegras(r: { premios: Premio[]; brindes?: unknown }): RegrasGravadas {
  const premios = PREMIOS.filter((p) => r.premios.includes(p));
  const brindes = limparBrindes(r.brindes, premios);
  return [...premios, ...(Object.keys(brindes).length ? [{ brindes }] : [])];
}

/** Se valem os mesmos prêmios. */
export const mesmosPremios = (a: Premio[], b: Premio[]) => PREMIOS.every((p) => a.includes(p) === b.includes(p));

/** Por que as escolhas não servem, ou null se servem. */
export function problemaNasRegras(r: unknown): string | null {
  const { premios } = (r ?? {}) as { premios?: unknown };
  return Array.isArray(premios) && PREMIOS.some((p) => premios.includes(p)) ? null : 'Marque pelo menos um prêmio.';
}

/** "Ana, Bia e Caio" */
export const listar = (nomes: string[]) => (nomes.length < 2 ? nomes.join('') : `${nomes.slice(0, -1).join(', ')} e ${nomes.at(-1)}`);

/** "uma linha, o Z e a cartela completa", para o meio de uma frase. */
export const nomesDosPremios = (premios: Premio[]) => listar(premios.map((p) => NA_FRASE[p]));

/** "Ana ganhou Caixa de bombom", "Ana ganhou!". Sem nome (cartelas impressas), só o que saiu, se tiver nome. */
export const fraseDoGanhador = (nome?: string, brinde?: string) => (nome ? `${nome} ganhou${brinde ? ` ${brinde}` : '!'}` : (brinde ?? ''));

/** Para quem viu duas cartelas fecharem juntas e só uma levar. Vazio sem empate. */
export function fraseDoEmpate(outros: string[]) {
  if (!outros.length) return '';
  return `Empatou com ${outros.length > 3 ? `outras ${outros.length} pessoas` : listar(outros)}. O desempate foi por sorteio.`;
}

/* ─────────────── Uma cartela e um prêmio ─────────────── */

type Saiu = { has(numero: number): boolean };

/** Cada desenho que serve para o prêmio, com os números desta cartela que ainda faltam nele. */
const caminhos = (numeros: number[], saiu: Saiu, premio: Premio) =>
  DESENHOS[premio].map((grupo) => ({ grupo, falta: grupo.map((i) => numeros[i]).filter((n) => n && !saiu.has(n)) }));

export type AvaliacaoPremio = {
  /** Quantos números faltam no caminho mais curto até o prêmio. */
  faltam: number;
  numerosFaltando: number[];
  /** Bola em que a cartela completou, ou null. */
  bola: number | null;
  /** Índices da grade do que fechou, ou do que está mais perto de fechar. */
  grupo: number[];
};

/**
 * Avalia a cartela para um prêmio contra os números sorteados (mapa número → ordem em que saiu). Quem decide é o
 * sorteio, não as marcações do jogador: quem esquecer de marcar ganha do mesmo jeito.
 */
export function avaliarPremio(numeros: number[], ordem: ReadonlyMap<number, number>, premio: Premio): AvaliacaoPremio {
  let melhor = { falta: [] as number[], faltam: Infinity, bola: Infinity, grupo: [] as number[] };
  for (const { grupo, falta } of caminhos(numeros, ordem, premio)) {
    const faltam = falta.length;
    if (faltam > melhor.faltam) continue;
    const bola = faltam ? Infinity : Math.max(...grupo.map((i) => ordem.get(numeros[i]) ?? 0));
    if (faltam < melhor.faltam || bola < melhor.bola) melhor = { falta, faltam, bola, grupo };
  }
  return {
    faltam: melhor.faltam,
    numerosFaltando: [...melhor.falta].sort((a, b) => a - b),
    bola: melhor.faltam ? null : melhor.bola,
    grupo: melhor.grupo,
  };
}

/** Números que, saindo agora, completam o prêmio nesta cartela. Vazio também quando ela já completou. */
export function numerosQueCompletam(numeros: number[], saiu: Saiu, premio: Premio) {
  const todos = caminhos(numeros, saiu, premio);
  if (todos.some(({ falta }) => falta.length === 0)) return [];
  return [...new Set(todos.flatMap(({ falta }) => (falta.length === 1 ? falta : [])))];
}

/* ─────────────── A rodada: quem leva cada prêmio ─────────────── */

export type CartelaNaRodada = {
  id: string;
  numeros: number[];
  /**
   * Quantas bolas já tinham saído quando a cartela foi entregue. Ela só ganha com uma bola depois dessas: quem chega no
   * meio da rodada não toma um prêmio que já saiu.
   */
  desde: number;
};

/** Um prêmio na rodada: a bola em que saiu e o id da cartela que levou, ou nulos enquanto está valendo. */
export type SituacaoPremio = { premio: Premio; bola: number | null; ganhador: string | null };
export type ResultadoPremio = SituacaoPremio & {
  /** Quem completou na mesma bola e perdeu o desempate. */
  empatados: string[];
};

/** A bola em que a cartela completou o prêmio, valendo só depois de entregue. Null se ainda não. */
function completouNa({ numeros, desde }: CartelaNaRodada, ordem: ReadonlyMap<number, number>, premio: Premio) {
  const { bola } = avaliarPremio(numeros, ordem, premio);
  if (bola === null) return null;
  const valeu = Math.max(bola, desde + 1);
  return valeu <= ordem.size ? valeu : null;
}

/** Um número qualquer, mas sempre o mesmo para o mesmo texto (FNV-1a com a mistura final do MurmurHash3). */
function sorte(texto: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < texto.length; i++) h = Math.imul(h ^ texto.charCodeAt(i), 0x01000193);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

/**
 * Quem levou cada prêmio. Leva uma pessoa só: a que completa primeiro. Se várias completam na mesma bola, sai no sorteio
 * entre elas. O sorteio é uma conta sobre as bolas que saíram e o id da cartela: ninguém sabe o resultado antes da bola,
 * e o telão, a central e os celulares chegam sempre ao mesmo nome sem precisar guardar nada.
 */
export function apurarPremios(cartelas: CartelaNaRodada[], ordem: ReadonlyMap<number, number>, premios: Premio[]): ResultadoPremio[] {
  const bolas = [...ordem].sort((a, b) => a[1] - b[1]).map(([numero]) => numero);
  return premios.map((premio) => {
    const completaram = cartelas.flatMap((c) => {
      const bola = completouNa(c, ordem, premio);
      return bola === null ? [] : [{ id: c.id, bola }];
    });
    if (!completaram.length) return { premio, bola: null, ganhador: null, empatados: [] };
    const bola = completaram.reduce((m, c) => Math.min(m, c.bola), Infinity);
    const ateAqui = bolas.slice(0, bola).join();
    const [ganhador, ...empatados] = completaram
      .filter((c) => c.bola === bola)
      .map(({ id }) => ({ id, sorte: sorte(`${premio}|${ateAqui}|${id}`) }))
      .sort((a, b) => a.sorte - b.sorte || (a.id < b.id ? -1 : 1))
      .map(({ id }) => id);
    return { premio, bola, ganhador, empatados };
  });
}

/** Os prêmios que ainda podem sair. Vazio: a rodada está decidida. */
export const premiosEmJogo = (situacao: SituacaoPremio[]): Premio[] => situacao.filter((s) => s.bola === null).map((s) => s.premio);

export type Vitoria = {
  premio: Premio;
  bola: number;
  /** Índices da grade do que fechou. */
  grupo: number[];
};

export type ProgressoCartela = {
  /** Números da cartela que já saíram. */
  acertos: number;
  /** Os prêmios que esta cartela levou, do menor para o maior. */
  vitorias: Vitoria[];
  /** Todos os prêmios já saíram: não há mais o que disputar nesta rodada. */
  acabou: boolean;
  /** O prêmio em jogo mais perto de sair para esta cartela. Com a rodada decidida, o maior prêmio. */
  alvo: Premio;
  /** Quantos números faltam para ele. */
  faltam: number;
  numerosFaltando: number[];
};

/** Em que pé está uma cartela: o que já levou e quanto falta para o próximo prêmio em jogo. */
export function progressoDaCartela(cartela: CartelaNaRodada, ordem: ReadonlyMap<number, number>, situacao: SituacaoPremio[]): ProgressoCartela {
  const vitorias = situacao.flatMap(({ premio, bola, ganhador }) =>
    bola !== null && ganhador === cartela.id ? [{ premio, bola, grupo: avaliarPremio(cartela.numeros, ordem, premio).grupo }] : [],
  );
  const emJogo = premiosEmJogo(situacao);
  const acabou = emJogo.length === 0;
  const maisPerto = (acabou ? [situacao[situacao.length - 1].premio] : emJogo)
    .map((premio) => ({ premio, ...avaliarPremio(cartela.numeros, ordem, premio) }))
    .reduce((m, a) => (a.faltam < m.faltam ? a : m));
  return {
    acertos: cartela.numeros.filter((n) => n && ordem.has(n)).length,
    vitorias,
    acabou,
    alvo: maisPerto.premio,
    faltam: maisPerto.faltam,
    numerosFaltando: maisPerto.numerosFaltando,
  };
}

type Classificavel = Pick<ProgressoCartela, 'acabou' | 'faltam' | 'acertos'> & { vitorias: Pick<Vitoria, 'premio'>[] };

/** O maior prêmio que a cartela levou, como posição em PREMIOS. -1: nenhum. */
const maiorPremio = ({ vitorias }: Classificavel) => Math.max(-1, ...vitorias.map((v) => PREMIOS.indexOf(v.premio)));

/** Ordem do placar: quem falta menos, depois mais acertos. Com a rodada decidida, quem ganhou vem antes, pelo maior prêmio. */
export function compararPlacar(a: Classificavel, b: Classificavel) {
  return (a.acabou && b.acabou && maiorPremio(b) - maiorPremio(a)) || a.faltam - b.faltam || b.acertos - a.acertos;
}
