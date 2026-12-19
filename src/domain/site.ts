import { CHAVES_JOGOS, ehJogo, JOGOS, type ChaveJogo } from './catalogo';

/** O nome do site. Aparece nas abas do navegador, na marca e nos avisos. */
export const NOME_SITE = 'ArcadeZ';

/**
 * O clima do site. No 'natal' a fita vira papel de presente, o topo da cartela ganha o "de natal", as bolas da abertura
 * do telão descem penduradas como enfeites e o BINGO toca "Jingle Bells". Os jogos de passar o tempo não mudam.
 */
export const TEMAS = ['normal', 'natal'] as const;
export type Tema = (typeof TEMAS)[number];
export const ehTema = (x: unknown): x is Tema => TEMAS.some((t) => t === x);
export const NOME_TEMA: Record<Tema, string> = { normal: 'Normal', natal: 'Natal' };

/* ─────────────── A tela inicial ─────────────── */

/** As seções da tela inicial, na ordem em que aparecem. Quem administra escolhe o que vai em cada uma. */
export const SECOES = ['destaque', 'novos', 'semana', 'adicionados'] as const;
export type Secao = (typeof SECOES)[number];
export const ehSecao = (x: unknown): x is Secao => SECOES.some((s) => s === x);
export const NOME_SECAO: Record<Secao, string> = {
  destaque: 'Em destaque',
  novos: 'Novos jogos',
  semana: 'Destaque da semana',
  adicionados: 'Jogos adicionados',
};
export const SOBRE_SECAO: Record<Secao, string> = {
  destaque: 'No carrossel do alto, um de cada vez.',
  novos: 'Com o selo “Novo”.',
  semana: 'Abre a fileira dos novos, com o selo “Destaque da semana”. Só o primeiro aparece.',
  adicionados: 'O resto. Um jogo novo no catálogo entra aqui sozinho.',
};

/** O que vai para a tela inicial: os jogos do catálogo e o bingo. */
export type ItemVitrine = ChaveJogo | 'bingo';
export const ITENS_VITRINE: ItemVitrine[] = ['bingo', ...CHAVES_JOGOS];
export const ehItemVitrine = (x: unknown): x is ItemVitrine => ITENS_VITRINE.some((i) => i === x);

/** Os itens de cada seção, na ordem em que aparecem. */
export type Vitrine = Record<Secao, ItemVitrine[]>;
export const VITRINE_PADRAO: Vitrine = {
  destaque: ['bingo', 'jogo-pixel', 'paciencia'],
  novos: ['zas', 'domino', 'pife', 'forca', 'spider'],
  semana: ['casa-cheia'],
  adicionados: ['campo-minado'],
};

/** Um recado curto no cartão de um jogo ("Novas fases", "Retrô"), escolhido em Administrar › Tela inicial. */
export type Selos = Partial<Record<ItemVitrine, string>>;
export const SELO_MAX = 18;
export const SELOS_PADRAO: Selos = { 'jogo-pixel': 'Novas fases', paciencia: 'Retrô' };

/** Confere os selos vindos do banco ou da tela: só jogos que existem, texto curto. Nunca salvos: os do começo. */
export function lerSelos(x: unknown): Selos {
  if (typeof x !== 'object' || x === null) return { ...SELOS_PADRAO };
  const selos: Selos = {};
  for (const [item, texto] of Object.entries(x)) {
    const limpo = typeof texto === 'string' ? texto.replace(/\s+/g, ' ').trim().slice(0, SELO_MAX) : '';
    if (ehItemVitrine(item) && limpo) selos[item] = limpo;
  }
  return selos;
}

/**
 * Arruma uma vitrine vinda do banco ou da tela: cada item fica numa seção só (a primeira em que aparece), o que não existe
 * sai, e o que faltar (um jogo que acabou de entrar no catálogo) vai para o fim de "Jogos adicionados".
 */
export function lerVitrine(x: unknown): Vitrine {
  if (typeof x !== 'object' || x === null) return lerVitrine(VITRINE_PADRAO);
  const vistos = new Set<ItemVitrine>();
  const vitrine = { destaque: [], novos: [], semana: [], adicionados: [] } as Vitrine;
  for (const secao of SECOES) {
    const lista: unknown = (x as Record<string, unknown>)[secao];
    if (!Array.isArray(lista)) continue;
    for (const item of lista) {
      if (!ehItemVitrine(item) || vistos.has(item)) continue;
      vistos.add(item);
      vitrine[secao].push(item);
    }
  }
  vitrine.adicionados.push(...ITENS_VITRINE.filter((i) => !vistos.has(i)));
  return vitrine;
}

/** Em que seção o item está. */
export const secaoDe = (vitrine: Vitrine, item: ItemVitrine): Secao => SECOES.find((s) => vitrine[s].includes(item)) ?? 'adicionados';

