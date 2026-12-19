import type { LanceDomino, VisaoDomino } from '@/domain/jogos/domino';
import { PARTES_DO_CHUTE, separa, type LanceForca, type VisaoForca } from '@/domain/jogos/forca';
import type { LancePife, VisaoPife } from '@/domain/jogos/pife';
import { anterior, escolheCor, type LanceZas, type VisaoZas } from '@/domain/jogos/zas';
import type { EstadoSala } from '@/server/salas';

/**
 * O servidor responde com a sala já pronta: numa consulta podem vir a jogada de um, a compra de outro e quem passou. Aqui a
 * tela volta a ter um lance de cada vez, para cada pedra sair da mão de quem jogou. Só contas, sem React: o último passo é
 * sempre a sala do servidor, então a mesa nunca termina diferente dela.
 */

export type Lance = LanceDomino | LancePife | LanceForca | LanceZas;
type Partida = VisaoDomino | VisaoPife | VisaoForca | VisaoZas;

const mudarEm = (lista: number[], n: number, quanto: number) => lista.map((x, i) => (i === n ? x + quanto : x));
/** O que está na mão nova e ainda não está na que aparece, até `quantas`. */
const chegaram = (antes: number[], depois: number[], quantas: number) => depois.filter((x) => !antes.includes(x)).slice(0, quantas);

/** A partida depois de um lance, vista por quem está no lugar `eu`. `alvo` é a partida do servidor, de onde vêm os detalhes. */
export function aplicarDomino(p: VisaoDomino, l: LanceDomino, alvo: VisaoDomino, eu: number | null): VisaoDomino {
  const nova: VisaoDomino = { ...p, cabem: [], abertura: false, fim: null, lances: [...p.lances, l] };
  const meu = l.lugar === eu && p.mao !== null;
  if (l.tipo === 'jogou') {
    const pedra = alvo.mesa.find((x) => x.pedra === l.pedra);
    if (!pedra) return nova;
    const naEsquerda = l.ponta === 'esquerda' && p.mesa.length > 0;
    nova.mesa = naEsquerda ? [pedra, ...p.mesa] : [...p.mesa, pedra];
    nova.saida = naEsquerda ? p.saida + 1 : p.saida;
    nova.quantas = mudarEm(p.quantas, l.lugar, -1);
    if (meu) nova.mao = p.mao!.filter((x) => x !== l.pedra);
  } else if (l.tipo === 'comprou') {
    nova.monte = p.monte - l.quantas;
    nova.quantas = mudarEm(p.quantas, l.lugar, l.quantas);
    if (meu) nova.mao = [...p.mao!, ...chegaram(p.mao!, alvo.mao ?? [], l.quantas)];
  }
  return nova;
}

export function aplicarPife(p: VisaoPife, l: LancePife, alvo: VisaoPife, eu: number | null): VisaoPife {
  const nova: VisaoPife = { ...p, bater: null, fim: null, lances: [...p.lances, l] };
  const meu = l.lugar === eu && p.mao !== null;
  if (l.tipo === 'virou') {
    nova.monte = p.noLixo - 1;
    nova.noLixo = 1;
    nova.lixo = p.lixo.slice(-1);
  } else if (l.tipo === 'descartou') {
    nova.passo = 'comprar';
    nova.noLixo = p.noLixo + 1;
    nova.lixo = [...p.lixo, l.ficha].slice(-3);
    nova.quantas = mudarEm(p.quantas, l.lugar, -1);
    if (meu) nova.mao = p.mao!.filter((f) => f !== l.ficha);
  } else {
    nova.passo = 'descartar';
    nova.quantas = mudarEm(p.quantas, l.lugar, 1);
    if (l.de === 'lixo') {
      nova.noLixo = p.noLixo - 1;
      nova.lixo = p.lixo.slice(0, -1);
    } else nova.monte = p.monte - 1;
    if (meu) nova.mao = [...p.mao!, ...(l.de === 'lixo' ? [l.ficha] : chegaram(p.mao!, alvo.mao ?? [], 1))];
  }
  return nova;
}

