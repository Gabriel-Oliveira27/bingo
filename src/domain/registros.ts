/** O diário dos eventos em português: o que cada tipo de registro quer dizer e como vira planilha. Sem banco. */
import { lerCentro, letraDo, nomeDoCentro } from './bingo';
import { COMO_GANHOU, jogoValido } from './desempate';
import { NOME_VELOCIDADE, nomeDaTecla, velocidadeValida } from './jogo';
import { lerRegras, listar, NOME_PREMIO, nomesDosPremios, PREMIOS } from './premios';

export const GRUPOS = {
  sorteio: 'Sorteio',
  premios: 'Prêmios',
  marcacoes: 'Marcações',
  cartelas: 'Cartelas',
  evento: 'Evento',
} as const;
export type Grupo = keyof typeof GRUPOS;

/** Tudo o que pode acontecer num evento, e em que grupo aparece no arquivo. */
export const TIPOS = {
  bola: 'sorteio',
  'rodada-nova': 'sorteio',
  'revisao-comecou': 'sorteio',
  'revisao-terminou': 'sorteio',
  encerrado: 'sorteio',
  reaberto: 'sorteio',
  premio: 'premios',
  empate: 'premios',
  desempate: 'premios',
  marcou: 'marcacoes',
  desmarcou: 'marcacoes',
  errou: 'marcacoes',
  'toques-demais': 'marcacoes',
  'automatica-ligada': 'marcacoes',
  'automatica-desligada': 'marcacoes',
  'marcada-pelo-sorteador': 'marcacoes',
  'distribuicao-aberta': 'cartelas',
  'distribuicao-encerrada': 'cartelas',
  'cartela-entregue': 'cartelas',
  'cartela-removida': 'cartelas',
  'evento-criado': 'evento',
  'evento-aberto': 'evento',
  'evento-excluido': 'evento',
  configuracao: 'evento',
} as const satisfies Record<string, Grupo>;
export type Tipo = keyof typeof TIPOS;

export const grupoValido = (g: unknown): Grupo | null => (typeof g === 'string' && Object.hasOwn(GRUPOS, g) ? (g as Grupo) : null);
export const tiposDoGrupo = (g: Grupo) => (Object.keys(TIPOS) as Tipo[]).filter((t) => TIPOS[t] === g);

export type Registro = {
  id: number;
  rodada: number;
  tipo: string;
  em: Date;
  /** Quem da operação fez. */
  usuario: string | null;
  cartela: number | null;
  nome: string | null;
  dados: Record<string, unknown>;
};

/* ─────────────── Em português ─────────────── */

const textos = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
const numeros = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is number => typeof x === 'number') : []);
const premioDe = (d: Registro['dados']) => PREMIOS.find((p) => p === d.premio);
const segundos = (ms: unknown) => `${(Number(ms) / 1000).toLocaleString('pt-BR')} s`;
const ligado = (v: unknown) => (v ? 'ligado' : 'desligado');

/** Cada configuração do evento: o nome e como o valor dela se lê. */
const CAMPOS: Record<string, [nome: string, valor: (v: unknown) => string]> = {
  nome: ['nome', String],
  modo: ['cartelas', (v) => (v === 'impressa' ? 'impressas' : 'no celular')],
  totalBolas: ['bolas no globo', String],
  centro: ['centro da cartela', (v) => nomeDoCentro(lerCentro(v))],
  padroes: [
    'prêmios',
    (v) => {
      const r = lerRegras(v);
      const repetir = { pode: '', 'nao-pode': ', um por pessoa', 'perde-empate': ', quem já ganhou perde o empate' }[r.repetir];
      const alcance = r.repetir === 'pode' ? '' : r.alcance === 'evento' ? ' (no evento todo)' : ' (na rodada)';
      return r.premios.map((p) => NOME_PREMIO[p] + (r.brindes[p] ? ` (${r.brindes[p]})` : '')).join(', ') + repetir + alcance;
    },
  ],
  narrar: ['narração', ligado],
  velocidadeGiro: ['velocidade do giro', (v) => NOME_VELOCIDADE[velocidadeValida(v)].toLowerCase()],
  tempoGiroMs: ['duração do giro', segundos],
  tempoHistoricoMs: ['bola em destaque', segundos],
  autoAtivo: ['automático', ligado],
  autoIntervaloS: ['intervalo do automático', (v) => `${Number(v) / 60} min`],
  teclaSortear: ['tecla de sortear', (v) => nomeDaTecla(String(v))],
  teclaAuto: ['tecla do automático', (v) => nomeDaTecla(String(v))],
  revisaoAtiva: ['sugestão de revisão', ligado],
  limiteRevisao: ['revisão a partir de', (v) => `${v} pessoas`],
  inscricoesAbertas: ['distribuição', (v) => (v ? 'aberta' : 'encerrada')],
};

