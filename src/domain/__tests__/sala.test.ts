import { describe, expect, it } from 'vitest';
import {
  avancar,
  COMPUTADORES,
  criarSala,
  entrarNaSala,
  ESCREVER_MS,
  FORMATOS_DE_SALA,
  INTERVALO_MS,
  JOGOS_DE_SALA,
  LARGADA_MS,
  lerCodigo,
  lerOpcoes,
  limparNick,
  novoCodigo,
  pedirNaSala,
  verSala,
  type JogoDeSala,
  type Pedido,
  type Sala,
} from '../sala';

import type { Forca } from '../jogos/forca';

const T0 = 1_000_000;
const ids = () => {
  let n = 0;
  return () => `lugar-${++n}`;
};
const certo = (r: Sala | string) => {
  if (typeof r === 'string') throw new Error(r);
  return r;
};
const nova = (jogo: JogoDeSala, opcoes: object = {}, novoId = ids()) => criarSala(jogo, lerOpcoes(jogo, opcoes), 'Ana', 'ana', novoId);
const pedir = (s: Sala, dono: string, pedido: Pedido, agora = T0) => certo(pedirNaSala(s, dono, pedido, agora, ids()));
/** Ana com o resto da mesa completado pelo computador, já jogando. */
const comComputador = (jogo: JogoDeSala, opcoes: object = {}) => pedir(nova(jogo, opcoes), 'ana', { tipo: 'comecar', completar: true });
/** Ana e Beto, já jogando. */
function emDois(jogo: JogoDeSala) {
  const novoId = ids();
  const s = certo(entrarNaSala(nova(jogo, { vagas: 2 }, novoId), 'Beto', 'beto', T0, novoId));
  return avancar(s, T0 + LARGADA_MS);
}

