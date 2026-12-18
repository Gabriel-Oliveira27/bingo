/**
 * As fases do Jogo Pixel. O motor é o do Weslle Lacerda (../motor.js): helicóptero, corda, náufragos, mar e tornado. Uma
 * fase diz o que muda no mundo dele: o mar, o que é firme, quem espera onde, os perigos e o desenho.
 *
 * As medidas são em pixels do jogo. No mapa, a altura cresce para cima e 0 é a linha d'água média; na tela, `k.px` e
 * `k.py` convertem. A base fica sempre no lugar do porta-aviões, com o mesmo tamanho.
 */

type Corpo = { x: number; y: number };

/** A partida em andamento, só a parte que as fases usam. */
export type Partida = {
  /** Segundos desde que a partida começou. */
  t: number;
  camX: number;
  /** Quanto a tela treme. */
  shk: number;
  heli: Corpo & { vx: number; vy: number; hp: number; landed: boolean };
  /** Os pontos da corda; a partir de `k.NOS_CORDA`, um para cada pessoa pendurada. */
  chain: (Corpo & { px: number; py: number })[];
  riders: { ph: number }[];
};

/** O que o motor empresta às fases. */
export type Kit = {
  readonly W: number;
  readonly H: number;
  readonly G: Partida;
  readonly NOS_CORDA: number;
  ctx: CanvasRenderingContext2D;
  /** De ponto do mapa para pixel da tela. */
  px(x: number): number;
  py(altura: number): number;
  /** Altura da onda do jogo original em x: `forca` 1 é a tempestade dele. Perto da base, o mar é calmo. */
  onda(x: number, t: number, forca: number): number;
  hash(n: number): number;
  rnd(a: number, b?: number): number;
  mk(w: number, h: number): HTMLCanvasElement;
  /** Uma linha de pixels, sem suavizar. */
  ln(g: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number): void;
  /** As letras do jogo, para pôr em placas. */
  letras(texto: string, cor: string): HTMLCanvasElement;
  texto(texto: string, x: number, y: number, cor: string, escala?: number, alinhar?: 'left' | 'center' | 'right'): void;
  /** Solta `n` pixels a partir de um ponto da tela do mundo (y já convertido). */
  estilhacos(x: number, y: number, n: number, cor: string, forca?: number, subida?: number, vida?: number, tamanho?: number): void;
  /** Tira do casco. Não faz nada fora da partida. */
  ferir(quanto: number): void;
  /** A pessoa `i` da corda se solta e cai: volta a esperar onde parar. */
  soltar(i: number, falas: string[]): void;
  /** Uma faixa no alto da tela, uma vez por partida para cada chave. */
  dica(chave: string, texto: string, segundos?: number): void;
  /** Ruído grave ou agudo, e um bipe. O volume é o do site. */
  estrondo(duracao: number, frequencia: number, volume: number): void;
  bipe(de: number, ate: number, duracao: number, volume: number): void;
};

export type NovoGrupo = {
  x: number;
  pessoas: number;
  /** Em cima de algo firme do mapa. Sem isso, boia. */
  firme?: boolean;
  /** Quanto o lugar onde estão andou para o lado (iceberg, navio). */
  mover?: () => number;
  /** O que boia embaixo deles no lugar da jangada, e a altura em que ficam de pé. */
  boia?: { desenho: HTMLCanvasElement; altura: number };
};

/** Um mapa montado para uma partida, com o estado dele. */
export type Mapa = {
  grupos: NovoGrupo[];
  /** Até onde dá para voar. */
  fim: number;
  /** Aparecem sempre novos náufragos adiante, como no jogo original. */
  repor?: boolean;
  /** A altura da água. Sem isso, é o mar do jogo original. */
  mar?: (x: number, t: number) => number;
  /** A altura do que é firme em x, ou -Infinity onde não há nada. */
  chao?: (x: number) => number;
  /** Altura fixa do convés. Sem isso, a base sobe e desce com o mar. */
  conves?: number;
  /** Altura da torre da base. */
  torre?: number;
  /** A base no lugar do porta-aviões, e as luzes dela (canto esquerdo e linha do convés, na tela). */
  base?: HTMLCanvasElement;
  /** Quanto o desenho da base passa do porta-aviões para cima, quando a torre é mais alta. */
  sobraBase?: number;
  luzes?: (x: number, y: number) => void;
  /** Nuvens e raios, de 0 a 1. Sem isso, crescem com a distância da base. */
  tempestade?: number;
  tornado?: { em: number; nivel: number };
  semChuva?: boolean;
  passo?: (dt: number) => void;
  /** Atrás do mar do horizonte; atrás da água; na frente das pessoas; por cima de tudo. */
  ceu?: () => void;
  fundo?: () => void;
  perigo?: () => void;
  frente?: () => void;
  /** Linhas a mais no painel, a partir de y. Devolve onde parou. */
  painel?: (y: number) => number;
};

export type Fase = {
  /** Guarda as estrelas no aparelho. Não mude depois de publicada. */
  chave: string;
  nome: string;
  /** Quantas pessoas entregar. */
  meta: number;
  /** Segundos para ganhar a estrela do tempo. */
  tempo: number;
  base: { nome: string; ao: string };
  /** A primeira faixa da partida. */
  aviso: string;
  historia: string;
  /** O que gritam enquanto esperam. */
  falas: string[];
  /** A miniatura da lista de fases, de 46 × 30. */
  mini: (g: CanvasRenderingContext2D, k: Kit) => void;
  criar: (k: Kit) => Mapa;
  /**
   * As estrelas escondidas do mapa, para pegar com o helicóptero ou com a ponta da corda: x do mapa e a altura acima da
   * linha d'água (como em `k.py`). Ficam paradas no ar e valem em todos os modos. Não mude a ordem depois de publicada:
   * a de cada uma fica guardada pela posição na lista.
   */
  coletaveis?: { x: number; altura: number }[];
};

/** As cores do jogo: o creme em oito tons, do quase preto ao cheio, e o vermelho. */
export const CREME = '#ede6cf';
export const APAGADO = '#8f8b7a';
export const VERMELHO = '#cf2b2b';
export const PRETO = '#0a0a09';
export const TONS = [0.03, 0.2, 0.38, 0.55, 0.7, 0.84, 0.94, 1].map((v) => [Math.round(237 * v), Math.round(230 * v), Math.round(207 * v)] as const);
/** O creme com transparência. */
export const creme = (a: number) => `rgba(237,230,207,${a})`;
export const vermelho = (a: number) => `rgba(207,43,43,${a})`;
