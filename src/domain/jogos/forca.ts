/**
 * Forca, para jogar em turma, com uma palavra e um boneco só, de todos. Na vez, a pessoa diz uma letra. Acertou, joga de novo;
 * errou, risca uma parte do boneco e passa a vez. Também dá para chutar a palavra inteira, mas errar custa duas partes. Leva
 * quem completa a palavra; com o boneco pronto, ninguém. A palavra sai de uma lista ou, se a sala quiser, é posta por alguém,
 * que nessa rodada torce contra. TypeScript puro: cada jogada devolve uma partida nova.
 */

import { sorteadorSeguro, type Sorteador } from '../bingo';
import { limparNome } from '../nome';
import { palavras, type PalavraComDica } from './palavras';

/** Cabeça, corpo, dois braços e duas pernas. */
export const PARTES = 6;
/** Quanto custa chutar a palavra errada. */
export const PARTES_DO_CHUTE = 2;
/** Com tantas letras diferentes ainda escondidas, o chute certo vale o dobro. */
export const ESCONDIDAS_PARA_DOBRAR = 3;

export const ALFABETO = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
/** Espaço e hífen já aparecem na folha: ninguém precisa adivinhar. */
export const separa = (c: string) => c === ' ' || c === '-';
/** A letra como se diz: quem diz A acha também o Á e o Ã, e quem diz C acha o Ç. */
export const semAcento = (texto: string) => texto.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase();
const soLetras = (texto: string) => [...semAcento(texto)].filter((c) => ALFABETO.includes(c));

/* ─────────────── A palavra ─────────────── */

/** A maior palavra que cabe numa linha do celular, e a maior expressão. */
export const MAIOR_PALAVRA = 14;
export const MAIOR_EXPRESSAO = 24;
export const MAIOR_DICA = 30;

/** Confere o que a pessoa escreveu. Devolve a palavra pronta ou por que não serve. */
export function lerPalavra(bruto: unknown): { palavra: string } | string {
  const palavra = limparNome(bruto).toLocaleUpperCase('pt-BR').replace(/\s*-\s*/g, '-').replace(/^-+|-+$/g, '');
  const letras = [...palavra].filter((c) => !separa(c));
  if (!letras.length) return 'Escreva uma palavra.';
  if (!letras.every((c) => ALFABETO.includes(semAcento(c)))) return 'Use só letras, espaço e hífen.';
  if (letras.length < 3) return 'A palavra precisa de pelo menos três letras.';
  if (new Set(letras.map(semAcento)).size < 2) return 'A palavra precisa de letras diferentes.';
  if ([...palavra].length > MAIOR_EXPRESSAO) return `Ficou comprida: use no máximo ${MAIOR_EXPRESSAO} letras, contando os espaços.`;
  if (palavra.split(/[ -]/).some((p) => [...p].length > MAIOR_PALAVRA)) return `Cada palavra pode ter até ${MAIOR_PALAVRA} letras.`;
  return { palavra };
}
const lerDica = (bruto: unknown) => [...limparNome(bruto)].slice(0, MAIOR_DICA).join('').trim();

/** Uma palavra da lista que esta sala ainda não viu. Se já viu todas, começa de novo. */
function sortearPalavra(usadas: string[], sortear: Sorteador): PalavraComDica {
  const novas = palavras().filter((p) => !usadas.includes(p.palavra));
  const lista = novas.length ? novas : palavras();
  return lista[sortear(lista.length)];
}

/* ─────────────── A partida ─────────────── */

export type LanceForca = { n: number; lugar: number } & (
  /** Escolheu a palavra da rodada. */
  | { tipo: 'pos' }
  /** Em que casas a letra apareceu. Nenhuma: errou. */
  | { tipo: 'disse'; letra: string; casas: number[] }
  | { tipo: 'chutou'; palavra: string; certo: boolean }
);

export type FimForca = {
  /** Quem levou: quem completou ou chutou certo. Com o boneco pronto, quem pôs a palavra; se foi o jogo, ninguém. */
  lugar: number | null;
  como: 'letra' | 'chute' | 'enforcou';
  pontos: number;
};

export type Forca = {
  /** Com acento. Vazia enquanto ninguém pôs. */
  palavra: string;
  dica: string;
  /** Quem põe a palavra desta rodada. Nulo: é o jogo. */
  autor: number | null;
  /** Quem abriu a rodada: a próxima abre com o seguinte. */
  abriu: number;
  vez: number;
  passo: 'palavra' | 'letras';
  pessoas: number;
  /** As letras que já disseram, na ordem e sem acento, e quem disse cada uma. */
  ditas: { letra: string; lugar: number }[];
  /** Quem riscou cada parte do boneco, da cabeça às pernas. */
  boneco: number[];
  /** As últimas palavras desta sala, para não repetir. */
  usadas: string[];
  lances: LanceForca[];
  fim: FimForca | null;
};