describe('antes de começar', () => {
  it('confere as escolhas, e duplas só valem no dominó de quatro', () => {
    expect(lerOpcoes('domino', null)).toEqual({ vagas: 4, ate: 6, duplas: false, turma: false });
    expect(lerOpcoes('domino', { vagas: 4, ate: 10, duplas: true, turma: true })).toEqual({ vagas: 4, ate: 10, duplas: true, turma: false });
    expect(lerOpcoes('domino', { vagas: 3, duplas: true }).duplas).toBe(false);
    expect(lerOpcoes('pife', { vagas: 99, ate: 'x', duplas: true })).toEqual({ vagas: 4, ate: 3, duplas: false, turma: false });
    expect(lerOpcoes('forca', { vagas: 2, ate: 3, duplas: true, turma: true })).toEqual({ vagas: 2, ate: 3, duplas: false, turma: true });
    expect(lerOpcoes('forca', { turma: 'sim' }).turma).toBe(false);
  });

  it('o nick perde o que não aparece e não passa de 16 letras', () => {
    expect(limparNick('  Zé   da  TI ')).toBe('Zé da TI');
    expect(limparNick('Wandercleisson Albuquerque')).toHaveLength(16);
    for (const x of ['', '   ', '!!!', '\u200b\u200b', null, 5]) expect(limparNick(x)).toBe('');
  });

  it('o código tem cinco letras e aceita minúscula e espaço em volta', () => {
    for (let i = 0; i < 50; i++) expect(lerCodigo(novoCodigo())).not.toBeNull();
    const codigo = novoCodigo();
    expect(lerCodigo(` ${codigo.toLowerCase()} `)).toBe(codigo);
    for (const x of ['', 'ABCDE', 'BCDF', 'BCDFGH', 'BC FG', null, 12345]) expect(lerCodigo(x)).toBeNull();
  });

  it('cheia, a sala começa sozinha depois da largada', () => {
    const novoId = ids();
    let s = nova('domino', { vagas: 3 }, novoId);
    s = certo(entrarNaSala(s, 'Beto', 'beto', T0, novoId));
    expect(s.prazo).toBeNull();
    s = certo(entrarNaSala(s, 'Caio', 'caio', T0, novoId));
    expect(s).toMatchObject({ fase: 'espera', prazo: T0 + LARGADA_MS });
    expect(avancar(s, T0 + LARGADA_MS - 1)).toBe(s);
    expect(avancar(s, T0 + LARGADA_MS)).toMatchObject({ fase: 'jogando', rodada: 1, placar: [0, 0, 0] });
    expect(entrarNaSala(s, 'Duda', 'duda', T0, novoId)).toBe('A sala está cheia.');
  });

  it('o mesmo aparelho não senta duas vezes, e nick repetido não entra', () => {
    const novoId = ids();
    const s = nova('pife', {}, novoId);
    expect(entrarNaSala(s, 'Outro', 'ana', T0, novoId)).toBe(s);
    expect(entrarNaSala(s, 'ANA', 'beto', T0, novoId)).toContain('Já tem alguém com esse nick');
    expect(entrarNaSala(s, '', 'beto', T0, novoId)).toContain('Escreva um nick');
  });

  it('quem sai antes abre a vaga, para a contagem e passa a sala adiante', () => {
    const novoId = ids();
    let s = certo(entrarNaSala(nova('pife', { vagas: 2 }, novoId), 'Beto', 'beto', T0, novoId));
    expect(s.prazo).not.toBeNull();
    s = pedir(s, 'ana', { tipo: 'sair' });
    expect(s).toMatchObject({ prazo: null, anfitriao: s.lugares[0].id });
    expect(s.lugares.map((l) => l.nome)).toEqual(['Beto']);
  });

  it('só quem criou começa, tira alguém e completa com o computador', () => {
    const novoId = ids();
    const s = certo(entrarNaSala(nova('pife', {}, novoId), 'Beto', 'beto', T0, novoId));
    expect(pedirNaSala(s, 'beto', { tipo: 'comecar' }, T0, novoId)).toContain('Só quem criou');
    expect(pedirNaSala(s, 'beto', { tipo: 'tirar', lugar: s.anfitriao }, T0, novoId)).toContain('Só quem criou');
    expect(pedir(s, 'ana', { tipo: 'tirar', lugar: s.lugares[1].id }).lugares).toHaveLength(1);
    expect(pedir(s, 'ana', { tipo: 'comecar' }).lugares).toHaveLength(2);
    const cheia = pedir(s, 'ana', { tipo: 'comecar', completar: true });
    expect(cheia.lugares.map((l) => l.nome)).toEqual(['Ana', 'Beto', COMPUTADORES[0].nome, COMPUTADORES[1].nome]);
    expect(pedirNaSala(nova('pife'), 'ana', { tipo: 'comecar' }, T0, novoId)).toContain('Falta alguém');
    expect(pedirNaSala(s, 'estranho', { tipo: 'comecar' }, T0, novoId)).toBe('Você não está mais nesta sala.');
  });
});

