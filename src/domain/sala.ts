/**
 * Uma sala ao vivo: os lugares, quem está neles, a rodada e o placar. Vale para o dominó, o Pife, a forca e o Zás; as regras de
 * cada um ficam em src/domain/jogos. Quem falta é completado pelo computador, e a sala anda sozinha: cada espera tem um `prazo`,
 * e `avancar` faz o que for a hora de fazer. TypeScript puro: cada passo devolve uma sala nova.
 */

import { sorteadorSeguro, type Sorteador } from './bingo';
import { darDomino, escolherPedra, jogarPedra, mesmoTime, verDomino, type Domino } from './jogos/domino';
import { chutar, darForca, dizer, jogadaNaForca, porPalavra, verForca, type Forca } from './jogos/forca';
import { bater, comprar, darPife, descartar, jogadaDoComputador, podeBater, verPife, type Pife } from './jogos/pife';
import * as zas from './jogos/zas';
import { limparNome } from './nome';
import { ehReacao, type ChaveReacao } from './reacoes';

/* ─────────────── O que dá para escolher ─────────────── */

export const JOGOS_DE_SALA = ['domino', 'pife', 'forca', 'zas'] as const;
export type JogoDeSala = (typeof JOGOS_DE_SALA)[number];
export const ehJogoDeSala = (x: unknown): x is JogoDeSala => JOGOS_DE_SALA.some((j) => j === x);

/**
 * Lugares possíveis, a quantos pontos se joga e quanto cada um tem para jogar. O primeiro de cada lista é o sugerido. O Pife
 * e a forca vão até dez; o dominó e o Zás, até quatro.
 */
export const FORMATOS_DE_SALA = {
  domino: { vagas: [4, 3, 2], ate: [6, 3, 10], vezMs: 40_000 },
  pife: { vagas: [4, 2, 3, 5, 6, 7, 8, 9, 10], ate: [3, 5, 1], vezMs: 60_000 },
  forca: { vagas: [4, 2, 3, 5, 6, 7, 8, 9, 10], ate: [5, 3, 10], vezMs: 40_000 },
  zas: { vagas: [4, 2, 3], ate: [3, 5, 1], vezMs: 40_000 },
} as const satisfies Record<JogoDeSala, { vagas: readonly number[]; ate: readonly number[]; vezMs: number }>;

/** O máximo de lugares numa sala do jogo. */
export const maisLugares = (jogo: JogoDeSala) => Math.max(...FORMATOS_DE_SALA[jogo].vagas);

export type Opcoes = {
  vagas: number;
  /** A partida acaba quando alguém chega a tantos pontos. */
  ate: number;
  /** Dominó de quatro em duplas: quem senta de frente joga junto. */
  duplas: boolean;
  /** Forca: a palavra é posta por quem está na sala, um a cada rodada. Senão, sai da lista do jogo. */
  turma: boolean;
  /** Zás: o que vale nesta sala. As salas abertas antes de dar para escolher não têm: valem as de sempre. */
  regras?: zas.RegrasZas;
};

/** Pensar numa palavra e escrever leva mais tempo que dizer uma letra. */
export const ESCREVER_MS = 90_000;

/** Confere as escolhas vindas da tela. O que não serve vira o sugerido. */
export function lerOpcoes(jogo: JogoDeSala, bruto: unknown): Opcoes {
  const { vagas, ate } = FORMATOS_DE_SALA[jogo];
  const x = (bruto ?? {}) as Partial<Record<keyof Opcoes, unknown>>;
  const quantas = vagas.find((v) => v === x.vagas) ?? vagas[0];
  return {
    vagas: quantas,
    ate: ate.find((v) => v === x.ate) ?? ate[0],
    duplas: jogo === 'domino' && quantas === 4 && x.duplas === true,
    turma: jogo === 'forca' && x.turma === true,
    ...(jogo === 'zas' ? { regras: zas.lerRegras(x.regras) } : {}),
  };
}

