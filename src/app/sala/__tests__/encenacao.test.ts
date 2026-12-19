import { describe, expect, it } from 'vitest';
import { escolherPedra, type Domino } from '@/domain/jogos/domino';
import { jogadaNaForca, separa, type Forca } from '@/domain/jogos/forca';
import { jogadaDoComputador, type Pife } from '@/domain/jogos/pife';
import * as zas from '@/domain/jogos/zas';
import { avancar, criarSala, entrarNaSala, LARGADA_MS, lerOpcoes, pedirNaSala, verSala, type JogoDeSala, type Sala } from '@/domain/sala';
import type { EstadoSala } from '@/server/salas';
import { comecarEncenacao, naTela, receber, seguir, type Encenacao } from '../encenacao';

const DONOS = ['ana', 'beto', 'caio', 'duda'];
function abrir(jogo: JogoDeSala, pessoas: number, turma = false, regras?: zas.RegrasZas): Sala {
  let n = 0;
  const novoId = () => `l${++n}`;
  let s = criarSala(jogo, lerOpcoes(jogo, { vagas: pessoas, turma, regras }), 'ana', 'ana', novoId);
  for (const d of DONOS.slice(1, pessoas)) s = entrarNaSala(s, d, d, 0, novoId) as Sala;
  return avancar(s, LARGADA_MS);
}
/** Quem está na vez joga como o computador jogaria. */
function jogar(s: Sala): Sala {
  const vez = s.partida!.vez;
  const pedido =
    s.jogo === 'domino'
      ? { tipo: 'jogar', ...escolherPedra(s.partida as Domino, vez) }
      : s.jogo === 'pife'
        ? { ...jogadaDoComputador(s.partida as Pife, vez) }
        : s.jogo === 'zas'
          ? { ...zas.jogadaDoComputador(s.partida as zas.Zas, vez) }
          : { ...jogadaNaForca(s.partida as Forca) };
  const r = pedirNaSala(s, s.lugares[vez].dono!, pedido, 0, () => 'x');
  if (typeof r === 'string') throw new Error(r);
  return r;
}
const ver = (s: Sala, versao: number, dono: string | null): EstadoSala => ({ codigo: 'BCDFG', versao, ...verSala(s, dono, 0) });
type DeMao = Exclude<EstadoSala, { jogo: 'forca' }>;
const semOrdem = (e: DeMao) => ({ ...e.partida!, mao: e.partida!.mao && [...e.partida!.mao].sort((a, b) => a - b) });

describe('a encenação dos lances', () => {
  it('passo a passo, termina igual à sala do servidor, para quem joga e para quem assiste', () => {
    for (const jogo of ['domino', 'pife', 'zas'] as const)
      for (let vez = 0; vez < 12; vez++) {
        let s = abrir(jogo, 2 + (vez % 3));
        const dono = vez % 4 === 3 ? null : DONOS[vez % 2];
        let versao = 1;
        let e: Encenacao = comecarEncenacao(ver(s, versao, dono));
        for (let i = 0; i < 60 && s.fase === 'jogando'; i++) {
          // Às vezes a consulta demora e traz duas jogadas de uma vez.
          for (let k = 0; k <= i % 2 && s.fase === 'jogando'; k++) s = jogar(s);
          const depois = ver(s, ++versao, dono) as DeMao;
          e = receber(e, depois);
          let ultimo = naTela(e) as DeMao;
          for (let passos = 0; e.quadro; passos++) {
            if (passos > 12) throw new Error('a encenação não termina');
            ultimo = naTela(e) as DeMao;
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
            if ('saida' in a && 'saida' in b) expect([a.mesa, a.saida]).toEqual([b.mesa, b.saida]);
            if ('naMesa' in a && 'naMesa' in b) expect([a.mesa, a.naMesa, a.cor, a.acumulado]).toEqual([b.mesa, b.naMesa, b.cor, b.acumulado]);
            if ('lixo' in a && 'lixo' in b) expect([a.lixo.at(-1), a.noLixo, a.passo]).toEqual([b.lixo.at(-1), b.noLixo, b.passo]);
          }
        }
      }
  }, 30_000);

  it('no Zás com o 0 e o 7 valendo, as mãos trocadas e o sentido também terminam iguais aos do servidor', () => {
    let trocas = 0;
    for (let vez = 0; vez < 16; vez++) {
      let s = abrir('zas', 2 + (vez % 3), false, { acumula: vez % 2 === 0, zeroRoda: true, seteTroca: true });
      const dono = vez % 4 === 3 ? null : DONOS[vez % 2];
      let versao = 1;
      let e: Encenacao = comecarEncenacao(ver(s, versao, dono));
      for (let i = 0; i < 80 && s.fase === 'jogando'; i++) {
        s = jogar(s);
        const depois = ver(s, ++versao, dono) as Extract<EstadoSala, { jogo: 'zas' }>;
        e = receber(e, depois);
        let ultimo = naTela(e) as typeof depois;
        while (e.quadro) {
          ultimo = naTela(e) as typeof depois;
          e = seguir(e);
        }
        const l = depois.partida!.lances.at(-1);
        if (l?.tipo === 'baixou' && (l.trocou !== undefined || l.rodou)) trocas++;
        if (depois.partida!.lances.length && ultimo !== depois) {
          expect(ultimo.partida!.quantas).toEqual(depois.partida!.quantas);
          expect(ultimo.partida!.sentido).toBe(depois.partida!.sentido);
          expect(semOrdem(ultimo).mao).toEqual(semOrdem(depois).mao);
        }
      }
    }
    // As rodadas sorteadas precisam ter tido troca ou roda de verdade para o teste valer.
    expect(trocas).toBeGreaterThan(3);
  }, 30_000);

  it('na forca, cada letra aparece no lance dela, e a folha termina igual à do servidor', () => {
    for (let vez = 0; vez < 40; vez++) {
      let s = abrir('forca', 2 + (vez % 3), vez % 2 === 1);
      const dono = vez % 4 === 3 ? null : DONOS[vez % 2];
      let versao = 1;
      let e: Encenacao = comecarEncenacao(ver(s, versao, dono));
      for (let i = 0; i < 60 && s.fase === 'jogando'; i++) {
        for (let k = 0; k <= i % 3 && s.fase === 'jogando'; k++) s = jogar(s);
        const depois = ver(s, ++versao, dono) as Extract<EstadoSala, { jogo: 'forca' }>;
        e = receber(e, depois);
        let folha = (naTela(e) as typeof depois).partida!;
        for (let passos = 0; e.quadro; passos++) {
          if (passos > 12) throw new Error('a encenação não termina');
          const cena = naTela(e) as typeof depois;
          folha = cena.partida!;
          const lance = e.quadro.lance;
          expect(folha.fim).toBeNull();
          // A palavra não aparece antes da hora para quem não a pôs.
          if (cena.eu === null || cena.eu !== folha.autor) expect(folha.palavra).toBeNull();
          if (lance.tipo === 'pos') expect(folha.casas.every((c) => c === null || separa(c))).toBe(true);
          if (lance.tipo === 'disse') for (const c of lance.casas) expect(folha.casas[c]).not.toBeNull();
          e = seguir(e);
        }
        expect(naTela(e)).toBe(depois);
        const { casas, ditas, boneco, passo, dica } = depois.partida!;
        expect(folha).toMatchObject({ casas, ditas, boneco, passo, dica });
      }
    }
  });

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
