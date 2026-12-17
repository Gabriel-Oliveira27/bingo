import { separa } from '@/domain/jogos/forca';

/**
 * Como a palavra cabe na folha: em quantas linhas e de que tamanho fica cada casa. Uma palavra nunca se parte ao meio; só
 * passa de linha num espaço ou depois de um hífen. Só contas, sem React.
 */

/** Medidas em larguras de casa. */
const VAO = 0.16;
const ESPACO = 0.72;
const HIFEN = 0.5;
const ALTURA = 1.28;
const ENTRE_LINHAS = 0.34;
/** O tamanho de uma casa, em px. */
const MENOR = 12;
const MAIOR = 92;

type Casa = string | null;
/** Casas que ficam sempre na mesma linha, da primeira até antes de `ate`. */
export type Pedaco = { de: number; ate: number; espaco: boolean };

export function pedacosDe(casas: Casa[]): Pedaco[] {
  const pedacos: Pedaco[] = [];
  let de = 0;
  casas.forEach((c, i) => {
    if (c === ' ') pedacos.push({ de, ate: i, espaco: true });
    else if (c === '-') pedacos.push({ de, ate: i + 1, espaco: false });
    else return;
    de = i + 1;
  });
  if (de < casas.length) pedacos.push({ de, ate: casas.length, espaco: false });
  return pedacos;
}

const larguraDo = (casas: Casa[], { de, ate }: Pedaco) => casas.slice(de, ate).reduce((s, c) => s + (c === '-' ? HIFEN : 1), 0) + (ate - de - 1) * VAO;

/** As linhas, com cada uma cabendo em `largura` casas. Nulo: algum pedaço sozinho já não cabe. */
export function quebrar(casas: Casa[], largura: number): Pedaco[][] | null {
  const linhas: Pedaco[][] = [];
  let usado = 0;
  for (const p of pedacosDe(casas)) {
    const l = larguraDo(casas, p);
    if (l > largura) return null;
    const antes = linhas.at(-1)?.at(-1);
    const junto = usado + (antes?.espaco ? ESPACO : VAO) + l;
    if (antes && junto <= largura) {
      linhas.at(-1)!.push(p);
      usado = junto;
    } else {
      linhas.push([p]);
      usado = l;
    }
  }
  return linhas;
}

/** O maior tamanho em que a palavra inteira cabe no espaço, em px, e as linhas dela. */
export function caberNaFolha(casas: Casa[], largura: number, altura: number): { lado: number; linhas: Pedaco[][] } {
  for (let lado = MAIOR; lado > MENOR; lado--) {
    const linhas = quebrar(casas, largura / lado);
    if (linhas && (linhas.length * ALTURA + (linhas.length - 1) * ENTRE_LINHAS) * lado <= altura) return { lado, linhas };
  }
  return { lado: MENOR, linhas: quebrar(casas, largura / MENOR) ?? [pedacosDe(casas)] };
}

/** Quantas letras há para adivinhar. */
export const quantasLetras = (casas: Casa[]) => casas.filter((c) => c === null || !separa(c)).length;