export const TAMANHO_NICK = 16;
/** O nick como vai aparecer na mesa, ou '' se não sobrou nenhuma letra ou número. */
export function limparNick(bruto: unknown) {
  const nick = [...limparNome(bruto)].slice(0, TAMANHO_NICK).join('').trim();
  return /[\p{L}\p{N}]/u.test(nick) ? nick : '';
}

/** Sem vogais, 0/O nem 1/I/L: não forma palavra e dá para ditar. */
const LETRAS_DO_CODIGO = 'BCDFGHJKMNPQRSTVWXZ23456789';
export const novoCodigo = (sortear: Sorteador = sorteadorSeguro) => Array.from({ length: 5 }, () => LETRAS_DO_CODIGO[sortear(LETRAS_DO_CODIGO.length)]).join('');
/** O código como foi digitado ou colado, ou null se não pode ser um. */
export function lerCodigo(bruto: unknown) {
  const codigo = typeof bruto === 'string' ? bruto.trim().toUpperCase() : '';
  return codigo.length === 5 && [...codigo].every((c) => LETRAS_DO_CODIGO.includes(c)) ? codigo : null;
}

/**
 * Os jogadores do computador têm nome de produto da loja. O número é o desenho (nível em PRODUTOS, da Casa cheia). Há um
 * para cada lugar da maior mesa.
 */
export const COMPUTADORES = [
  { nome: 'Geladeira', figura: 7 },
  { nome: 'Sofá', figura: 8 },
  { nome: 'Ventilador', figura: 1 },
  { nome: 'Fogão', figura: 5 },
  { nome: 'Lavadora', figura: 6 },
  { nome: 'Cama', figura: 9 },
  { nome: 'TV', figura: 4 },
  { nome: 'Micro-ondas', figura: 3 },
  { nome: 'Liquidificador', figura: 2 },
  { nome: 'Casinha', figura: 10 },
] as const;

/* ─────────────── A sala ─────────────── */

export type Lugar = {
  id: string;
  nome: string;
  /** Hash do segredo do aparelho. Nulo: é o computador. */
  dono: string | null;
  /** O desenho do computador. */
  figura: number | null;
  /** Deixou o tempo acabar: o computador joga por ela até voltar. */
  ausente: boolean;
  /** Já quer a próxima rodada. */
  pronto: boolean;
};

export const FASES = ['espera', 'jogando', 'intervalo', 'fim'] as const;
export type Fase = (typeof FASES)[number];

type Base = {
  opcoes: Opcoes;
  lugares: Lugar[];
  /** Id do lugar de quem cuida da sala. */
  anfitriao: string;
  fase: Fase;
  rodada: number;
  /** Pontos de cada lugar. Em duplas os dois têm os mesmos. */
  placar: number[];
  /** Quem abre a próxima rodada. Nulo na primeira. */
  comeca: number | null;
  /** Quando a sala anda sozinha (ms). Nulo: só quando alguém fizer alguma coisa. */
  prazo: number | null;
  /** As últimas reações, da mais antiga à mais nova. Não existe nas salas abertas antes das reações. */
  reacoes?: Reacao[];
};
/** Uma reação de alguém da mesa ("Uau!", uma carinha). `lugar` é o id do lugar, que não muda quando alguém sai; `n` só cresce. */
export type Reacao = { n: number; lugar: string; qual: ChaveReacao; em: number };
export type Sala = Base &
  (
    | { jogo: 'domino'; partida: Domino | null }
    | { jogo: 'pife'; partida: Pife | null }
    | { jogo: 'forca'; partida: Forca | null }
    | { jogo: 'zas'; partida: zas.Zas | null }
  );