describe('a sala anda sozinha', () => {
  it('sozinho com o computador ninguém tem pressa; com mais gente, há um prazo', () => {
    for (const jogo of JOGOS_DE_SALA) {
      let s = comComputador(jogo);
      for (let i = 0; i < 30 && s.prazo !== null && s.fase === 'jogando'; i++) s = avancar(s, s.prazo);
      if (s.fase === 'jogando') expect(s.partida!.vez).toBe(0);
      const dois = emDois(jogo);
      expect(dois.prazo).toBe(T0 + LARGADA_MS + FORMATOS_DE_SALA[jogo].vezMs);
    }
  });

  it('quem deixa o tempo acabar vira ausente, o computador joga, e ela volta quando quiser', () => {
    let s = emDois('pife');
    const n = s.partida!.vez;
    const dono = s.lugares[n].dono!;
    s = avancar(s, s.prazo!);
    expect(s.lugares[n].ausente).toBe(true);
    // Comprou por ela; o descarte já sai no ritmo do computador.
    expect(s.partida).toMatchObject({ vez: n, passo: 'descartar' });
    expect(s.prazo! - T0).toBeLessThan(LARGADA_MS + FORMATOS_DE_SALA.pife.vezMs + 5_000);
    s = pedir(s, dono, { tipo: 'voltar' }, s.prazo! - 1);
    expect(s.lugares[n].ausente).toBe(false);
    expect(avancar(s, s.prazo! - 1)).toBe(s);
  });

  it('jogar também tira da ausência', () => {
    let s = emDois('pife');
    const n = s.partida!.vez;
    const dono = s.lugares[n].dono!;
    s = avancar(s, s.prazo!);
    const mao = (s.partida as { maos: number[][] }).maos[n];
    expect(pedir(s, dono, { tipo: 'descartar', ficha: mao[0] }).lugares[n].ausente).toBe(false);
  });

  it('quem sai no meio dá lugar ao computador, e um amigo pode assumir a mão dele', () => {
    const novoId = ids();
    let s = emDois('domino');
    const mao = (s.partida as { maos: number[][] }).maos[0];
    s = pedir(s, 'ana', { tipo: 'sair' });
    expect(s.lugares[0]).toMatchObject({ dono: null, nome: COMPUTADORES[0].nome });
    expect(s.anfitriao).toBe(s.lugares[1].id);
    s = certo(entrarNaSala(s, 'Caio', 'caio', T0, novoId));
    expect(s.lugares[0].nome).toBe('Caio');
    expect(verSala(s, 'caio', T0).partida).toMatchObject({ mao });
    expect(entrarNaSala(s, 'Duda', 'duda', T0, novoId)).toContain('A sala está cheia');
  });

  it('sem nenhuma pessoa a sala para; quem chega cuida dela', () => {
    let s = pedir(comComputador('pife'), 'ana', { tipo: 'sair' });
    expect(s.prazo).toBeNull();
    s = certo(entrarNaSala(s, 'Beto', 'beto', T0, ids()));
    expect(s.lugares.find((l) => l.id === s.anfitriao)?.nome).toBe('Beto');
  });

  it('partidas inteiras: pontos somam, a próxima rodada vem sozinha e a partida termina no combinado', () => {
    for (const jogo of JOGOS_DE_SALA)
      for (const duplas of [false, true]) {
        // Todo mundo ausente: a sala joga até o fim só pelos prazos.
        let s = comComputador(jogo, { duplas, ate: 3 });
        s = { ...s, lugares: s.lugares.map((l) => ({ ...l, ausente: l.dono !== null })), prazo: T0 };
        let agora = T0;
        let rodadas = 1;
        for (let i = 0; i < 20_000 && s.fase !== 'fim'; i++) {
          expect(s.prazo).not.toBeNull();
          agora = s.prazo!;
          const antes = s;
          s = avancar(s, agora);
          if (antes.fase === 'jogando' && s.fase === 'intervalo') expect(s.prazo).toBe(agora + INTERVALO_MS);
          if (antes.fase === 'intervalo') rodadas++;
        }
        expect(s.fase).toBe('fim');
        expect(s.rodada).toBe(rodadas);
        expect(Math.max(...s.placar)).toBeGreaterThanOrEqual(3);
        if (s.opcoes.duplas) expect([s.placar[0], s.placar[1]]).toEqual([s.placar[2], s.placar[3]]);
        const outra = pedir(s, 'ana', { tipo: 'de-novo' }, agora);
        expect(outra).toMatchObject({ fase: 'jogando', rodada: 1, placar: s.placar.map(() => 0) });
      }
  }, 120_000);

  it('no intervalo, a próxima vem quando todos os presentes pedem', () => {
    let s = emDois('domino');
    s = { ...s, fase: 'intervalo', prazo: T0 + INTERVALO_MS } as Sala;
    s = pedir(s, 'ana', { tipo: 'continuar' });
    expect(s).toMatchObject({ fase: 'intervalo', rodada: 1 });
    expect(pedir(s, 'beto', { tipo: 'continuar' })).toMatchObject({ fase: 'jogando', rodada: 2 });
  });
});