const LANCES = 16;
const LEMBRAR = 80;

/** `turma`: a palavra é de quem abre a rodada, um de cada vez. `antes`: as palavras das rodadas anteriores. */
export function darForca(pessoas: number, turma: boolean, comeca: number | null, antes: string[] = [], sortear: Sorteador = sorteadorSeguro): Forca {
  const abriu = comeca ?? (turma ? 0 : sortear(pessoas));
  const vazia: Forca = { palavra: '', dica: '', autor: turma ? abriu : null, abriu, vez: abriu, passo: 'palavra', pessoas, ditas: [], boneco: [], usadas: antes, lances: [], fim: null };
  return turma ? vazia : comPalavra(vazia, sortearPalavra(antes, sortear));
}

const comPalavra = (p: Forca, { palavra, dica }: PalavraComDica): Forca => ({ ...p, palavra, dica, passo: 'letras', usadas: [...p.usadas, palavra].slice(-LEMBRAR) });

type Solto<T> = T extends unknown ? Omit<T, 'n'> : never;
const anotar = (p: Forca, lance: Solto<LanceForca>) => {
  p.lances = [...p.lances, { n: (p.lances.at(-1)?.n ?? 0) + 1, ...lance } as LanceForca].slice(-LANCES);
};

const foiDita = (p: Pick<Forca, 'ditas'>, letra: string) => p.ditas.some((d) => d.letra === letra);
/** As letras diferentes que ainda não apareceram. */
const escondidas = (p: Forca) => [...new Set(soLetras(p.palavra))].filter((l) => !foiDita(p, l));

/** O próximo, pulando quem pôs a palavra. */
function passarAVez(p: Forca, de: number) {
  p.vez = (de + 1) % p.pessoas;
  if (p.vez === p.autor) p.vez = (p.vez + 1) % p.pessoas;
}

/** Quem errou risca o boneco e passa a vez. Com ele pronto, a forca ganhou. */
function errou(p: Forca, lugar: number, partes: number) {
  p.boneco = [...p.boneco, ...Array.from({ length: partes }, () => lugar)].slice(0, PARTES);
  if (p.boneco.length === PARTES) p.fim = { lugar: p.autor, como: 'enforcou', pontos: p.autor === null ? 0 : 1 };
  else passarAVez(p, lugar);
}

/** Quem abriu a rodada põe a palavra. Sem nenhuma, sai uma da lista. */
export function porPalavra(antes: Forca, lugar: number, bruta?: unknown, dica?: unknown, sortear: Sorteador = sorteadorSeguro): Forca | string {
  if (antes.fim) return 'A rodada já terminou.';
  if (antes.passo !== 'palavra') return 'A palavra já está na mesa.';
  if (antes.autor !== lugar) return 'Quem põe a palavra agora é outra pessoa.';
  let escolhida: PalavraComDica;
  if (bruta === undefined || bruta === null) escolhida = sortearPalavra(antes.usadas, sortear);
  else {
    const lida = lerPalavra(bruta);
    if (typeof lida === 'string') return lida;
    escolhida = { ...lida, dica: lerDica(dica) };
  }
  const p = comPalavra(antes, escolhida);
  anotar(p, { tipo: 'pos', lugar });
  passarAVez(p, lugar);
  return p;
}

/** Por que o lugar não pode jogar agora, ou nulo. */
function barrado(p: Forca, lugar: number) {
  if (p.fim) return 'A rodada já terminou.';
  if (p.passo === 'palavra') return 'Falta a palavra desta rodada.';
  return p.vez === lugar ? null : 'Ainda não é a sua vez.';
}

export function dizer(antes: Forca, lugar: number, letra: unknown): Forca | string {
  const nao = barrado(antes, lugar);
  if (nao) return nao;
  if (typeof letra !== 'string' || !ALFABETO.includes(letra)) return 'Escolha uma letra.';
  if (foiDita(antes, letra)) return `A letra ${letra} já foi.`;
  const p: Forca = { ...antes, ditas: [...antes.ditas, { letra, lugar }] };
  const casas = [...p.palavra].flatMap((c, i) => (semAcento(c) === letra ? [i] : []));
  anotar(p, { tipo: 'disse', lugar, letra, casas });
  if (!casas.length) errou(p, lugar, 1);
  else if (!escondidas(p).length) p.fim = { lugar, como: 'letra', pontos: 1 };
  return p;
}

