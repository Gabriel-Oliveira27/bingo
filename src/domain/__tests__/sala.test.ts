import { describe, expect, it } from 'vitest';
import {
  avancar,
  COMPUTADORES,
  computadorReage,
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
  maisLugares,
  novoCodigo,
  pedirNaSala,
  REACAO_VALE_MS,
  REAGE_DEPOIS_MS,
  REAGIR_MS,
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
/** Ana com o resto da mesa completado pelo computador, já jogando. Cada lugar com o seu id, como no site. */
function comComputador(jogo: JogoDeSala, opcoes: object = {}) {
  const novoId = ids();
  return certo(pedirNaSala(nova(jogo, opcoes, novoId), 'ana', { tipo: 'comecar', completar: true }, T0, novoId));
}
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

  it('o Zás e o dominó vão até quatro; o Pife e a forca, até dez, com um computador diferente em cada lugar', () => {
    expect(maisLugares('zas')).toBe(4);
    expect(maisLugares('domino')).toBe(4);
    expect(lerOpcoes('zas', { vagas: 5 }).vagas).toBe(4);
    expect(COMPUTADORES.length).toBeGreaterThanOrEqual(10);
    for (const jogo of ['pife', 'forca'] as const) {
      expect(maisLugares(jogo)).toBe(10);
      let s = comComputador(jogo, { vagas: 10, ate: 1 });
      expect(s.lugares).toHaveLength(10);
      expect(new Set(s.lugares.map((l) => l.nome)).size).toBe(10);
      // A mesa cheia joga até o fim só pelos prazos, sem ninguém travar.
      s = { ...s, lugares: s.lugares.map((l) => ({ ...l, ausente: l.dono !== null })), prazo: T0 };
      for (let i = 0; i < 20_000 && s.fase !== 'fim'; i++) s = avancar(s, s.prazo!);
      expect(s.fase).toBe('fim');
    }
  }, 60_000);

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
    for (const jogo of ['domino', 'pife', 'zas'] as const) {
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

  it('no Zás, as regras escolhidas valem na rodada, e o 7 que troca leva com quem', () => {
    expect(lerOpcoes('zas', null).regras).toEqual({ acumula: true, zeroRoda: false, seteTroca: false });
    expect(lerOpcoes('domino', { regras: { seteTroca: true } })).not.toHaveProperty('regras');
    const novoId = ids();
    const s = avancar(certo(entrarNaSala(nova('zas', { vagas: 2, regras: { seteTroca: true, acumula: false } }, novoId), 'Beto', 'beto', T0, novoId)), T0 + LARGADA_MS);
    type PartidaZas = NonNullable<Extract<Sala, { jogo: 'zas' }>['partida']>;
    const p = s.partida as PartidaZas;
    expect(p.regras).toEqual({ acumula: false, zeroRoda: false, seteTroca: true });
    // Quem está na vez tem o 7 azul (28) e o 1 vermelho (1); a mesa é o 5 azul (26). O outro tem 2, 3 e 4 amarelos.
    const vez = p.vez;
    const outro = 1 - vez;
    const maos = vez === 0 ? [[28, 1], [44, 45, 46]] : [[44, 45, 46], [28, 1]];
    const montada = { ...s, partida: { ...p, maos, mesa: [26], cor: 'azul' as const, acumulado: 0, comprada: null } } as Sala;
    const dono = montada.lugares[vez].dono!;
    expect(pedirNaSala(montada, dono, { tipo: 'jogar', ficha: 28 }, T0 + LARGADA_MS, ids())).toBe('Escolha com quem trocar de mão.');
    const depois = certo(pedirNaSala(montada, dono, { tipo: 'jogar', ficha: 28, com: outro }, T0 + LARGADA_MS, ids()));
    expect((depois.partida as PartidaZas).maos[vez]).toEqual([44, 45, 46]);
    expect((depois.partida as PartidaZas).maos[outro]).toEqual([1]);
  });

  it('no Zás, só quem está na vez vê o que serve', () => {
    const s = emDois('zas');
    const vez = s.partida!.vez;
    for (const [n, dono] of ['ana', 'beto'].entries()) {
      const { partida } = verSala(s, dono, T0) as Extract<ReturnType<typeof verSala>, { jogo: 'zas' }>;
      if (n === vez) expect(partida!.servem.every((f) => partida!.mao!.includes(f))).toBe(true);
      else expect(partida!.servem).toEqual([]);
    }
  });

  it('um pedido estranho não muda nada', () => {
    const s = emDois('domino');
    const vez = s.lugares[s.partida!.vez].dono!;
    for (const pedido of [{}, { tipo: 'bater' }, { tipo: 'jogar' }, { tipo: 'jogar', pedra: '1', ponta: 'direita' }, { tipo: 'comprar', de: 'monte' }, { tipo: '__proto__' }])
      expect(typeof pedirNaSala(s, vez, pedido, T0, ids())).toBe('string');
  });
});

