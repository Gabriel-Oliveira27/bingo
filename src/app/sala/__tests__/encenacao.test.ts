import { describe, expect, it } from 'vitest';
import { escolherPedra, type Domino } from '@/domain/jogos/domino';
import { jogadaDoComputador, type Pife } from '@/domain/jogos/pife';
import { avancar, criarSala, entrarNaSala, LARGADA_MS, lerOpcoes, pedirNaSala, verSala, type JogoDeSala, type Sala } from '@/domain/sala';
import type { EstadoSala } from '@/server/salas';
import { comecarEncenacao, naTela, receber, seguir, type Encenacao } from '../encenacao';

const DONOS = ['ana', 'beto', 'caio', 'duda'];
function abrir(jogo: JogoDeSala, pessoas: number): Sala {
  let n = 0;
  const novoId = () => `l${++n}`;
  let s = criarSala(jogo, lerOpcoes(jogo, { vagas: pessoas }), 'ana', 'ana', novoId);
  for (const d of DONOS.slice(1, pessoas)) s = entrarNaSala(s, d, d, 0, novoId) as Sala;
  return avancar(s, LARGADA_MS);
}
/** Quem está na vez joga como o computador jogaria. */
function jogar(s: Sala): Sala {
  const vez = s.partida!.vez;
  const pedido =
    s.jogo === 'domino'
      ? { tipo: 'jogar', ...escolherPedra(s.partida as Domino, vez) }
      : (() => {
          const j = jogadaDoComputador(s.partida as Pife, vez);
          return { ...j };
        })();
  const r = pedirNaSala(s, s.lugares[vez].dono!, pedido, 0, () => 'x');
  if (typeof r === 'string') throw new Error(r);
  return r;
}
const ver = (s: Sala, versao: number, dono: string | null): EstadoSala => ({ codigo: 'BCDFG', versao, ...verSala(s, dono, 0) });
const semOrdem = (e: EstadoSala) => ({ ...e.partida!, mao: e.partida!.mao && [...e.partida!.mao].sort((a, b) => a - b) });

describe('a encenação dos lances', () => {
  it('passo a passo, termina igual à sala do servidor, para quem joga e para quem assiste', () => {
    for (const jogo of ['domino', 'pife'] as const)
      for (let vez = 0; vez < 12; vez++) {
        let s = abrir(jogo, 2 + (vez % 3));
        const dono = vez % 4 === 3 ? null : DONOS[vez % 2];
        let versao = 1;
        let e: Encenacao = comecarEncenacao(ver(s, versao, dono));
        for (let i = 0; i < 60 && s.fase === 'jogando'; i++) {
          // Às vezes a consulta demora e traz duas jogadas de uma vez.
          for (let k = 0; k <= i % 2 && s.fase === 'jogando'; k++) s = jogar(s);
          const depois = ver(s, ++versao, dono);
          e = receber(e, depois);
          let ultimo = naTela(e);
          for (let passos = 0; e.quadro; passos++) {
            if (passos > 12) throw new Error('a encenação não termina');
            ultimo = naTela(e);
            // No meio do caminho, a conta de pedras ou cartas na mão nunca fica negativa, e o fim ainda não aparece.
            expect(Math.min(...ultimo.partida!.quantas)).toBeGreaterThanOrEqual(0);
            expect(ultimo.partida!.fim).toBeNull();
            e = seguir(e);
          }
          expect(naTela(e)).toBe(depois);
          // O último quadro já é a mesa final: nada dá um pulo quando a encenação acaba.
          if (depois.partida!.lances.length && ultimo !== depois) {
            const [a, b] = [semOrdem(ultimo), semOrdem(depois)];
            expect(a.quantas).toEqual(b.quantas);
            expect(a.monte).toBe(b.monte);
            expect(a.mao).toEqual(b.mao);
            if ('mesa' in a && 'mesa' in b) expect([a.mesa, a.saida]).toEqual([b.mesa, b.saida]);
            if ('lixo' in a && 'lixo' in b) expect([a.lixo.at(-1), a.noLixo, a.passo]).toEqual([b.lixo.at(-1), b.noLixo, b.passo]);
          }
        }
      }
  }, 30_000);

  it('rodada nova, aba escondida e lances perdidos vão direto para a sala nova', () => {
    const s = abrir('domino', 4);
    const antes = ver(s, 1, 'ana');
    const depois = ver(jogar(s), 2, 'ana');
    expect(receber(comecarEncenacao(antes), depois).quadro).not.toBeNull();
    expect(receber(comecarEncenacao(antes), depois, true).quadro).toBeNull();
    expect(receber(comecarEncenacao(antes), { ...depois, rodada: 9 }).quadro).toBeNull();
    const comBuraco = { ...depois, partida: { ...depois.partida!, lances: depois.partida!.lances.map((l) => ({ ...l, n: l.n + 5 })) } } as EstadoSala;
    expect(receber(comecarEncenacao(antes), comBuraco).quadro).toBeNull();
  });

  it('a mesma versão não encena de novo, e um lance novo entra na fila do que está acontecendo', () => {
    const s = abrir('domino', 4);
    const [um, dois] = [jogar(s), jogar(jogar(s))];
    let e = receber(comecarEncenacao(ver(s, 1, 'ana')), ver(um, 2, 'ana'));
    const quadro = e.quadro;
    e = receber(e, ver(um, 2, 'ana'));
    expect(e.quadro).toBe(quadro);
    e = receber(e, ver(dois, 3, 'ana'));
    expect(e.quadro).toBe(quadro);
    expect(e.fila.length).toBeGreaterThan(0);
  });
});