describe('a forca na sala', () => {
  /** Ana e Beto, com a turma pondo as palavras. */
  function comTurma() {
    const novoId = ids();
    const s = certo(entrarNaSala(nova('forca', { vagas: 2, turma: true, ate: 3 }, novoId), 'Beto', 'beto', T0, novoId));
    return avancar(s, T0 + LARGADA_MS);
  }

  it('um põe a palavra, o outro adivinha, e na rodada seguinte trocam', () => {
    let s = comTurma();
    expect(s.partida).toMatchObject({ passo: 'palavra', autor: 0, vez: 0 });
    expect(s.prazo).toBe(T0 + LARGADA_MS + ESCREVER_MS);
    expect(verSala(s, 'beto', T0).vezMs).toBe(ESCREVER_MS);
    expect(pedirNaSala(s, 'beto', { tipo: 'palavra', palavra: 'sofá' }, T0, ids())).toContain('outra pessoa');
    expect(pedirNaSala(s, 'ana', { tipo: 'palavra', palavra: '123' }, T0, ids())).toContain('Use só letras');
    s = pedir(s, 'ana', { tipo: 'palavra', palavra: 'Sofá', dica: 'Na sala' });
    expect(s.prazo).toBe(T0 + FORMATOS_DE_SALA.forca.vezMs);
    expect(JSON.stringify(verSala(s, 'beto', T0))).not.toContain('SOFÁ');
    s = pedir(s, 'beto', { tipo: 'letra', letra: 'S' });
    s = pedir(s, 'beto', { tipo: 'chutar', palavra: 'SOFA' });
    expect(s).toMatchObject({ fase: 'intervalo', placar: [0, 2] });
    s = avancar(s, s.prazo!);
    expect(s.partida).toMatchObject({ passo: 'palavra', autor: 1, vez: 1 });
  });

  it('quem demora a escrever deixa o jogo escolher a palavra', () => {
    let s = comTurma();
    s = avancar(s, s.prazo!);
    expect(s.lugares[0].ausente).toBe(true);
    expect(s.partida).toMatchObject({ passo: 'letras', vez: 1, usadas: [(s.partida as Forca).palavra] });
  });

  it('a palavra de uma rodada não volta na próxima, nem jogando de novo', () => {
    let s = comComputador('forca', { ate: 3 });
    s = { ...s, lugares: s.lugares.map((l) => ({ ...l, ausente: l.dono !== null })), prazo: T0 };
    const vistas: string[] = [];
    for (let i = 0, rodada = ''; i < 3_000; i++) {
      if (s.fase === 'fim') {
        if (vistas.length > 12) break;
        s = pedir(s, 'ana', { tipo: 'de-novo' });
        s = { ...s, lugares: s.lugares.map((l) => ({ ...l, ausente: l.dono !== null })), prazo: T0 };
      }
      const { palavra } = s.partida as Forca;
      if (palavra !== rodada) vistas.push((rodada = palavra));
      s = avancar(s, s.prazo!);
    }
    expect(vistas.length).toBeGreaterThan(5);
    expect(new Set(vistas).size).toBe(vistas.length);
  });
});

describe('o que cada um vê', () => {
  it('nunca vai o segredo do aparelho, nem a mão dos outros, nem o monte', () => {
    for (const jogo of ['domino', 'pife'] as const) {
      const s = emDois(jogo);
      const p = s.partida as { maos: number[][]; monte: number[] };
      for (const dono of ['ana', 'beto', 'estranho', null]) {
        const visto = verSala(s, dono, T0);
        const texto = JSON.stringify(visto);
        expect(texto).not.toContain('"dono"');
        expect(texto).not.toContain('beto"');
        const eu = dono === 'ana' ? 0 : dono === 'beto' ? 1 : null;
        expect(visto.eu).toBe(eu);
        expect(visto.partida).toMatchObject({ mao: eu === null ? null : p.maos[eu], monte: p.monte.length });
        expect(visto.partida).not.toHaveProperty('maos');
      }
    }
  });

  it('na forca, a palavra não sai do servidor', () => {
    const s = emDois('forca');
    const { palavra } = s.partida as Forca;
    for (const dono of ['ana', 'beto', 'estranho', null]) expect(JSON.stringify(verSala(s, dono, T0))).not.toContain(palavra);
  });

  it('o relógio só aparece na vez de gente', () => {
    const s = emDois('domino');
    expect(verSala(s, 'ana', s.prazo! - 5_000).restanteMs).toBe(5_000);
    const sozinha = comComputador('domino');
    if (sozinha.partida!.vez !== 0) expect(verSala(sozinha, 'ana', T0).restanteMs).toBeNull();
  });

  it('um pedido estranho não muda nada', () => {
    const s = emDois('domino');
    const vez = s.lugares[s.partida!.vez].dono!;
    for (const pedido of [{}, { tipo: 'bater' }, { tipo: 'jogar' }, { tipo: 'jogar', pedra: '1', ponta: 'direita' }, { tipo: 'comprar', de: 'monte' }, { tipo: '__proto__' }])
      expect(typeof pedirNaSala(s, vez, pedido, T0, ids())).toBe('string');
  });
});