/** Leva o item para a seção (no fim dela), ou sobe e desce dentro da mesma. */
export function moverNaVitrine(vitrine: Vitrine, item: ItemVitrine, para: Secao | 'subir' | 'descer'): Vitrine {
  const de = secaoDe(vitrine, item);
  const nova = { ...vitrine, [de]: vitrine[de].filter((i) => i !== item) } as Vitrine;
  if (ehSecao(para)) {
    nova[para] = [...nova[para], item];
    return nova;
  }
  const lista = vitrine[de];
  const i = lista.indexOf(item);
  const j = para === 'subir' ? i - 1 : i + 1;
  if (j < 0 || j >= lista.length) return vitrine;
  const trocada = [...lista];
  [trocada[i], trocada[j]] = [trocada[j], trocada[i]];
  return { ...vitrine, [de]: trocada };
}

/* ─────────────── O nome e o resumo de cada jogo ─────────────── */

export const NOME_MAX = 24;
export const RESUMO_MAX = 110;
/** Os nomes de sempre. */
export const NOMES_PADRAO = { bingo: 'Bingo 3D', ...Object.fromEntries(CHAVES_JOGOS.map((c) => [c, JOGOS[c].nome])) } as Record<ItemVitrine, string>;

/** Nomes e resumos trocados em Administrar › Jogos. O que não está aqui é o de sempre. */
export type Nomes = Partial<Record<ItemVitrine, string>>;
export type Resumos = Partial<Record<ChaveJogo, string>>;

export const nomeDe = (site: { nomes: Nomes }, item: ItemVitrine) => site.nomes[item] ?? NOMES_PADRAO[item];
export const resumoDe = (site: { resumos: Resumos }, jogo: ChaveJogo) => site.resumos[jogo] ?? JOGOS[jogo].resumo;

/** Arruma os textos vindos do banco ou da tela: só jogos que existem, sem espaço sobrando, curtos. Vazio ou igual ao de sempre: o de sempre. */
function lerTextos<K extends ItemVitrine>(x: unknown, serve: (k: unknown) => k is K, max: number, padrao: (k: K) => string): Partial<Record<K, string>> {
  const textos: Partial<Record<K, string>> = {};
  if (typeof x !== 'object' || x === null) return textos;
  for (const [k, texto] of Object.entries(x)) {
    const limpo = typeof texto === 'string' ? texto.replace(/\s+/g, ' ').trim().slice(0, max).trim() : '';
    if (serve(k) && limpo && limpo !== padrao(k)) textos[k] = limpo;
  }
  return textos;
}
export const lerNomes = (x: unknown): Nomes => lerTextos(x, ehItemVitrine, NOME_MAX, (i) => NOMES_PADRAO[i]);
export const lerResumos = (x: unknown): Resumos => lerTextos(x, ehJogo, RESUMO_MAX, (j) => JOGOS[j].resumo);

/* ─────────────── O site ─────────────── */

/** O que o administrador ajusta no site. */
export type Site = {
  tema: Tema;
  /** Jogos que não aparecem no site. */
  desligados: ChaveJogo[];
  /** Jogos abertos a quem não tem usuário. Vazio: ninguém entra como convidado. */
  convidados: ChaveJogo[];
  /** O que vai em cada seção da tela inicial. */
  vitrine: Vitrine;
  /** Um recado no cartão de alguns jogos. */
  selos: Selos;
  /** O nome de alguns jogos, trocado. */
  nomes: Nomes;
  /** O resumo de alguns jogos, trocado. */
  resumos: Resumos;
};
export const SITE_PADRAO: Site = {
  tema: 'normal',
  desligados: [],
  convidados: ['campo-minado', 'paciencia'],
  vitrine: VITRINE_PADRAO,
  selos: SELOS_PADRAO,
  nomes: {},
  resumos: {},
};

/** O que o convidado pode jogar agora: um jogo desligado não aparece para ninguém. */
export const jogosDoConvidado = (site: Site) => site.convidados.filter((c) => !site.desligados.includes(c));

/** Confere um ajuste vindo do banco ou da tela. O que não serve é ignorado. */
export function lerSite(linhas: Partial<Record<keyof Site, unknown>>): Site {
  const jogos = (qual: 'desligados' | 'convidados') => {
    const lista = linhas[qual];
    return Array.isArray(lista) ? CHAVES_JOGOS.filter((c) => lista.includes(c)) : SITE_PADRAO[qual];
  };
  return {
    tema: ehTema(linhas.tema) ? linhas.tema : SITE_PADRAO.tema,
    desligados: jogos('desligados'),
    convidados: jogos('convidados'),
    vitrine: lerVitrine(linhas.vitrine),
    selos: lerSelos(linhas.selos),
    nomes: lerNomes(linhas.nomes),
    resumos: lerResumos(linhas.resumos),
  };
}