export function chutar(antes: Forca, lugar: number, bruta: unknown): Forca | string {
  const nao = barrado(antes, lugar);
  if (nao) return nao;
  const letras = soLetras(limparNome(bruta)).join('');
  const certa = soLetras(antes.palavra).join('');
  // Quem errou a conta das letras não perde nada: ainda nem chutou.
  if (letras.length !== certa.length) return `A palavra tem ${certa.length} letras.`;
  const p: Forca = { ...antes };
  const certo = letras === certa;
  anotar(p, { tipo: 'chutou', lugar, palavra: certo ? p.palavra : naForma(letras, p.palavra), certo });
  if (certo) p.fim = { lugar, como: 'chute', pontos: escondidas(p).length >= ESCONDIDAS_PARA_DOBRAR ? 2 : 1 };
  else errou(p, lugar, PARTES_DO_CHUTE);
  return p;
}
/** As letras do chute com os espaços e os hífens da palavra. */
function naForma(letras: string, forma: string) {
  let i = 0;
  return [...forma].map((c) => (separa(c) ? c : letras[i++])).join('');
}

/* ─────────────── O computador ─────────────── */

/** Quanto cada letra aparece em português, por mil. É o que o computador sabe antes de reconhecer a palavra. */
const FREQUENCIA: Record<string, number> = {
  ...{ A: 146, E: 126, O: 107, R: 65, I: 62, S: 60, N: 50, D: 50, M: 47, U: 46, T: 43, C: 39, L: 28, P: 25 },
  ...{ V: 17, G: 13, B: 10, F: 10, H: 10, Z: 5, Q: 4, J: 4, X: 2, K: 0.2, W: 0.1, Y: 0.1 },
};
/** A parte da palavra que precisa estar à mostra para ele reconhecer, como faria uma pessoa. */
const RECONHECE = 0.55;

/**
 * A próxima jogada do computador, só com o que está na folha: ele não olha a palavra. No começo vai pelas letras mais comuns;
 * com mais da metade à mostra, lembra das palavras da lista que cabem ali.
 */
export function jogadaNaForca(p: Forca, sortear: Sorteador = sorteadorSeguro): { tipo: 'palavra' } | { tipo: 'letra'; letra: string } | { tipo: 'chutar'; palavra: string } {
  if (p.passo === 'palavra') return { tipo: 'palavra' };
  const livres = ALFABETO.filter((l) => !foiDita(p, l));
  const folha = casasDe(p);
  const casas = folha.filter((c) => c === null || !separa(c));
  if (casas.filter((c) => c !== null).length / casas.length >= RECONHECE) {
    const cabem = palavras().map((x) => [...x.palavra]).filter((x) => x.length === folha.length && x.every((c, i) => (folha[i] === null ? !separa(c) && livres.includes(semAcento(c)) : c === folha[i])));
    const faltam = [...new Set(cabem.flatMap((x) => x.map(semAcento)))].filter((l) => livres.includes(l));
    if (cabem.length === 1 && faltam.length > 1 && sortear(2)) return { tipo: 'chutar', palavra: cabem[0].join('') };
    if (faltam.length) return { tipo: 'letra', letra: faltam[sortear(faltam.length)] };
  }
  const total = Math.ceil(livres.reduce((s, l) => s + FREQUENCIA[l], 0));
  let ponto = sortear(total);
  return { tipo: 'letra', letra: livres.find((l) => (ponto -= FREQUENCIA[l]) < 0) ?? livres[0] };
}

/* ─────────────── O que cada um vê ─────────────── */

/** A folha: cada casa com a letra, ou nula se ainda está escondida. Quem acertou deixa tudo à mostra. */
function casasDe(p: Forca): (string | null)[] {
  const completa = p.fim !== null && p.fim.como !== 'enforcou';
  return [...p.palavra].map((c) => (completa || separa(c) || foiDita(p, semAcento(c)) ? c : null));
}

/** O que um lugar pode ver. A palavra só vai para quem a pôs e, no fim, para todos. */
export function verForca(p: Forca, lugar: number | null) {
  const sabe = p.fim !== null || (lugar !== null && lugar === p.autor);
  return {
    passo: p.passo,
    autor: p.autor,
    dica: p.dica,
    casas: casasDe(p),
    palavra: sabe && p.palavra ? p.palavra : null,
    ditas: p.ditas,
    boneco: p.boneco,
    lances: p.lances,
    fim: p.fim,
  };
}
export type VisaoForca = ReturnType<typeof verForca>;

/** A letra dita apareceu em alguma casa da folha. */
export const achou = (casas: (string | null)[], letra: string) => casas.some((c) => c !== null && semAcento(c) === letra);