/** Com a sala cheia, o tempo de todos se verem antes de começar. */
export const LARGADA_MS = 5_000;
/** O computador pensa um pouco, para dar tempo de ver a jogada anterior. */
const COMPUTADOR_MS = { domino: 1_300, pife: 1_000, forca: 1_900, zas: 1_100 };
/** A carta do lixo fica um instante para quem quiser bater com ela, antes de o computador pegar. */
const OLHAR_O_LIXO_MS = 2_200;
export const INTERVALO_MS = 20_000;
/** Cada um reage no máximo uma vez a cada tanto. */
export const REAGIR_MS = 900;
/** Por quanto tempo uma reação ainda vai para quem consulta a sala. */
export const REACAO_VALE_MS = 6_000;
const REACOES_GUARDADAS = 12;

const pessoa = (l: Lugar) => l.dono !== null;
const presente = (l: Lugar) => l.dono !== null && !l.ausente;

const sentar = (id: string, nome: string, dono: string): Lugar => ({ id, nome, dono, figura: null, ausente: false, pronto: false });

export type Ids = () => string;

export function criarSala(jogo: JogoDeSala, opcoes: Opcoes, nome: string, dono: string, novoId: Ids): Sala {
  const id = novoId();
  return {
    jogo,
    opcoes,
    lugares: [sentar(id, nome, dono)],
    anfitriao: id,
    fase: 'espera',
    rodada: 0,
    placar: [],
    comeca: null,
    prazo: null,
    partida: null,
  };
}

/** Um computador com nome que ninguém na sala está usando. */
function computador(lugares: Lugar[], id: string): Lugar {
  const livre = COMPUTADORES.find((c) => !lugares.some((l) => l.nome === c.nome)) ?? COMPUTADORES[0];
  return { id, nome: livre.nome, dono: null, figura: livre.figura, ausente: false, pronto: false };
}

export const lugarDe = (s: Sala, dono: string | null) => (dono === null ? -1 : s.lugares.findIndex((l) => l.dono === dono));

const trocar = (s: Sala, n: number, lugar: Lugar): Sala => ({ ...s, lugares: s.lugares.map((l, i) => (i === n ? lugar : l)) });

/** Quem chega pega uma vaga. Com a partida andando, pega o lugar de um computador, com a mão e os pontos dele. */
export function entrarNaSala(s: Sala, nome: string, dono: string, agora: number, novoId: Ids): Sala | string {
  if (lugarDe(s, dono) >= 0) return s;
  if (!nome) return 'Escreva um nick, com pelo menos uma letra ou número.';
  const igual = (l: Lugar) => l.nome.toLocaleLowerCase('pt-BR') === nome.toLocaleLowerCase('pt-BR');
  if (s.lugares.some((l) => pessoa(l) && igual(l))) return 'Já tem alguém com esse nick na sala. Escolha outro.';
  if (s.fase === 'espera') {
    if (s.lugares.length >= s.opcoes.vagas) return 'A sala está cheia.';
    const lugares = [...s.lugares, sentar(novoId(), nome, dono)];
    return { ...s, lugares, prazo: lugares.length === s.opcoes.vagas ? agora + LARGADA_MS : null };
  }
  const n = s.lugares.findIndex((l) => !pessoa(l));
  if (n < 0) return 'A sala está cheia. Dá para assistir por aqui.';
  // Se todo mundo tinha saído, quem chega passa a cuidar da sala.
  const id = s.lugares[n].id;
  const anfitriao = s.lugares.some(pessoa) ? s.anfitriao : id;
  return marcarPrazo({ ...trocar(s, n, sentar(id, nome, dono)), anfitriao }, agora);
}

/** A pessoa do lugar `n` sai (ou é tirada). Com a partida andando, o computador assume a mão dela. */
function desocupar(s: Sala, n: number, agora: number, novoId: Ids): Sala {
  const saiu = s.lugares[n];
  const nova: Sala = s.fase === 'espera' ? { ...s, lugares: s.lugares.filter((_, i) => i !== n), prazo: null } : trocar(s, n, computador(s.lugares, novoId()));
  const herdeiro = nova.lugares.find(presente) ?? nova.lugares.find(pessoa);
  if (saiu.id === s.anfitriao && herdeiro) nova.anfitriao = herdeiro.id;
  return nova.fase === 'espera' ? nova : marcarPrazo(nova, agora);
}