export function aplicarForca(p: VisaoForca, l: LanceForca, alvo: VisaoForca, eu: number | null): VisaoForca {
  const nova: VisaoForca = { ...p, fim: null, lances: [...p.lances, l] };
  if (l.tipo === 'pos') {
    // As casas aparecem vazias, mesmo que o servidor já tenha letras nelas: cada uma chega no seu lance.
    nova.passo = 'letras';
    nova.dica = alvo.dica;
    nova.casas = alvo.casas.map((c) => (c !== null && separa(c) ? c : null));
    nova.palavra = eu !== null && eu === alvo.autor ? alvo.palavra : null;
  } else if (l.tipo === 'disse') {
    nova.ditas = [...p.ditas, { letra: l.letra, lugar: l.lugar }];
    if (l.casas.length) nova.casas = p.casas.map((c, i) => (l.casas.includes(i) ? alvo.casas[i] : c));
    else nova.boneco = alvo.boneco.slice(0, p.boneco.length + 1);
  } else if (l.certo) nova.casas = [...l.palavra];
  else nova.boneco = alvo.boneco.slice(0, p.boneco.length + PARTES_DO_CHUTE);
  return nova;
}

export function aplicarZas(p: VisaoZas, l: LanceZas, alvo: VisaoZas, eu: number | null): VisaoZas {
  // No meio da encenação ninguém joga: o que serve e a carta comprada voltam com a sala do servidor.
  const nova: VisaoZas = { ...p, servem: [], comprada: null, fim: null, lances: [...p.lances, l] };
  const meu = l.lugar === eu && p.mao !== null;
  if (l.tipo === 'baixou') {
    nova.mesa = [...p.mesa, l.ficha].slice(-4);
    nova.naMesa = p.naMesa + 1;
    nova.cor = l.cor;
    nova.acumulado = l.acumulado;
    nova.quantas = mudarEm(p.quantas, l.lugar, -1);
    if (meu) nova.mao = p.mao!.filter((f) => f !== l.ficha);
    if (l.sentido) nova.sentido = l.sentido;
    // A mão que o 7 ou o 0 me deu só o servidor sabe: vem a dele, que pode já ter uma carta comprada depois.
    if (l.trocou !== undefined) {
      const q = [...nova.quantas];
      [q[l.lugar], q[l.trocou]] = [q[l.trocou], q[l.lugar]];
      nova.quantas = q;
      if (p.mao !== null && (l.lugar === eu || l.trocou === eu)) nova.mao = alvo.mao;
    } else if (l.rodou) {
      const q = nova.quantas;
      nova.quantas = q.map((_, i) => q[anterior({ sentido: nova.sentido, maos: q }, i)]);
      if (p.mao !== null) nova.mao = alvo.mao;
    }
  } else if (l.tipo === 'comprou') {
    nova.monte = p.monte - l.quantas;
    nova.acumulado = 0;
    nova.quantas = mudarEm(p.quantas, l.lugar, l.quantas);
    if (meu) nova.mao = [...p.mao!, ...chegaram(p.mao!, alvo.mao ?? [], l.quantas)];
  } else if (l.tipo === 'virou') {
    nova.monte = p.monte + p.naMesa - 1;
    nova.naMesa = 1;
    nova.mesa = p.mesa.slice(-1);
  }
  return nova;
}

/* ─────────────── A fila de lances ─────────────── */

/** O que a mesa mostra enquanto um lance acontece. */
type Quadro = { lance: Lance; partida: Partida; placar: number[] };
type NaFila = { lance: Lance; sala: EstadoSala };
export type Encenacao = {
  /** A última sala que veio do servidor. */
  sala: EstadoSala;
  fila: NaFila[];
  /** Nulo: nada acontecendo, a mesa é a do servidor. */
  quadro: Quadro | null;
};

/** Lances demais parados (a pessoa voltou de outra aba): encenar tudo só atrasaria. */
const DEMAIS = 10;

export const comecarEncenacao = (sala: EstadoSala): Encenacao => ({ sala, fila: [], quadro: null });

