/** Como um evento é jogado: modo das cartelas, ritmo do globo, teclas do telão e em que etapa ele está. Sem banco. */

export const MODOS = ['celular', 'impressa'] as const;
/** 'celular': cada pessoa pega a cartela pelo QR code. 'impressa': cartelas de papel, o sistema só sorteia. */
export type Modo = (typeof MODOS)[number];

export function modoValido(m: unknown): Modo {
  return m === 'impressa' ? 'impressa' : 'celular';
}

/* ─────────────── Globo ─────────────── */

export const VELOCIDADES = ['calma', 'normal', 'rapida'] as const;
export type Velocidade = (typeof VELOCIDADES)[number];
export const NOME_VELOCIDADE: Record<Velocidade, string> = { calma: 'Calma', normal: 'Normal', rapida: 'Rápida' };

export function velocidadeValida(v: unknown): Velocidade {
  return VELOCIDADES.find((x) => x === v) ?? 'normal';
}

/** Depois que o globo para com a boca para baixo: a bola cai no copinho e quica. Só então aparece em destaque. */
export const QUEDA_MS = 900;
/** Dentro da queda, quando a bola bate no copinho (para o som). */
export const BATIDA_MS = 500;

/* ─────────────── Teclas do telão ─────────────── */

/** Teclas com outro uso no telão ou no navegador: não podem ser escolhidas. */
const RESERVADAS: Record<string, string> = {
  Escape: 'Esc fecha avisos no telão',
  Tab: 'Tab navega entre os botões',
  KeyR: 'R começa e termina a revisão',
  F5: 'F5 recarrega a página',
  F11: 'F11 liga a tela cheia',
  F12: 'F12 abre as ferramentas do navegador',
};

const NOMES: Record<string, string> = {
  Space: 'Espaço',
  Enter: 'Enter',
  NumpadEnter: 'Enter (numérico)',
  PageDown: 'Page Down',
  PageUp: 'Page Up',
  ArrowRight: 'Seta para a direita',
  ArrowLeft: 'Seta para a esquerda',
  ArrowUp: 'Seta para cima',
  ArrowDown: 'Seta para baixo',
  Home: 'Home',
  End: 'End',
  Backspace: 'Backspace',
  Comma: 'Vírgula',
  Period: 'Ponto',
};

/** Nome de uma tecla (KeyboardEvent.code) para mostrar na tela. */
export function nomeDaTecla(code: string) {
  if (NOMES[code]) return NOMES[code];
  const letra = /^Key([A-Z])$/.exec(code) ?? /^Digit(\d)$/.exec(code);
  if (letra) return letra[1];
  const numerico = /^Numpad(\d)$/.exec(code);
  if (numerico) return `${numerico[1]} (numérico)`;
  return code;
}

/** Por que a tecla não serve, ou null se serve. Só aceita teclas que dá para nomear na tela. */
export function problemaNaTecla(code: unknown): string | null {
  if (typeof code !== 'string') return 'Escolha uma tecla.';
  if (RESERVADAS[code]) return `Essa tecla já tem uso: ${RESERVADAS[code]}.`;
  const conhecida = NOMES[code] || /^(Key[A-Z]|Digit\d|Numpad\d|F([1-9]|10))$/.test(code);
  return conhecida ? null : 'Essa tecla não serve. Escolha uma letra, um número, espaço, Enter ou uma seta.';
}

/* ─────────────── Etapas ─────────────── */

export type Etapa = 'nao-iniciado' | 'distribuindo' | 'pronto' | 'sorteando' | 'encerrado';

export const NOME_ETAPA: Record<Etapa, string> = {
  'nao-iniciado': 'Ainda não iniciado',
  distribuindo: 'Distribuindo cartelas',
  pronto: 'Pronto para sortear',
  sorteando: 'Sorteio em andamento',
  encerrado: 'Encerrado',
};

type ParaEtapa = { encerrado: boolean; inscricoesAbertas: boolean; rodada: number; bolas: number; cartelas: number };

/** Em que pé o evento está. `bolas` são as da rodada atual. */
export function etapaDoEvento(e: ParaEtapa): Etapa {
  if (e.encerrado) return 'encerrado';
  if (e.bolas > 0) return 'sorteando';
  if (e.inscricoesAbertas) return 'distribuindo';
  // Uma rodada nova, ou cartelas já entregues com a distribuição fechada: só falta sortear.
  if (e.rodada > 1 || e.cartelas > 0) return 'pronto';
  return 'nao-iniciado';
}