/* ─────────────── A sala anda ─────────────── */

/** O próximo lance que o computador faz sozinho: por ele mesmo ou por quem se ausentou. */
function lanceAutomatico(s: Sala): { lugar: number; esperaMs: number } | null {
  if (!s.partida || s.partida.fim) return null;
  const auto = (n: number) => !presente(s.lugares[n]);
  if (s.jogo === 'pife' && s.partida.passo === 'comprar') {
    // A carta do lixo pode fechar o jogo de algum computador, mesmo fora da vez: o primeiro depois de quem descartou.
    for (let i = 0; i < s.lugares.length; i++) {
      const n = (s.partida.vez + i) % s.lugares.length;
      if (auto(n) && podeBater(s.partida, n)) return { lugar: n, esperaMs: OLHAR_O_LIXO_MS };
    }
    const alguemBate = s.lugares.some((_, n) => podeBater(s.partida as Pife, n));
    if (auto(s.partida.vez)) return { lugar: s.partida.vez, esperaMs: alguemBate ? OLHAR_O_LIXO_MS * 2 : COMPUTADOR_MS.pife };
    return null;
  }
  return auto(s.partida.vez) ? { lugar: s.partida.vez, esperaMs: COMPUTADOR_MS[s.jogo] } : null;
}

/** Quanto tempo a pessoa da vez tem agora. */
const tempoDaVez = (s: Sala) => (s.jogo === 'forca' && s.partida?.passo === 'palavra' ? ESCREVER_MS : FORMATOS_DE_SALA[s.jogo].vezMs);

/** Põe o prazo da próxima coisa que acontece sozinha. Quem joga só com o computador não tem pressa. */
function marcarPrazo(s: Sala, agora: number): Sala {
  if (s.fase !== 'jogando' || !s.partida) return s;
  if (s.lugares.every((l) => !pessoa(l))) return { ...s, prazo: null };
  const auto = lanceAutomatico(s);
  if (auto) return { ...s, prazo: agora + auto.esperaMs };
  const sozinho = s.lugares.filter(presente).length < 2;
  return { ...s, prazo: sozinho ? null : agora + tempoDaVez(s) };
}

function darRodada(s: Sala, agora: number, sortear: Sorteador): Sala {
  const base = { fase: 'jogando' as const, rodada: s.rodada + 1, lugares: s.lugares.map((l) => ({ ...l, pronto: false })) };
  const n = s.lugares.length;
  const nova: Sala =
    s.jogo === 'domino'
      ? { ...s, ...base, partida: darDomino(n, s.opcoes.duplas, s.comeca, sortear) }
      : s.jogo === 'pife'
        ? { ...s, ...base, partida: darPife(n, s.comeca, sortear) }
        : s.jogo === 'zas'
          ? { ...s, ...base, partida: zas.darZas(n, s.comeca, sortear, s.opcoes.regras) }
          : { ...s, ...base, partida: darForca(n, s.opcoes.turma, s.comeca, s.partida?.usadas, sortear) };
  return marcarPrazo(nova, agora);
}

const comecar = (s: Sala, agora: number, sortear: Sorteador): Sala =>
  darRodada({ ...s, rodada: 0, comeca: null, placar: s.lugares.map(() => 0) }, agora, sortear);

/** Depois de um lance: se a rodada acabou, soma os pontos e vê se a partida também acabou. */
function depoisDoLance(s: Sala, agora: number): Sala {
  const fim = s.partida?.fim;
  if (!fim) return marcarPrazo(s, agora);
  const ganhou = (n: number) => fim.lugar !== null && mesmoTime(s.opcoes.duplas, n, fim.lugar);
  const placar = s.placar.map((p, n) => p + (ganhou(n) ? fim.pontos : 0));
  const acabou = placar.some((p) => p >= s.opcoes.ate);
  return {
    ...s,
    placar,
    // Na forca cada um abre uma. Nos outros, quem ganhou; se ninguém levou, quem jogou por último.
    comeca: s.jogo === 'forca' ? (s.partida!.abriu + 1) % s.lugares.length : (fim.lugar ?? s.partida!.vez),
    fase: acabou ? 'fim' : 'intervalo',
    prazo: acabou ? null : agora + INTERVALO_MS,
  };
}

