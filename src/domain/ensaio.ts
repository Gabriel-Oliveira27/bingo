/**
 * Cenários de ensaio: cartelas de mentira e bolas já sorteadas, montadas para cair num caso que se quer ver no telão
 * (um empate, por exemplo) sem depender da sorte. Só o scripts/ensaio.ts usa, e só no banco deste computador.
 * TypeScript puro: quem confere o cenário é a mesma apuração do jogo (apurarPremios).
 */
import { assinaturaCartela, gerarCartela, INDICE_LIVRE, porColuna } from './bingo';
import { apurarPremios, DESENHOS, type Premio } from './premios';

export type Sorteador = (limite: number) => number;
const aoAcaso: Sorteador = (limite) => Math.floor(Math.random() * limite);

function embaralhar<T>(lista: T[], sortear: Sorteador): T[] {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) {
    const j = sortear(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Linhas (em ordem de linha, de cima para baixo) que cada coluna ocupa: a coluna N não tem o centro livre. */
const casasDaColuna = (c: number) => [0, 1, 2, 3, 4].filter((l) => !(c === 2 && l === 2));

/**
 * Uma cartela com `linha` na linha `l` e o resto ao acaso, com as colunas em ordem crescente como as de verdade: em
 * cada coluna, o número da linha `l` tem os menores em cima e os maiores embaixo. null se não couber.
 */
function cartelaComLinha(total: number, linha: number[], l: number, sortear: Sorteador): number[] | null {
  const faixa = porColuna(total);
  const grade = Array<number>(25).fill(0);
  for (let c = 0; c < 5; c++) {
    const casas = casasDaColuna(c);
    const posicao = casas.indexOf(l);
    const v = linha[c];
    const faixaDaColuna = Array.from({ length: faixa }, (_, i) => c * faixa + i + 1);
    const menores = embaralhar(faixaDaColuna.filter((n) => n < v), sortear).slice(0, posicao);
    const maiores = embaralhar(faixaDaColuna.filter((n) => n > v), sortear).slice(0, casas.length - 1 - posicao);
    if (menores.length < posicao || maiores.length < casas.length - 1 - posicao) return null;
    const coluna = [...menores.sort((a, b) => a - b), v, ...maiores.sort((a, b) => a - b)];
    casas.forEach((linhaDaCasa, i) => (grade[linhaDaCasa * 5 + c] = coluna[i]));
  }
  grade[INDICE_LIVRE] = 0;
  return grade;
}

/** Quantos números de cada desenho dos prêmios ainda não saíram. O centro livre conta como já marcado. */
function faltasPorDesenho(numeros: number[], saiu: ReadonlySet<number>, premios: Premio[]) {
  return premios.flatMap((premio) =>
    DESENHOS[premio].map((casas) => ({ premio, casas, faltam: casas.filter((i) => numeros[i] !== 0 && !saiu.has(numeros[i])) })),
  );
}

export type Cenario = {
  /** Os números já sorteados, na ordem. */
  bolas: number[];
  /** 25 números em ordem de linha, centro 0. */
  cartelas: number[][];
  /** Para cada bola que ainda não saiu, as cartelas (índices em `cartelas`) que empatam a linha com ela. */
  empates: Map<number, number[]>;
};

/**
 * Empate garantido: qualquer bola que sair em seguida fecha a linha de `juntas` cartelas ao mesmo tempo, e nenhum outro
 * prêmio. Para cada número que falta sair, `juntas` cartelas dividem uma linha com ele e quatro números já sorteados;
 * todo o resto delas fica a pelo menos dois números de qualquer prêmio.
 */
export function cenarioDeEmpate({
  total = 50,
  sorteadas = 25,
  juntas = 2,
  premios = ['linha', 'coluna', 'cheia'] as Premio[],
  sortear = aoAcaso,
}: { total?: number; sorteadas?: number; juntas?: number; premios?: Premio[]; sortear?: Sorteador } = {}): Cenario {
  if (!premios.includes('linha')) throw new Error('O empate do ensaio é na linha: ela precisa estar entre os prêmios.');
  for (let tentativa = 0; tentativa < 200; tentativa++) {
    const ordem = embaralhar(
      Array.from({ length: total }, (_, i) => i + 1),
      sortear,
    );
    const bolas = ordem.slice(0, sorteadas);
    const cartelas: number[][] = [];
    const empates = new Map<number, number[]>();
    const assinaturas = new Set<string>();
    for (const x of ordem.slice(sorteadas)) {
      const grupo = montarGrupo({ x, total, bolas, juntas, premios, assinaturas, sortear });
      if (!grupo) break;
      empates.set(
        x,
        grupo.map((_, i) => cartelas.length + i),
      );
      cartelas.push(...grupo);
    }
    const cenario = { bolas, cartelas, empates };
    if (empates.size === total - sorteadas && confere(cenario, premios)) return cenario;
  }
  throw new Error('Não deu para montar o cenário de empate. Tente com menos bolas já sorteadas.');
}

type PedidoDeGrupo = {
  x: number;
  total: number;
  bolas: number[];
  juntas: number;
  premios: Premio[];
  /** As das cartelas já montadas: duas cartelas iguais não entram no mesmo evento. */
  assinaturas: Set<string>;
  sortear: Sorteador;
};

/** `juntas` cartelas que dividem uma linha que só espera o `x`. null se não der. */
function montarGrupo({ x, total, bolas, juntas, premios, assinaturas, sortear }: PedidoDeGrupo): number[][] | null {
  const faixa = porColuna(total);
  const colunaDe = (n: number) => Math.floor((n - 1) / faixa);
  const saiu = new Set(bolas);
  for (let t = 0; t < 400; t++) {
    // A linha do meio tem o centro livre: fica de fora, para a linha ter cinco números.
    const l = [0, 1, 3, 4][sortear(4)];
    const linha = [0, 1, 2, 3, 4].map((c) => {
      if (c === colunaDe(x)) return x;
      const daColuna = bolas.filter((n) => colunaDe(n) === c);
      return daColuna.length ? daColuna[sortear(daColuna.length)] : -1;
    });
    if (linha.includes(-1)) continue;
    const grupo: number[][] = [];
    for (let k = 0; k < 40 && grupo.length < juntas; k++) {
      const c = cartelaComLinha(total, linha, l, sortear);
      if (!c || assinaturas.has(assinaturaCartela(c))) continue;
      // Só a linha combinada fica a um número; o resto, a dois ou mais, para nenhuma bola fechar outra coisa.
      const ok = faltasPorDesenho(c, saiu, premios).every(({ premio, casas, faltam }) =>
        premio === 'linha' && casas.every((i, j) => i === l * 5 + j) ? faltam.length === 1 : faltam.length >= 2,
      );
      if (!ok) continue;
      grupo.push(c);
      assinaturas.add(assinaturaCartela(c));
    }
    if (grupo.length === juntas) return grupo;
    for (const c of grupo) assinaturas.delete(assinaturaCartela(c));
  }
  return null;
}

/** Confere o cenário com a apuração do jogo: nada saiu ainda, e cada bola seguinte empata só o seu grupo, na linha. */
export function confere({ bolas, cartelas, empates }: Cenario, premios: Premio[]) {
  const lista = cartelas.map((numeros, i) => ({ id: String(i), numeros, desde: 0 }));
  const ordemCom = (extra: number[]) => new Map([...bolas, ...extra].map((n, i) => [n, i + 1]));
  if (apurarPremios(lista, ordemCom([]), premios).some((p) => p.bola !== null)) return false;
  for (const [x, grupo] of empates) {
    const r = apurarPremios(lista, ordemCom([x]), premios);
    for (const p of r) {
      if (p.premio !== 'linha') {
        if (p.bola !== null) return false;
        continue;
      }
      const empatados = [...(p.ganhador ? [p.ganhador] : []), ...p.empatados].sort();
      const esperado = grupo.map(String).sort();
      if (p.bola !== bolas.length + 1 || p.ganhador !== null || empatados.join() !== esperado.join()) return false;
    }
  }
  return true;
}

/** `quantas` cartelas diferentes, ao acaso, como as do jogo. */
export function cartelasAoAcaso(quantas: number, total = 50, livre = true): number[][] {
  const vistas = new Set<string>();
  const lista: number[][] = [];
  while (lista.length < quantas) {
    const c = gerarCartela(total, undefined, livre);
    const a = assinaturaCartela(c);
    if (vistas.has(a)) continue;
    vistas.add(a);
    lista.push(c);
  }
  return lista;
}

const PRIMEIROS = ['Ana', 'Bia', 'Caio', 'Davi', 'Eva', 'Fábio', 'Gil', 'Helena', 'Igor', 'Júlia', 'Kátia', 'Léo', 'Marta', 'Nina', 'Otto', 'Paula', 'Rui', 'Sara', 'Tião', 'Vera', 'Wesley', 'Yara', 'Zeca', 'Lúcia', 'Marcos', 'Rita', 'Pedro', 'Joana', 'Luís', 'Clara'];
const SOBRENOMES = ['Souza', 'Lima', 'Costa', 'Alves', 'Rocha', 'Dias', 'Melo', 'Nunes', 'Reis', 'Pires'];

/** Nomes de mentira, todos diferentes. */
export function nomeDeMentira(i: number) {
  const volta = Math.floor(i / (PRIMEIROS.length * SOBRENOMES.length));
  return `${PRIMEIROS[i % PRIMEIROS.length]} ${SOBRENOMES[Math.floor(i / PRIMEIROS.length) % SOBRENOMES.length]}${volta ? ` ${volta + 1}` : ''}`;
}
