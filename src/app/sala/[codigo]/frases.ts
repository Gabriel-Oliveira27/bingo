import { BATIDAS, carroca, ladosDe } from '@/domain/jogos/domino';
import { nomeDaCarta } from '@/domain/jogos/baralho';
import { cartaDe } from '@/domain/jogos/pife';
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
  } else {
    const l = sala.partida.lances.at(-1);
    if (l?.tipo === 'comprou') balao[l.lugar] = l.de === 'lixo' ? 'Pegou do lixo' : 'Comprou';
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
    case 'virou':
      return 'O monte acabou: o lixo foi embaralhado.';
    case 'comprou':
      if ('quantas' in l) return `${quem} comprou ${plural(l.quantas, 'pedra', 'pedras')}.`;
      return l.de === 'lixo' ? `${quem} pegou ${nomeDaCarta(cartaDe(l.ficha))} do lixo.` : `${quem} comprou do monte.`;
  }
}

/** A palavra grande que aparece no meio da mesa num lance especial. */
export function gritoDa(sala: EstadoSala, l: Lance | null): string | null {
  if (l?.tipo === 'jogou' && carroca(l.pedra)) return 'Carroça!';
  const fim = sala.partida?.fim;
  if (l || !fim) return null;
  if ('grupos' in fim) return fim.sobra === null ? 'Bateu com as dez!' : 'Bateu!';
  return !fim.batida ? 'Fechou o jogo!' : fim.batida === 'simples' ? 'Bateu!' : `${BATIDAS[fim.batida].nome}!`;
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
  const { passo, lances } = sala.partida;
  if (minha) return passo === 'comprar' ? 'Sua vez: compre do monte ou pegue a carta do lixo.' : 'Agora escolha uma carta para descartar.';
  const l = lances.at(-1);
  if (l?.tipo === 'comprou' && l.lugar === vez) return l.de === 'lixo' ? `${quem} pegou ${nomeDaCarta(cartaDe(l.ficha))} do lixo.` : `${quem} comprou do monte.`;
  return `Vez de ${quem}.`;
}