function mudancas(mudou: unknown) {
  if (typeof mudou !== 'object' || mudou === null) return '';
  return Object.entries(mudou)
    .flatMap(([campo, v]) => {
      const c = CAMPOS[campo];
      return c && Array.isArray(v) ? [`${c[0]}: de ${c[1](v[0])} para ${c[1](v[1])}`] : [];
    })
    .join('; ');
}

/** O que aconteceu, numa frase. Quem fez e de que cartela vão à parte. */
export function descrever({ tipo, dados: d, rodada }: Pick<Registro, 'tipo' | 'dados' | 'rodada'>, totalBolas: number): string {
  const bola = (n: unknown) => (typeof n === 'number' ? `${letraDo(n, totalBolas)}-${n}` : '?');
  const premio = premioDe(d);
  const oPremio = premio ? nomesDosPremios([premio]) : 'um prêmio';
  const brinde = typeof d.brinde === 'string' && d.brinde ? ` (${d.brinde})` : '';
  const nomes = textos(d.nomes);
  switch (tipo as Tipo) {
    case 'bola':
      return `Saiu a ${d.ordem}ª bola: ${bola(d.numero)}${d.automatico ? ', pelo automático' : ''}`;
    case 'rodada-nova':
      return `Começou a rodada ${rodada}`;
    case 'revisao-comecou':
      return 'Começou a revisão';
    case 'revisao-terminou':
      return 'Voltou ao sorteio';
    case 'encerrado':
      return 'Encerrou o evento';
    case 'reaberto':
      return 'Reabriu o evento';
    case 'premio':
      return `Ganhou ${oPremio}${brinde} na ${d.bola}ª bola`;
    case 'empate':
      return `Empate: ${listar(nomes)} fecharam ${oPremio}${brinde} na ${d.bola}ª bola`;
    case 'desempate': {
      const jogo = jogoValido(d.jogo);
      return `Ganhou o desempate${jogo ? ` ${COMO_GANHOU[jogo]}` : ''}, entre ${listar(nomes)}${premio ? `. Prêmio: ${NOME_PREMIO[premio]}` : ''}`;
    }
    case 'marcou':
      return `Marcou o ${bola(d.numero)}`;
    case 'desmarcou':
      return `Desmarcou o ${bola(d.numero)}`;
    case 'errou':
      return `Tentou marcar o ${bola(d.numero)}, que não tinha saído${d.pausou ? ', e a marcação pausou' : ''}`;
    case 'toques-demais':
      return 'Tocou vezes demais seguidas e a marcação pausou';
    case 'automatica-ligada':
      return 'Ligou a marcação automática';
    case 'automatica-desligada':
      return 'Desligou a marcação automática';
    case 'marcada-pelo-sorteador':
      return `Marcou para a pessoa: ${numeros(d.numeros).map(bola).join(', ')}`;
    case 'distribuicao-aberta':
      return 'Abriu a distribuição de cartelas';
    case 'distribuicao-encerrada':
      return 'Encerrou a distribuição de cartelas';
    case 'cartela-entregue':
      return `Pegou a cartela: ${numeros(d.numeros).filter(Boolean).join(', ')}`;
    case 'cartela-removida':
      return `Removeu a cartela: ${numeros(d.numeros).filter(Boolean).join(', ')}. Estava marcado: ${numeros(d.marcados).join(', ') || 'nada'}`;
    case 'evento-criado':
      return `Criou o evento “${d.nome}”`;
    case 'evento-aberto':
      return 'Abriu o presente do evento';
    case 'evento-excluido':
      return `Excluiu o evento “${d.nome}”`;
    case 'configuracao':
      return `Mudou ${mudancas(d.mudou) || 'a configuração'}`;
    default:
      return tipo;
  }
}

/** Quem fez: o sorteador, a pessoa da cartela ou o próprio sistema. */
export const quemFez = (r: Pick<Registro, 'usuario' | 'nome' | 'tipo'>) =>
  r.usuario ?? (r.tipo !== 'premio' && r.tipo !== 'desempate' ? r.nome : null) ?? 'Sistema';

/* ─────────────── Planilha ─────────────── */

/**
 * Uma célula de CSV. Nome de jogador é texto livre: começando com =, +, - ou @, o Excel o executaria como fórmula, então
 * ganha um apóstrofo na frente.
 */
function celula(v: string | number | null) {
  if (v === null) return '';
  const texto = typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? `'${v}` : String(v);
  return /[";\r\n]/.test(texto) ? `"${texto.replaceAll('"', '""')}"` : texto;
}

/** CSV como o Excel em português abre sem perguntar: ponto e vírgula e a marca de UTF-8 no começo. */
export const planilha = (cabecalho: string[], linhas: (string | number | null)[][]) =>
  '﻿' + [cabecalho, ...linhas].map((l) => l.map(celula).join(';')).join('\r\n') + '\r\n';