/** Faz o que já passou da hora: começa, joga pelo computador, joga por quem demorou, dá a próxima rodada. */
export function avancar(s: Sala, agora: number, sortear: Sorteador = sorteadorSeguro): Sala {
  if (s.prazo === null || agora < s.prazo) return s;
  if (s.fase === 'espera') return comecar(s, agora, sortear);
  if (s.fase === 'intervalo') return darRodada(s, agora, sortear);
  if (s.fase !== 'jogando' || !s.partida) return { ...s, prazo: null };

  const auto = lanceAutomatico(s);
  const lugar = auto?.lugar ?? s.partida.vez;
  // O tempo da pessoa acabou: daqui em diante o computador joga por ela, até ela voltar.
  const base = auto ? s : trocar(s, lugar, { ...s.lugares[lugar], ausente: true });
  return computadorReage(s, depoisDoLance(jogarPeloComputador(base, lugar, sortear), agora), agora);
}

function jogarPeloComputador(s: Sala, lugar: number, sortear: Sorteador): Sala {
  if (s.jogo === 'domino') {
    const { pedra, ponta } = escolherPedra(s.partida!, lugar);
    return { ...s, partida: exigir(jogarPedra(s.partida!, lugar, pedra, ponta)) };
  }
  if (s.jogo === 'forca') {
    const p = s.partida!;
    const lance = jogadaNaForca(p, sortear);
    const nova = lance.tipo === 'palavra' ? porPalavra(p, lugar, null, null, sortear) : lance.tipo === 'chutar' ? chutar(p, lugar, lance.palavra) : dizer(p, lugar, lance.letra);
    return { ...s, partida: exigir(nova) };
  }
  if (s.jogo === 'zas') {
    const p = s.partida!;
    const lance = zas.jogadaDoComputador(p, lugar);
    const nova = lance.tipo === 'jogar' ? zas.jogar(p, lugar, lance.ficha, lance.cor, lance.com) : lance.tipo === 'comprar' ? zas.comprar(p, lugar, sortear) : zas.passar(p, lugar);
    return { ...s, partida: exigir(nova) };
  }
  const lance = jogadaDoComputador(s.partida!, lugar);
  const p = s.partida!;
  const nova = lance.tipo === 'bater' ? bater(p, lugar) : lance.tipo === 'comprar' ? comprar(p, lugar, lance.de, sortear) : descartar(p, lugar, lance.ficha);
  return { ...s, partida: exigir(nova) };
}
/** O computador só faz lance permitido: se não deu, é defeito no código. */
function exigir<P>(r: P | string): P {
  if (typeof r === 'string') throw new Error(`Lance do computador recusado: ${r}`);
  return r;
}

/* ─────────────── O que cada um pede ─────────────── */

/** Um pedido da tela, ainda sem conferir. */
export type Pedido = { tipo?: unknown; [campo: string]: unknown };

