/**
 * O que dá prêmio e quem leva. Cada forma de ganhar que estiver valendo é um prêmio à parte, de uma pessoa só: sai para
 * quem completar primeiro, e o sorteio segue, com as mesmas cartelas, para o próximo. TypeScript puro, sem banco.
 */
import { INDICE_LIVRE } from './bingo';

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

/**
 * Quem já ganhou um prêmio pode ganhar outro?
 * - 'pode': continua disputando tudo.
 * - 'nao-pode': um prêmio por pessoa. O próximo fica para quem ainda não ganhou.
 * - 'perde-empate': pode, mas se fechar na mesma bola que alguém que ainda não ganhou, o prêmio é da outra pessoa.
 */
export const REPETIR = ['pode', 'nao-pode', 'perde-empate'] as const;
export type Repetir = (typeof REPETIR)[number];
export const NOME_REPETIR: Record<Repetir, string> = {
  pode: 'Pode ganhar de novo',
  'nao-pode': 'Um prêmio por pessoa',
  'perde-empate': 'Pode, mas perde o empate',
};
export const EXPLICA_REPETIR: Record<Repetir, string> = {
  pode: 'Quem ganhou continua disputando todos os outros.',
  'nao-pode': 'Quem ganhou não leva mais nenhum. Os próximos são de quem ainda não ganhou.',
  'perde-empate': 'Quem ganhou ainda disputa, mas, se fechar na mesma bola que alguém sem prêmio, quem leva é a outra pessoa.',
};
/** Que prêmios contam como "já ganhou": os do evento todo ou só os da rodada. */
export const ALCANCES = ['evento', 'rodada'] as const;
export type Alcance = (typeof ALCANCES)[number];
export const NOME_ALCANCE: Record<Alcance, string> = { evento: 'Em todas as rodadas do evento', rodada: 'Só na rodada' };

export type Regras = { premios: Premio[]; brindes: Brindes; repetir: Repetir; alcance: Alcance };

/** Como as regras ficam no banco: a lista dos prêmios e, no fim, o que fugir do padrão (brindes com nome, quem pode repetir). */
export type RegrasGravadas = (string | { brindes: Brindes; repetir?: Repetir; alcance?: Alcance })[];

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
  const guardados = lista.find(
    (x): x is { brindes: unknown; repetir?: unknown; alcance?: unknown } => typeof x === 'object' && x !== null && 'brindes' in x,
  );
  return {
    premios,
    brindes: limparBrindes(guardados?.brindes, premios),
    repetir: REPETIR.find((x) => x === guardados?.repetir) ?? 'pode',
    alcance: ALCANCES.find((x) => x === guardados?.alcance) ?? 'evento',
  };
}

/** A lista que vai para o banco. */
export function gravarRegras(r: { premios: Premio[]; brindes?: unknown; repetir?: unknown; alcance?: unknown }): RegrasGravadas {
  const premios = PREMIOS.filter((p) => r.premios.includes(p));
  const brindes = limparBrindes(r.brindes, premios);
  const repetir = REPETIR.find((x) => x === r.repetir && x !== 'pode');
  const alcance = ALCANCES.find((x) => x === r.alcance && x !== 'evento');
  const foraDoPadrao = Object.keys(brindes).length > 0 || repetir || alcance;
  return [...premios, ...(foraDoPadrao ? [{ brindes, ...(repetir && { repetir }), ...(alcance && { alcance }) }] : [])];
}

/** Se as duas decidem do mesmo jeito quem ganha o quê. O nome do que se ganha não conta. */
export function mesmaDisputa(a: Regras, b: Regras) {
  return (
    PREMIOS.every((p) => a.premios.includes(p) === b.premios.includes(p)) &&
    a.repetir === b.repetir &&
    (a.repetir === 'pode' || a.alcance === b.alcance)
  );
}

/**
 * Quantas bolas precisam ter saído, no mínimo, para alguém fechar o prêmio: o centro livre já vem marcado. Com cartelas
 * de papel, o sistema não vê a cartela, mas isto ele sabe: com 6 bolas ninguém fechou a cartela completa.
 */
export const minimoDeBolas = (premio: Premio) => Math.min(...DESENHOS[premio].map((casas) => casas.filter((i) => i !== INDICE_LIVRE).length));

/** Por que o prêmio ainda não pode ter saído com tantas bolas, ou null se pode. */
export function cedoDemais(premio: Premio, bolas: number): string | null {
  const minimo = minimoDeBolas(premio);
  return bolas >= minimo ? null : `Com ${bolas === 1 ? '1 bola' : `${bolas} bolas`} ninguém fecha ${NA_FRASE[premio]}: precisa de pelo menos ${minimo}.`;
}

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