function aplicar(p: Partida, { lance, sala }: NaFila): Partida {
  if (sala.jogo === 'domino') return aplicarDomino(p as VisaoDomino, lance as LanceDomino, sala.partida!, sala.eu);
  if (sala.jogo === 'pife') return aplicarPife(p as VisaoPife, lance as LancePife, sala.partida!, sala.eu);
  if (sala.jogo === 'zas') return aplicarZas(p as VisaoZas, lance as LanceZas, sala.partida!, sala.eu);
  return aplicarForca(p as VisaoForca, lance as LanceForca, sala.partida!, sala.eu);
}

/** Chegou outra versão da sala. `semEncenar`: vai direto para ela (aba escondida ou pouca animação pedida). */
export function receber(e: Encenacao, sala: EstadoSala, semEncenar = false): Encenacao {
  const antes = e.sala;
  if (sala.versao === antes.versao && sala.eu === antes.eu) return { ...e, sala };
  const mesmaRodada = antes.partida && sala.partida && sala.rodada === antes.rodada && sala.codigo === antes.codigo && sala.eu === antes.eu;
  if (!mesmaRodada || semEncenar) return comecarEncenacao(sala);
  const visto = antes.partida!.lances.at(-1)?.n ?? 0;
  const lances: Lance[] = sala.partida!.lances;
  const novos = lances.filter((l) => l.n > visto);
  if (!novos.length) return { ...e, sala };
  // Faltou algum no meio (o servidor só manda os últimos): não dá para contar direito, então pula.
  if (novos[0].n !== visto + 1 || e.fila.length + novos.length > DEMAIS) return comecarEncenacao(sala);
  const fila = [...e.fila, ...novos.map((lance) => ({ lance, sala }))];
  return e.quadro ? { ...e, sala, fila } : seguir({ sala, fila, quadro: { lance: novos[0], partida: antes.partida!, placar: antes.placar } });
}

/** Acabou o tempo de um lance: passa para o próximo ou, sem mais nenhum, para a sala do servidor. */
export function seguir(e: Encenacao): Encenacao {
  const [proximo, ...fila] = e.fila;
  if (!proximo || !e.quadro) return { ...e, fila: [], quadro: null };
  return { ...e, fila, quadro: { ...e.quadro, lance: proximo.lance, partida: aplicar(e.quadro.partida, proximo) } };
}

/** Entre uma letra e outra quando várias voam juntas para a folha. */
export const ENTRE_LETRAS_MS = 110;

function tempoDo(l: Lance) {
  switch (l.tipo) {
    case 'jogou':
    case 'descartou':
      return 900;
    // No Zás, o anúncio grande e as mãos trocando de lugar pedem mais tempo.
    case 'baixou':
      return l.trocou !== undefined || l.rodou ? 2100 : escolheCor(l.ficha) ? 1500 : l.pulou !== undefined || l.sentido ? 1200 : 900;
    case 'passou':
      return 680;
    case 'comprou':
      return 'quantas' in l ? 480 + 130 * Math.min(l.quantas, 8) : 760;
    case 'virou':
      return 760;
    case 'pos':
      return 900;
    // A letra voa e cai em cada casa dela; a errada é riscada, e o boneco ganha uma parte.
    case 'disse':
      return l.casas.length ? 850 + ENTRE_LETRAS_MS * l.casas.length : 1250;
    case 'chutou':
      return l.certo ? 1500 : 2100;
  }
}
/** Quanto tempo cada lance fica na tela. Com vários esperando, todos andam mais depressa. */
export const duracaoDo = (l: Lance, esperando: number) => tempoDo(l) * (esperando > 2 ? 0.65 : 1);

/** A sala como aparece agora: a do servidor, com a partida no ponto em que a encenação está. */
export function naTela({ sala, quadro }: Encenacao): EstadoSala {
  if (!quadro) return sala;
  return { ...sala, fase: 'jogando', placar: quadro.placar, vez: quadro.lance.lugar, restanteMs: null, partida: quadro.partida } as EstadoSala;
}
