import { BATIDAS, carroca, ladosDe } from '@/domain/jogos/domino';
import { nomeDaCarta } from '@/domain/jogos/baralho';
import { PARTES, type VisaoForca } from '@/domain/jogos/forca';
import { cartaDe } from '@/domain/jogos/pife';
import * as zas from '@/domain/jogos/zas';
import type { EstadoSala } from '@/server/salas';
import type { Lance } from '../encenacao';

/** O que a sala conta em palavras. Só texto, sem React. */

export const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
export const pontos = (n: number) => plural(n, 'ponto', 'pontos');

/** Quem ganha junto com o lugar `n`: ele, e o parceiro em duplas. */
export const timeDe = (sala: EstadoSala, n: number) => sala.lugares.flatMap((l, i) => (i === n || (sala.opcoes.duplas && i % 2 === n % 2) ? [{ ...l, n: i }] : []));
export const nomesDo = (sala: EstadoSala, n: number) => new Intl.ListFormat('pt-BR').format(timeDe(sala, n).map((l) => (l.n === sala.eu ? 'você' : l.nome)));

/** O balão em cima de cada um: o que fez desde a última jogada de verdade. */
export function falas(sala: EstadoSala): (string | null)[] {
  const balao: (string | null)[] = sala.lugares.map(() => null);
  if (sala.fase !== 'jogando' || !sala.partida) return balao;
  if (sala.jogo === 'domino') {
    const { lances } = sala.partida;
    for (const l of lances.slice(lances.findLastIndex((x) => x.tipo === 'jogou') + 1)) balao[l.lugar] = l.tipo === 'passou' ? 'Passou' : l.tipo === 'comprou' ? `Comprou ${l.quantas}` : null;
  } else if (sala.jogo === 'pife') {
    const l = sala.partida.lances.at(-1);
    if (l?.tipo === 'comprou') balao[l.lugar] = l.de === 'lixo' ? 'Pegou do lixo' : 'Comprou';
  } else if (sala.jogo === 'zas') {
    const { lances } = sala.partida;
    const ultimo = lances.findLast((x) => x.tipo === 'baixou');
    if (ultimo?.tipo === 'baixou' && ultimo.pulou !== undefined) balao[ultimo.pulou] = 'Perdeu a vez';
    for (const l of lances.slice(lances.findLastIndex((x) => x.tipo === 'baixou') + 1))
      balao[l.lugar] = l.tipo === 'passou' ? 'Passou' : l.tipo === 'comprou' ? (l.castigo ? `Comprou ${l.quantas}` : 'Comprou') : balao[l.lugar];
  } else {
    const { autor, passo, lances } = sala.partida;
    if (autor !== null) balao[autor] = passo === 'palavra' ? 'Escrevendo…' : 'Pôs a palavra';
    const l = lances.at(-1);
    if (l?.tipo === 'chutou') balao[l.lugar] = l.certo ? 'Matou!' : 'Chutou errado';
  }
  return balao;
}

/** O que se lê enquanto um lance acontece na mesa. */
function narrar(sala: EstadoSala, l: Lance): string {
  const quem = l.lugar === sala.eu ? 'Você' : sala.lugares[l.lugar].nome;
  switch (l.tipo) {
    case 'jogou':
      return `${quem} jogou ${ladosDe(l.pedra).join(' e ')}.`;
    case 'passou':
      return `${quem} passou a vez.`;
    case 'descartou':
      return `${quem} descartou ${nomeDaCarta(cartaDe(l.ficha))}.`;
    case 'baixou': {
      const alvo = (n: number) => (n === sala.eu ? 'você' : sala.lugares[n].nome);
      if (l.trocou !== undefined) return `${quem} jogou 7 e trocou de mão com ${alvo(l.trocou)}.`;
      if (l.rodou) return `${quem} jogou 0: todas as mãos andaram uma casa.`;
      if (l.sentido) return l.pulou !== undefined ? `${quem} inverteu, e ${alvo(l.pulou)} perdeu a vez.` : `${quem} inverteu o sentido do jogo.`;
      if (l.pulou !== undefined) return `${quem} bloqueou ${alvo(l.pulou)}.`;
      const pediu = zas.escolheCor(l.ficha) ? ` e pediu ${l.cor}` : '';
      return `${quem} jogou ${zas.nomeDaCarta(l.ficha)}${pediu}.${l.acumulado ? ` Já são ${l.acumulado} para comprar.` : ''}`;
    }
    case 'virou':
      return sala.jogo === 'zas' ? 'O monte acabou: as cartas da mesa foram embaralhadas.' : 'O monte acabou: o lixo foi embaralhado.';
    case 'comprou':
      if ('castigo' in l) return l.castigo ? `${quem} não respondeu e comprou ${plural(l.quantas, 'carta', 'cartas')}.` : `${quem} comprou uma carta.`;
      if ('quantas' in l) return `${quem} comprou ${plural(l.quantas, 'pedra', 'pedras')}.`;
      return l.de === 'lixo' ? `${quem} pegou ${nomeDaCarta(cartaDe(l.ficha))} do lixo.` : `${quem} comprou do monte.`;
    case 'pos':
      return `${quem} pôs a palavra. Valendo!`;
    case 'disse':
      return l.casas.length ? `${quem} achou a letra ${l.letra}${l.casas.length > 1 ? `, ${l.casas.length} vezes` : ''}.` : `${quem} disse ${l.letra}, e não tem.`;
    case 'chutou':
      return l.certo ? `${quem} chutou ${l.palavra} e acertou!` : `${quem} chutou ${l.palavra} e errou.`;
  }
}