/** Aplica o pedido de quem tem o segredo `dono`. Devolve a sala nova ou por que não deu. */
export function pedirNaSala(s: Sala, dono: string, pedido: Pedido, agora: number, novoId: Ids, sortear: Sorteador = sorteadorSeguro): Sala | string {
  const eu = lugarDe(s, dono);
  if (eu < 0) return 'Você não está mais nesta sala.';
  const cuido = s.lugares[eu].id === s.anfitriao;

  switch (pedido.tipo) {
    case 'sair':
      return desocupar(s, eu, agora, novoId);
    case 'tirar': {
      const n = s.lugares.findIndex((l) => l.id === pedido.lugar);
      if (!cuido) return 'Só quem criou a sala pode tirar alguém.';
      if (n < 0 || n === eu || !pessoa(s.lugares[n])) return 'Essa pessoa já saiu.';
      return desocupar(s, n, agora, novoId);
    }
    case 'comecar': {
      if (!cuido) return 'Só quem criou a sala pode começar.';
      if (s.fase !== 'espera') return s;
      const lugares = [...s.lugares];
      if (pedido.completar === true) while (lugares.length < s.opcoes.vagas) lugares.push(computador(lugares, novoId()));
      if (lugares.length < 2) return 'Falta alguém. Chame mais uma pessoa ou complete com o computador.';
      // Em duplas são quatro; com menos gente, cada um joga por si.
      return comecar({ ...s, lugares, opcoes: { ...s.opcoes, duplas: s.opcoes.duplas && lugares.length === 4 } }, agora, sortear);
    }
    case 'voltar':
      return s.lugares[eu].ausente ? marcarPrazo(trocar(s, eu, { ...s.lugares[eu], ausente: false }), agora) : s;
    case 'continuar': {
      if (s.fase !== 'intervalo' || s.lugares[eu].pronto) return s;
      const nova = trocar(s, eu, { ...s.lugares[eu], pronto: true, ausente: false });
      return nova.lugares.filter(presente).every((l) => l.pronto) ? darRodada(nova, agora, sortear) : nova;
    }
    case 'de-novo':
      return s.fase === 'fim' ? comecar(trocar(s, eu, { ...s.lugares[eu], ausente: false }), agora, sortear) : s;
    case 'reagir':
      return reagir(s, eu, pedido.qual, agora);
  }

  if (s.fase !== 'jogando' || !s.partida) return 'A rodada já terminou.';
  const jogou = lanceDaPessoa(s, eu, pedido, sortear);
  if (typeof jogou === 'string') return jogou;
  // Jogou com a própria mão: está de volta.
  return computadorReage(s, depoisDoLance(trocar(jogou, eu, { ...s.lugares[eu], ausente: false }), agora), agora);
}

/** Uma reação vale em qualquer fase e não mexe no jogo nem no relógio. Quem reage rápido demais só não é ouvido. */
function reagir(s: Sala, eu: number, qual: unknown, agora: number): Sala | string {
  if (!ehReacao(qual)) return 'Essa reação não existe.';
  const lugar = s.lugares[eu].id;
  const minha = s.reacoes?.findLast((r) => r.lugar === lugar);
  if (minha && agora - minha.em < REAGIR_MS) return s;
  return anotarReacao(s, lugar, qual, agora);
}

function anotarReacao(s: Sala, lugar: string, qual: ChaveReacao, em: number): Sala {
  const antes = s.reacoes ?? [];
  const n = (antes.at(-1)?.n ?? 0) + 1;
  return { ...s, reacoes: [...antes, { n, lugar, qual, em }].slice(-REACOES_GUARDADAS) };
}

/* ─────────────── O computador reage ─────────────── */

/** Quanto depois do lance sai cada reação do computador: a peça pousa antes. */
export const REAGE_DEPOIS_MS = [900, 1_700] as const;

const COMEMORA: ChaveReacao[] = ['festa', 'rindo', 'boa', 'festa', 'amei'];
const LAMENTA: ChaveReacao[] = ['triste', 'chorando', 'aff', 'que-pena', 'vixe'];
const ESPANTA: ChaveReacao[] = ['uau', 'nossa', 'surpresa'];
const CUMPRIMENTA: ChaveReacao[] = ['boa', 'aff', 'que-pena', 'nossa'];
const SEM_NINGUEM: ChaveReacao[] = ['eita', 'vixe', 'surpresa'];
const PAGOU: ChaveReacao[] = ['eita', 'vixe', 'chorando', 'aff'];
const BLOQUEADO: ChaveReacao[] = ['aff', 'vixe', 'eita', 'triste'];
const TROCADO: ChaveReacao[] = ['surpresa', 'nossa', 'eita', 'aff'];

