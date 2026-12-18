/*
 * As teclas do Jogo Pixel, que dá para trocar na tela "Configurar teclas". Cada ação tem duas, pelo código da tecla
 * (`KeyboardEvent.code`), que não muda com o Caps Lock nem com o layout do teclado. Ficam guardadas no aparelho.
 */

export type Acao = 'esquerda' | 'direita' | 'subir' | 'descer' | 'pausar';
export type Teclas = Record<Acao, [string | null, string | null]>;

export const ACOES: readonly { acao: Acao; nome: string }[] = [
  { acao: 'subir', nome: 'SUBIR' },
  { acao: 'descer', nome: 'DESCER' },
  { acao: 'esquerda', nome: 'ESQUERDA' },
  { acao: 'direita', nome: 'DIREITA' },
  { acao: 'pausar', nome: 'PAUSAR' },
];

export const teclasPadrao = (): Teclas => ({
  subir: ['ArrowUp', 'KeyW'],
  descer: ['ArrowDown', 'KeyS'],
  esquerda: ['ArrowLeft', 'KeyA'],
  direita: ['ArrowRight', 'KeyD'],
  pausar: ['KeyP', 'Escape'],
});

/** Teclas que não dá para usar: confirmam e andam nos menus, ou são do navegador e do sistema. */
const PROIBIDAS = /^(Enter|NumpadEnter|Tab|Backspace|Delete|F\d+|Meta.*|OS.*|Control.*|Alt.*|ContextMenu|CapsLock)$/;
export const podeUsar = (codigo: string) => !!codigo && codigo !== 'Unidentified' && !PROIBIDAS.test(codigo);

/** O que veio guardado, conferido; o que faltar ou vier estragado fica no padrão. */
export function lerTeclas(guardado: unknown): Teclas {
  const t = teclasPadrao();
  if (!guardado || typeof guardado !== 'object') return t;
  for (const { acao } of ACOES) {
    const par = (guardado as Record<string, unknown>)[acao];
    if (!Array.isArray(par) || par.length !== 2) continue;
    const ok = (c: unknown) => c === null || (typeof c === 'string' && podeUsar(c));
    if (ok(par[0]) && ok(par[1])) t[acao] = [par[0], par[1]];
  }
  return t;
}

export function acaoDa(teclas: Teclas, codigo: string): Acao | null {
  for (const { acao } of ACOES) if (teclas[acao].includes(codigo)) return acao;
  return null;
}

/**
 * Põe `codigo` na ação e na posição pedidas. Se ele já era de outro lugar, os dois trocam: uma tecla faz uma coisa só.
 * `null` limpa. Nenhuma ação fica sem tecla: a troca que deixaria alguma assim não acontece.
 */
export function trocarTecla(teclas: Teclas, acao: Acao, lugar: 0 | 1, codigo: string | null): Teclas {
  if (codigo !== null && !podeUsar(codigo)) return teclas;
  const novo = Object.fromEntries(ACOES.map(({ acao: a }) => [a, [...teclas[a]]])) as Teclas;
  const antigo = teclas[acao][lugar];
  if (codigo !== null)
    for (const { acao: a } of ACOES)
      for (const i of [0, 1] as const) if (novo[a][i] === codigo && !(a === acao && i === lugar)) novo[a][i] = antigo;
  novo[acao][lugar] = codigo;
  return ACOES.every(({ acao: a }) => novo[a][0] !== null || novo[a][1] !== null) ? novo : teclas;
}

const NOMES: Record<string, string> = {
  ArrowUp: 'SETA CIMA',
  ArrowDown: 'SETA BAIXO',
  ArrowLeft: 'SETA ESQ.',
  ArrowRight: 'SETA DIR.',
  Space: 'ESPAÇO',
  Escape: 'ESC',
  ShiftLeft: 'SHIFT ESQ.',
  ShiftRight: 'SHIFT DIR.',
  // Os da fileira de sinais, como no teclado ABNT2; a fonte do jogo não tem colchetes, til nem ponto e vírgula.
  Minus: '-',
  Equal: '+',
  Comma: ',',
  Period: '.',
  Slash: 'P. VÍRGULA',
  Quote: 'TIL',
  Semicolon: 'Ç',
  Backquote: "'",
  BracketLeft: 'ACENTO',
  BracketRight: 'ABRE COL.',
  Backslash: 'FECHA COL.',
  IntlBackslash: 'BARRA INV.',
  IntlRo: '/',
  Home: 'HOME',
  End: 'END',
  PageUp: 'PG UP',
  PageDown: 'PG DOWN',
  Insert: 'INSERT',
};

/** O nome da tecla com as letras do jogo. */
export function nomeDaTecla(codigo: string | null): string {
  if (!codigo) return '-';
  if (NOMES[codigo]) return NOMES[codigo];
  let m = /^Key([A-Z])$/.exec(codigo);
  if (m) return m[1];
  m = /^(?:Digit|Numpad)(\d)$/.exec(codigo);
  if (m) return (codigo.startsWith('Numpad') ? 'NUM ' : '') + m[1];
  if (codigo.startsWith('Numpad')) return 'NUM ' + codigo.slice(6).toUpperCase().slice(0, 5);
  return codigo.toUpperCase().slice(0, 10);
}