/**
 * A palavra grande que aparece no meio da mesa num lance especial. `nome`: o do jogo, que pode ter sido trocado (Administrar ›
 * Jogos): no Zás é o grito de quem fica com uma carta só e de quem bate.
 */
export function gritoDa(sala: EstadoSala, l: Lance | null, nome: string): string | null {
  if (l?.tipo === 'jogou' && carroca(l.pedra)) return 'Carroça!';
  if (l?.tipo === 'baixou') {
    // A cor escolhida, o 7 que troca e o 0 que roda têm o anúncio grande deles (Destaque, em efeitos-zas).
    if (zas.escolheCor(l.ficha) || l.trocou !== undefined || l.rodou) return null;
    if (sala.jogo === 'zas' && sala.partida?.quantas[l.lugar] === 1) return `${nome}!`;
    if (zas.fazComprar(l.ficha)) return `+${l.acumulado}!`;
    if (l.sentido) return 'Inverteu!';
    return l.pulou !== undefined ? 'Bloqueado!' : null;
  }
  const fim = sala.partida?.fim;
  if (l || !fim) return null;
  if ('bateu' in fim) return fim.bateu ? `${nome}!` : 'Travou!';
  if ('como' in fim) return fim.como === 'letra' ? 'Completou!' : fim.como === 'chute' ? 'Matou!' : 'Enforcou!';
  if ('grupos' in fim) return fim.sobra === null ? 'Bateu com as dez!' : 'Bateu!';
  return !fim.batida ? 'Fechou o jogo!' : fim.batida === 'simples' ? 'Bateu!' : `${BATIDAS[fim.batida].nome}!`;
}

function noZas({ acumulado, comprada, cor, mesa, lances, servem, regras }: zas.VisaoZas, quem: string, minha: boolean) {
  const responde = zas.cartaDe(mesa.at(-1)!).tipo === 'mais2' ? 'com +2 ou +4' : 'com outro +4';
  if (acumulado && !regras.acumula) return minha ? `Sua vez: compre ${acumulado}.` : `Vez de ${quem}: compra ${acumulado}.`;
  if (minha) {
    if (acumulado) return servem.length ? `Sua vez: responda ${responde} ou compre ${acumulado}.` : `Sua vez: sem ${responde.slice(4)}, compre ${acumulado}.`;
    if (comprada !== null) return 'A carta que veio serve: jogue ou passe a vez.';
    return servem.length ? `Sua vez. Vale ${cor}, ou o mesmo número ou símbolo.` : `Vale ${cor}, e você não tem o que jogar: compre uma.`;
  }
  if (acumulado) return `Vez de ${quem}: responde ${responde} ou compra ${acumulado}.`;
  const l = lances.at(-1);
  if (l?.tipo === 'comprou' && !l.castigo) return `${quem} comprou e está decidindo.`;
  return `Vez de ${quem}. Vale ${cor}.`;
}

function naForca({ passo, autor, boneco }: VisaoForca, quem: string, minha: boolean, eu: number | null) {
  if (passo === 'palavra') return minha ? 'Sua vez de pôr a palavra.' : `${quem} está pensando numa palavra.`;
  if (minha) return boneco.length === PARTES - 1 ? 'Sua vez, e só cabe mais um erro!' : 'Sua vez: diga uma letra ou chute a palavra.';
  return autor === eu && eu !== null ? `A palavra é sua. Vez de ${quem} adivinhar.` : `Vez de ${quem}.`;
}

/** Uma linha com o que acontece agora, para quem joga e para o leitor de tela. */
export function situacao(sala: EstadoSala, lance: Lance | null): string {
  if (lance) return narrar(sala, lance);
  const { vez, eu } = sala;
  if (sala.fase !== 'jogando' || vez === null || !sala.partida) return '';
  const quem = sala.lugares[vez].nome;
  const minha = vez === eu;
  if (sala.jogo === 'domino') {
    const { lances, abertura } = sala.partida;
    const comprei = lances.findLast((l) => l.lugar === eu);
    if (minha && abertura) return 'Você abre a rodada, com a pedra marcada.';
    if (minha && comprei?.tipo === 'comprou') return `Você não tinha o que jogar e comprou ${plural(comprei.quantas, 'pedra', 'pedras')}. Agora jogue.`;
    if (minha) return 'Sua vez: escolha uma pedra.';
    return `Vez de ${quem}.`;
  }
  if (sala.jogo === 'forca') return naForca(sala.partida, quem, minha, eu);
  if (sala.jogo === 'zas') return noZas(sala.partida, quem, minha);
  const { passo, lances } = sala.partida;
  if (minha) return passo === 'comprar' ? 'Sua vez: compre do monte ou pegue a carta do lixo.' : 'Agora escolha uma carta para descartar.';
  const l = lances.at(-1);
  if (l?.tipo === 'comprou' && l.lugar === vez) return l.de === 'lixo' ? `${quem} pegou ${nomeDaCarta(cartaDe(l.ficha))} do lixo.` : `${quem} comprou do monte.`;
  return `Vez de ${quem}.`;
}