/** Um sorteio que sai do relógio: as reações não mexem na sequência que embaralha as cartas. */
function sorteDoRelogio(agora: number, rodada: number) {
  let x = (Math.floor(agora) ^ Math.imul(rodada + 1, 0x9e3779b1)) >>> 0 || 1;
  const sortear = (m: number) => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    x >>>= 0;
    return x % m;
  };
  return {
    chance: (porCento: number) => sortear(100) < porCento,
    um: <T>(lista: readonly T[]): T | undefined => (lista.length ? lista[sortear(lista.length)] : undefined),
  };
}

/**
 * Depois de um lance, o computador às vezes reage como gente: comemora quando ganha a rodada, lamenta quando perde, se
 * espanta com uma batida de dois pontos ou mais e, no Zás, reclama quando paga um +4 acumulado, perde a vez no bloqueio ou
 * fica com a mão de outro. No máximo duas reações por
 * lance, e só com gente na mesa para ver. Quem está ausente não reage: o computador só joga por ele.
 */
export function computadorReage(antes: Sala, depois: Sala, agora: number): Sala {
  const p = depois.partida;
  if (!p || !depois.lugares.some(presente)) return depois;
  const robo = (n: number) => !pessoa(depois.lugares[n]);
  const sorte = sorteDoRelogio(agora, depois.rodada);
  const falas: { lugar: number; qual: ChaveReacao }[] = [];
  const falar = (lugar: number | undefined, lista: ChaveReacao[], porCento: number) => {
    if (lugar === undefined || !robo(lugar) || falas.some((f) => f.lugar === lugar) || !sorte.chance(porCento)) return;
    const qual = sorte.um(lista);
    if (qual) falas.push({ lugar, qual });
  };

  if (p.fim && !antes.partida?.fim) {
    const vencedor = p.fim.lugar;
    const lugares = depois.lugares.map((_, n) => n);
    const ganhou = (n: number) => vencedor !== null && mesmoTime(depois.opcoes.duplas, n, vencedor);
    if (vencedor === null) falar(sorte.um(lugares.filter(robo)), SEM_NINGUEM, 35);
    else if (robo(vencedor)) falar(vencedor, COMEMORA, 75);
    else falar(sorte.um(lugares.filter((n) => robo(n) && !ganhou(n))), p.fim.pontos >= 2 ? ESPANTA : CUMPRIMENTA, p.fim.pontos >= 2 ? 70 : 40);
    // Quem perdeu também tem o que dizer.
    if (vencedor !== null) falar(sorte.um(lugares.filter((n) => robo(n) && !ganhou(n))), LAMENTA, 45);
  } else if (depois.jogo === 'zas' && antes.jogo === 'zas') {
    const ultimo = antes.partida?.lances.at(-1)?.n ?? 0;
    const novos = depois.partida!.lances.filter((l) => l.n > ultimo);
    const pagou = novos.find((l) => l.tipo === 'comprou' && l.castigo && l.quantas >= 4);
    falar(pagou?.lugar, PAGOU, 60);
    // Quem perde a vez no bloqueio ou fica com a mão de outro também reclama.
    const baixou = novos.findLast((l) => l.tipo === 'baixou');
    if (baixou?.tipo === 'baixou') {
      falar(baixou.pulou, BLOQUEADO, 35);
      falar(baixou.trocou, TROCADO, 45);
    }
  }

  return falas.reduce((s, f, i) => anotarReacao(s, s.lugares[f.lugar].id, f.qual, agora + REAGE_DEPOIS_MS[i]), depois);
}