/** Para quem viu duas cartelas fecharem juntas e só uma levar. `como`: "na corrida de bolinhas". Vazio sem empate. */
export function fraseDoEmpate(outros: string[], como = 'no sorteio') {
  return outros.length ? `Empatou com ${outros.length > 3 ? `outras ${outros.length} pessoas` : listar(outros)} e ganhou ${como}.` : '';
}

/** Para quem viu outra cartela fechar também e não levar, por já ter ganhado. Vazio se não houve. */
export function fraseDosDeFora(nomes: string[]) {
  if (!nomes.length) return '';
  const quem = nomes.length > 3 ? `Outras ${nomes.length} pessoas` : listar(nomes);
  return `${quem} também ${nomes.length > 1 ? 'fecharam, mas já tinham' : 'fechou, mas já tinha'} ganhado.`;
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

/**
 * Um prêmio na rodada: a bola em que saiu e o id da cartela que levou, ou nulos enquanto está valendo. Com bola e sem
 * ganhador, houve empate e o desempate ainda não foi feito.
 */
export type SituacaoPremio = { premio: Premio; bola: number | null; ganhador: string | null };
export type ResultadoPremio = SituacaoPremio & {
  /** Quem fechou na mesma bola e perdeu o desempate. Enquanto ele não é feito, todo mundo que empatou. */
  empatados: string[];
  /** Quem fechou até essa bola, mas não podia levar por já ter ganhado outro. */
  deFora: string[];
};

/** Houve empate e ninguém levou ainda. */
export const esperaDesempate = (s: SituacaoPremio) => s.bola !== null && s.ganhador === null;

/** Um empate já decidido: de todos que fecharam nesta bola, quem levou. */
export type Desempate = { premio: Premio; bola: number; ganhador: string };

/** O que mais conta para saber quem leva, além das cartelas e das bolas. */
export type Disputa = {
  repetir?: Repetir;
  /** Quem chegou a esta rodada já tendo ganhado um prêmio que conta. */
  jaGanharam?: Iterable<string>;
  desempates?: readonly Desempate[];
  /** Bolas de antes do desempate no telão. Nelas o empate saía de uma conta, na hora, e continua valendo o mesmo nome. */
  antigas?: { has(bola: number): boolean };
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

/** O desempate de antes do telão: uma conta sobre as bolas que saíram e o id de cada cartela. */
const desempateAntigo = (premio: Premio, ateAqui: string, ids: string[]) =>
  ids
    .map((id) => ({ id, sorte: sorte(`${premio}|${ateAqui}|${id}`) }))
    .sort((a, b) => a.sorte - b.sorte || (a.id < b.id ? -1 : 1))[0].id;

/**
 * Quem levou cada prêmio. Leva uma pessoa só: a que completa primeiro, entre as que ainda podem ganhar. Se várias
 * completam na mesma bola, o prêmio espera o desempate do telão, e o resultado dele vem em `desempates`.
 *
 * Os prêmios são resolvidos na ordem em que saem, porque um muda quem pode levar o seguinte. Quando a mesma bola dá mais
 * de um:
 * - um prêmio por pessoa: o maior primeiro, para quem fechou os dois ficar com o melhor;
 * - quem já ganhou perde o empate: primeiro os que não têm empate, para saber quem chega nele já tendo ganhado.
 */
export function apurarPremios(
  cartelas: CartelaNaRodada[],
  ordem: ReadonlyMap<number, number>,
  premios: Premio[],
  { repetir = 'pode', jaGanharam = [], desempates = [], antigas }: Disputa = {},
): ResultadoPremio[] {
  const bolas = [...ordem].sort((a, b) => a[1] - b[1]).map(([numero]) => numero);
  const completaram = new Map(
    premios.map((premio) => [
      premio,
      cartelas.flatMap((c) => {
        const bola = completouNa(c, ordem, premio);
        return bola === null ? [] : [{ id: c.id, bola }];
      }),
    ]),
  );
  const ganharam = new Set(jaGanharam);
  const resultado = new Map<Premio, ResultadoPremio>();

  /** O prêmio na primeira bola em que alguém que pode levar completou, e quem disputa. */
  const proximaVez = (premio: Premio) => {
    const todos = completaram.get(premio)!;
    const podem = repetir === 'nao-pode' ? todos.filter((c) => !ganharam.has(c.id)) : todos;
    if (!podem.length) return [];
    const bola = podem.reduce((m, c) => Math.min(m, c.bola), Infinity);
    const juntos = podem.filter((c) => c.bola === bola).map((c) => c.id);
    const semPremio = juntos.filter((id) => !ganharam.has(id));
    const disputam = repetir === 'perde-empate' && semPremio.length ? semPremio : juntos;
    const deFora = todos.filter((c) => c.bola <= bola && !disputam.includes(c.id)).map((c) => c.id);
    return [{ premio, bola, disputam, deFora }];
  };
  type Vez = ReturnType<typeof proximaVez>[number];
  const maiorAntes = (a: Vez, b: Vez) => PREMIOS.indexOf(b.premio) - PREMIOS.indexOf(a.premio);
  const naMesmaBola: Record<Repetir, (a: Vez, b: Vez) => number> = {
    pode: () => 0,
    'nao-pode': maiorAntes,
    'perde-empate': (a, b) => Number(a.disputam.length > 1) - Number(b.disputam.length > 1) || maiorAntes(a, b),
  };

  for (;;) {
    const [vez] = premios
      .filter((p) => !resultado.has(p))
      .flatMap(proximaVez)
      .sort((a, b) => a.bola - b.bola || naMesmaBola[repetir](a, b));
    if (!vez) break;
    const { premio, bola, disputam, deFora } = vez;
    const decidido = () => {
      if (antigas?.has(bola)) return desempateAntigo(premio, bolas.slice(0, bola).join(), disputam);
      return desempates.findLast((d) => d.premio === premio && d.bola === bola && disputam.includes(d.ganhador))?.ganhador ?? null;
    };
    const ganhador = disputam.length === 1 ? disputam[0] : decidido();
    resultado.set(premio, { premio, bola, ganhador, empatados: disputam.filter((id) => id !== ganhador), deFora });
    if (ganhador) ganharam.add(ganhador);
    // Sem saber quem leva este, não dá para saber quem ainda pode levar os próximos.
    else if (repetir !== 'pode') break;
  }
  return premios.map((premio) => resultado.get(premio) ?? { premio, bola: null, ganhador: null, empatados: [], deFora: [] });
}

/** Quem não disputa mais nada nesta rodada: com um prêmio por pessoa, quem já tem o seu. */
export function foraDaDisputa(situacao: SituacaoPremio[], { repetir = 'pode', jaGanharam = [] }: Disputa): Set<string> {
  if (repetir !== 'nao-pode') return new Set();
  return new Set([...jaGanharam, ...situacao.flatMap((s) => s.ganhador ?? [])]);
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
  /** Ainda há prêmio em jogo, mas esta cartela já ganhou e não pode levar outro. */
  fora: boolean;
  /** O prêmio em jogo mais perto de sair para esta cartela. Com a rodada decidida, o maior prêmio. */
  alvo: Premio;
  /** Quantos números faltam para ele. */
  faltam: number;
  numerosFaltando: number[];
};

/** Em que pé está uma cartela: o que já levou e quanto falta para o próximo prêmio em jogo. */
export function progressoDaCartela(
  cartela: CartelaNaRodada,
  ordem: ReadonlyMap<number, number>,
  situacao: SituacaoPremio[],
  deFora: { has(id: string): boolean } = new Set<string>(),
): ProgressoCartela {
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
    fora: !acabou && deFora.has(cartela.id),
    alvo: maisPerto.premio,
    faltam: maisPerto.faltam,
    numerosFaltando: maisPerto.numerosFaltando,
  };
}

/** Se a cartela ainda pode levar algum prêmio nesta rodada. */
export const disputando = (p: Pick<ProgressoCartela, 'acabou' | 'fora'>) => !p.acabou && !p.fora;

type Classificavel = Pick<ProgressoCartela, 'acabou' | 'fora' | 'faltam' | 'acertos'> & { vitorias: Pick<Vitoria, 'premio'>[] };

/** O maior prêmio que a cartela levou, como posição em PREMIOS. -1: nenhum. */
const maiorPremio = ({ vitorias }: Classificavel) => Math.max(-1, ...vitorias.map((v) => PREMIOS.indexOf(v.premio)));

/**
 * Ordem do placar: quem falta menos, depois mais acertos, e no fim quem já ganhou e não disputa mais. Com a rodada
 * decidida, quem ganhou vem antes, pelo maior prêmio.
 */
export function compararPlacar(a: Classificavel, b: Classificavel) {
  return (a.acabou && b.acabou && maiorPremio(b) - maiorPremio(a)) || Number(a.fora) - Number(b.fora) || a.faltam - b.faltam || b.acertos - a.acertos;
}