describe('reações', () => {
  it('quem está na mesa reage em qualquer fase, sem mexer no jogo nem no relógio', () => {
    const espera = pedir(nova('pife'), 'ana', { tipo: 'reagir', qual: 'uau' });
    expect(espera.reacoes).toEqual([{ n: 1, lugar: espera.lugares[0].id, qual: 'uau', em: T0 }]);
    const s = emDois('zas');
    const depois = pedir(s, 'beto', { tipo: 'reagir', qual: 'festa' });
    expect({ ...depois, reacoes: undefined }).toEqual({ ...s, reacoes: undefined });
    expect(pedirNaSala(s, 'estranho', { tipo: 'reagir', qual: 'uau' }, T0, ids())).toContain('não está');
    for (const qual of ['oi', '__proto__', 'toString', null, 3]) expect(pedirNaSala(s, 'ana', { tipo: 'reagir', qual }, T0, ids())).toBe('Essa reação não existe.');
  });

  it('quem reage rápido demais não é ouvido, e a sala guarda só as últimas', () => {
    let s = emDois('domino');
    s = pedir(s, 'ana', { tipo: 'reagir', qual: 'boa' });
    expect(pedir(s, 'ana', { tipo: 'reagir', qual: 'aff' }, T0 + REAGIR_MS - 1)).toBe(s);
    s = pedir(s, 'beto', { tipo: 'reagir', qual: 'aff' }, T0 + 1);
    expect(s.reacoes!.map((r) => r.n)).toEqual([1, 2]);
    for (let i = 1; i <= 30; i++) s = pedir(s, 'ana', { tipo: 'reagir', qual: 'triste' }, T0 + i * REAGIR_MS);
    expect(s.reacoes!.length).toBeLessThanOrEqual(12);
    expect(s.reacoes!.at(-1)!.n).toBe(32);
  });

  it('cada um vê de que lugar veio e há quanto tempo; as velhas e as de quem saiu não vão', () => {
    const novoId = ids();
    let s = nova('forca', { vagas: 3 }, novoId);
    s = certo(entrarNaSala(s, 'Beto', 'beto', T0, novoId));
    s = certo(entrarNaSala(s, 'Caio', 'caio', T0, novoId));
    s = pedir(s, 'caio', { tipo: 'reagir', qual: 'nossa' });
    expect(verSala(s, null, T0 + 1_000).reacoes).toEqual([{ n: 1, lugar: 2, qual: 'nossa', ha: 1_000 }]);
    expect(verSala(s, null, T0 + REACAO_VALE_MS).reacoes).toEqual([]);
    // Beto sai antes de começar: Caio passa a ser o lugar 1, e a reação vai com ele.
    s = pedir(s, 'beto', { tipo: 'sair' });
    expect(verSala(s, 'ana', T0).reacoes).toMatchObject([{ lugar: 1 }]);
    s = pedir(s, 'caio', { tipo: 'sair' });
    expect(verSala(s, 'ana', T0).reacoes).toEqual([]);
  });

  /** A mesma rodada terminando, com o relógio em `vezes` instantes diferentes: a sorte de cada reação sai dele. */
  function terminando(antes: Sala, fim: { lugar: number | null; pontos: number }, vezes = 300) {
    const depois = { ...antes, partida: { ...antes.partida!, fim: { grupos: [], sobra: null, foraDaVez: false, ...fim } } } as Sala;
    return Array.from({ length: vezes }, (_, i) => {
      const agora = T0 + i * 7_919;
      const r = computadorReage(antes, depois, agora).reacoes ?? [];
      r.forEach((x, k) => expect(x.em).toBe(agora + REAGE_DEPOIS_MS[k]));
      return r.map((x) => ({ lugar: antes.lugares.findIndex((l) => l.id === x.lugar), qual: x.qual }));
    });
  }
  const COMEMORA = ['festa', 'rindo', 'boa', 'amei'];
  const LAMENTA = ['triste', 'chorando', 'aff', 'que-pena', 'vixe'];

  it('o computador comemora quando ganha e lamenta quando perde, às vezes, e um pouco depois do lance', () => {
    const s = comComputador('pife');
    const vezes = terminando(s, { lugar: 1, pontos: 1 });
    for (const r of vezes) {
      expect(r.length).toBeLessThanOrEqual(2);
      expect(new Set(r.map((x) => x.lugar)).size).toBe(r.length);
      for (const x of r) {
        expect(x.lugar).toBeGreaterThan(0);
        expect(x.lugar === 1 ? COMEMORA : LAMENTA).toContain(x.qual);
      }
    }
    const comemorou = vezes.filter((r) => r.some((x) => x.lugar === 1)).length;
    const lamentou = vezes.filter((r) => r.some((x) => x.lugar !== 1)).length;
    expect(comemorou).toBeGreaterThan(150);
    expect(comemorou).toBeLessThan(300);
    expect(lamentou).toBeGreaterThan(60);
    expect(lamentou).toBeLessThan(240);
  });

  it('quando a pessoa bate bonito o computador se espanta; sem gente olhando, ninguém reage', () => {
    const s = comComputador('pife');
    const vezes = terminando(s, { lugar: 0, pontos: 2 });
    expect(vezes.flat().every((x) => x.lugar > 0)).toBe(true);
    expect(vezes.filter((r) => r.some((x) => ['uau', 'nossa', 'surpresa'].includes(x.qual))).length).toBeGreaterThan(100);
    // Ana deixou o tempo acabar: o computador joga por ela, e não fala por ninguém.
    const ausente = { ...s, lugares: s.lugares.map((l, n) => (n === 0 ? { ...l, ausente: true } : l)) };
    expect(terminando(ausente, { lugar: 1, pontos: 1 }).flat()).toEqual([]);
    // Ninguém reage a um lance qualquer, nem a uma rodada que já tinha terminado.
    expect(computadorReage(s, s, T0)).toBe(s);
    const fim = { ...s, partida: { ...s.partida!, fim: { lugar: 1, grupos: [], sobra: null, foraDaVez: false, pontos: 1 } } } as Sala;
    expect(computadorReage(fim, fim, T0)).toBe(fim);
  });

  it('no Zás, o computador reclama de pagar um +4 acumulado; quem vê a sala recebe a reação para daqui a pouco', () => {
    const s = comComputador('zas');
    const p = s.partida as NonNullable<Extract<Sala, { jogo: 'zas' }>['partida']>;
    const n = (p.lances.at(-1)?.n ?? 0) + 1;
    const pagou = (quantas: number) => ({ ...s, partida: { ...p, lances: [...p.lances, { n, lugar: 2, tipo: 'comprou' as const, quantas, castigo: true }] } }) as Sala;
    const reclamou = Array.from({ length: 100 }, (_, i) => computadorReage(s, pagou(4), T0 + i * 7_919).reacoes ?? []);
    expect(reclamou.filter((r) => r.length).length).toBeGreaterThan(30);
    expect(reclamou.flat().every((r) => r.lugar === s.lugares[2].id && ['eita', 'vixe', 'chorando', 'aff'].includes(r.qual))).toBe(true);
    expect(Array.from({ length: 100 }, (_, i) => computadorReage(s, pagou(2), T0 + i * 7_919).reacoes ?? []).flat()).toEqual([]);
    const com = reclamou.find((r) => r.length)!;
    const sala = { ...s, reacoes: com };
    expect(verSala(sala, 'ana', com[0].em - REAGE_DEPOIS_MS[0]).reacoes).toEqual([{ n: com[0].n, lugar: 2, qual: com[0].qual, ha: -REAGE_DEPOIS_MS[0] }]);
  });

  it('uma sala de antes das reações continua funcionando', () => {
    const velha: Partial<Sala> = pedir(emDois('pife'), 'ana', { tipo: 'reagir', qual: 'eita' });
    delete velha.reacoes;
    expect(verSala(velha as Sala, 'ana', T0).reacoes).toEqual([]);
    expect(pedir(velha as Sala, 'beto', { tipo: 'reagir', qual: 'ufa' }).reacoes).toMatchObject([{ n: 1, qual: 'ufa' }]);
  });
});