function lanceDaPessoa(s: Sala, eu: number, pedido: Pedido, sortear: Sorteador): Sala | string {
  if (s.jogo === 'domino') {
    if (pedido.tipo !== 'jogar') return 'Pedido inválido.';
    const partida = jogarPedra(s.partida!, eu, pedido.pedra, pedido.ponta);
    return typeof partida === 'string' ? partida : { ...s, partida };
  }
  if (s.jogo === 'forca') {
    const partida =
      pedido.tipo === 'letra'
        ? dizer(s.partida!, eu, pedido.letra)
        : pedido.tipo === 'chutar'
          ? chutar(s.partida!, eu, pedido.palavra)
          : pedido.tipo === 'palavra'
            ? porPalavra(s.partida!, eu, pedido.palavra, pedido.dica, sortear)
            : 'Pedido inválido.';
    return typeof partida === 'string' ? partida : { ...s, partida };
  }
  if (s.jogo === 'zas') {
    const partida =
      pedido.tipo === 'jogar'
        ? zas.jogar(s.partida!, eu, pedido.ficha, pedido.cor, pedido.com)
        : pedido.tipo === 'comprar'
          ? zas.comprar(s.partida!, eu, sortear)
          : pedido.tipo === 'passar'
            ? zas.passar(s.partida!, eu)
            : 'Pedido inválido.';
    return typeof partida === 'string' ? partida : { ...s, partida };
  }
  const partida =
    pedido.tipo === 'comprar'
      ? comprar(s.partida!, eu, pedido.de, sortear)
      : pedido.tipo === 'descartar'
        ? descartar(s.partida!, eu, pedido.ficha)
        : pedido.tipo === 'bater'
          ? bater(s.partida!, eu)
          : 'Pedido inválido.';
  return typeof partida === 'string' ? partida : { ...s, partida };
}

/* ─────────────── O que cada um vê ─────────────── */

/** A sala para um aparelho: sem os segredos e sem as cartas dos outros. Quem não está sentado só assiste. */
export function verSala(s: Sala, dono: string | null, agora: number) {
  const n = lugarDe(s, dono);
  const eu = n < 0 ? null : n;
  const vez = s.fase === 'jogando' && s.partida ? s.partida.vez : null;
  // Só se mostra o relógio de gente: o computador não demora.
  const contando = s.fase !== 'jogando' || (vez !== null && presente(s.lugares[vez]));
  return {
    opcoes: s.opcoes,
    fase: s.fase,
    rodada: s.rodada,
    placar: s.placar,
    lugares: s.lugares.map((l) => ({ id: l.id, nome: l.nome, figura: l.figura, pessoa: pessoa(l), ausente: l.ausente, pronto: l.pronto, anfitriao: l.id === s.anfitriao })),
    eu,
    vez,
    /** Quanto a pessoa da vez tem, ao todo. */
    vezMs: tempoDaVez(s),
    restanteMs: s.prazo !== null && contando ? Math.max(0, s.prazo - agora) : null,
    /** Há lugar para quem chegar agora. */
    cabe: s.fase === 'espera' ? s.lugares.length < s.opcoes.vagas : s.lugares.some((l) => !pessoa(l)),
    /** As reações recentes: o lugar de quem reagiu e há quanto tempo (ms), porque o relógio de cada aparelho é outro. */
    reacoes: (s.reacoes ?? []).flatMap((r) => {
      const lugar = s.lugares.findIndex((l) => l.id === r.lugar);
      const ha = agora - r.em;
      return lugar >= 0 && ha < REACAO_VALE_MS ? [{ n: r.n, lugar, qual: r.qual, ha }] : [];
    }),
    ...(s.jogo === 'domino'
      ? { jogo: s.jogo, partida: s.partida && verDomino(s.partida, eu) }
      : s.jogo === 'pife'
        ? { jogo: s.jogo, partida: s.partida && verPife(s.partida, eu) }
        : s.jogo === 'zas'
          ? { jogo: s.jogo, partida: s.partida && zas.verZas(s.partida, eu) }
          : { jogo: s.jogo, partida: s.partida && verForca(s.partida, eu) }),
  };
}
export type VisaoSala = ReturnType<typeof verSala>;
