import { describe, expect, it } from 'vitest';
import {
  chaveDoJogador,
  ehPartidaEnviada,
  ehPartidaJogada,
  juntarPartida,
  medidaDe,
  nomeDoModo,
  partidaDoRecordeAntigo,
  resumir,
  placarDe,
  quadrosDe,
  rankingDe,
  type Jogador,
  type PartidaJogada,
} from '../placar';

const ana: Jogador = { id: 1, nome: 'Ana' };
const bia: Jogador = { id: 2, nome: 'Bia' };
const convidado: Jogador = { id: null, nome: 'Convidado' };

let n = 0;
function partida(jogador: Jogador, dados: Partial<PartidaJogada>): PartidaJogada {
  n++;
  return {
    id: `p${n}`,
    jogo: 'campo-minado',
    modo: '9x9',
    nomeModo: 'Fácil',
    venceu: true,
    pontos: null,
    segundos: 60,
    em: new Date(Date.UTC(2026, 11, 1, 0, n)).toISOString(),
    jogador,
    ...dados,
  };
}

describe('placar por tempo', () => {
  it('fica com o menor tempo ganhando; quem só perdeu vai para o fim', () => {
    const lista = [
      partida(ana, { segundos: 90 }),
      partida(bia, { segundos: 75 }),
      partida(ana, { segundos: 70 }),
      partida(ana, { venceu: false, segundos: 10 }),
      partida(convidado, { venceu: false, segundos: 5 }),
    ];
    const placar = placarDe(resumir(lista), 'campo-minado', '9x9');
    expect(placar.map((l) => [l.jogador.nome, l.melhor, l.partidas, l.vitorias])).toEqual([
      ['Ana', 70, 3, 2],
      ['Bia', 75, 1, 1],
      ['Convidado', null, 1, 0],
    ]);
  });
  it('no empate, quem chegou antes fica na frente', () => {
    const lista = [partida(bia, { segundos: 50 }), partida(ana, { segundos: 50 })];
    expect(placarDe(resumir(lista), 'campo-minado', '9x9').map((l) => l.jogador.nome)).toEqual(['Bia', 'Ana']);
  });
  it('cada modo tem o seu', () => {
    const lista = [partida(ana, { modo: '16x16', nomeModo: 'Médio' }), partida(bia, {})];
    expect(placarDe(resumir(lista), 'campo-minado', '16x16').map((l) => l.jogador.nome)).toEqual(['Ana']);
  });
});

describe('placar por pontos e por vitórias', () => {
  it('casa cheia: a maior pontuação, ganhando ou não', () => {
    const lista = [
      partida(ana, { jogo: 'casa-cheia', modo: '', venceu: false, pontos: 1200, segundos: null }),
      partida(bia, { jogo: 'casa-cheia', modo: '', venceu: false, pontos: 3400, segundos: null }),
      partida(ana, { jogo: 'casa-cheia', modo: '', venceu: false, pontos: 800, segundos: null }),
    ];
    expect(placarDe(resumir(lista), 'casa-cheia', '').map((l) => [l.jogador.nome, l.melhor])).toEqual([
      ['Bia', 3400],
      ['Ana', 1200],
    ]);
  });
  it('salas: quem ganhou mais; empatado, quem precisou de menos partidas', () => {
    const d = { jogo: 'domino' as const, modo: '', segundos: null };
    const lista = [
      partida(ana, { ...d, venceu: true }),
      partida(ana, { ...d, venceu: false }),
      partida(ana, { ...d, venceu: true }),
      partida(bia, { ...d, venceu: true }),
      partida(bia, { ...d, venceu: true }),
      partida(convidado, { ...d, venceu: false }),
    ];
    expect(placarDe(resumir(lista), 'domino', '').map((l) => [l.jogador.nome, l.melhor, l.partidas])).toEqual([
      ['Bia', 2, 2],
      ['Ana', 2, 3],
      ['Convidado', 0, 1],
    ]);
  });
  it('sabe o que decide cada jogo', () => {
    expect(medidaDe('paciencia', 'compra-1')).toBe('tempo');
    expect(medidaDe('casa-cheia', '')).toBe('pontos');
    expect(medidaDe('jogo-pixel', 'sem-fim')).toBe('pontos');
    expect(medidaDe('jogo-pixel', 'campanha')).toBe('pontos');
    expect(medidaDe('jogo-pixel', 'gelo')).toBe('tempo');
    expect(medidaDe('forca', '')).toBe('vitorias');
  });
});

describe('guardar partidas', () => {
  it('não repete a mesma partida e corta as mais velhas', () => {
    const a = partida(ana, {});
    const b = partida(bia, {});
    const c = partida(ana, {});
    expect(juntarPartida([a], a)).toEqual([a]);
    expect(juntarPartida([a, b], c, 2)).toEqual([b, c]);
  });
  it('confere o que veio do armazenamento', () => {
    expect(ehPartidaJogada(partida(ana, {}))).toBe(true);
    expect(ehPartidaJogada(partida(convidado, { pontos: 10, segundos: null }))).toBe(true);
    expect(ehPartidaJogada({ ...partida(ana, {}), jogo: 'xadrez' })).toBe(false);
    expect(ehPartidaJogada({ ...partida(ana, {}), segundos: -1 })).toBe(false);
    expect(ehPartidaJogada({ ...partida(ana, {}), em: 'ontem' })).toBe(false);
    expect(ehPartidaJogada({ ...partida(ana, {}), jogador: { id: '1', nome: 'Ana' } })).toBe(false);
    expect(ehPartidaJogada(null)).toBe(false);
  });
  it('confere o que o navegador manda ao servidor', () => {
    const agora = Date.UTC(2026, 11, 18);
    const enviada: Record<string, unknown> = { ...partida(ana, {}) };
    delete enviada.jogador;
    expect(ehPartidaEnviada(enviada, agora)).toBe(true);
    // O jogador não vem do navegador: o servidor usa o da sessão.
    expect(ehPartidaEnviada({ ...enviada, jogador: { id: 99, nome: 'Outro' } }, agora)).toBe(true);
    expect(ehPartidaEnviada({ ...enviada, pontos: 2e9 }, agora)).toBe(false);
    expect(ehPartidaEnviada({ ...enviada, segundos: 2e6 }, agora)).toBe(false);
    expect(ehPartidaEnviada({ ...enviada, em: new Date(agora + 3_600_000).toISOString() }, agora)).toBe(false);
    expect(ehPartidaEnviada({ ...enviada, em: '2020-01-01T00:00:00.000Z' }, agora)).toBe(false);
    expect(ehPartidaEnviada({ ...enviada, venceu: 'sim' }, agora)).toBe(false);
  });
});

describe('quadros e histórico', () => {
  it('lista os placares com partidas, na ordem do catálogo', () => {
    const lista = [
      partida(ana, { jogo: 'casa-cheia', modo: '', nomeModo: '', pontos: 10, segundos: null }),
      partida(ana, { jogo: 'domino', modo: '', nomeModo: '' }),
      partida(ana, {}),
      partida(bia, {}),
    ];
    expect(quadrosDe(resumir(lista)).map((q) => [q.jogo, q.partidas])).toEqual([
      ['domino', 1],
      ['campo-minado', 2],
      ['casa-cheia', 1],
    ]);
  });
  it('o nome do modo é o da partida mais nova', () => {
    const lista = [partida(ana, { nomeModo: 'Antigo' }), partida(bia, { nomeModo: 'Novo' }), partida(ana, { nomeModo: '' })];
    expect(quadrosDe(resumir(lista))[0].nomeModo).toBe('Novo');
  });
  it('resume cada pessoa em cada modo, na ordem em que jogou', () => {
    const a = partida(ana, { segundos: 90 });
    const b = partida(ana, { segundos: 50 });
    const c = partida(ana, { segundos: 50 });
    const d = partida(ana, { segundos: 10, venceu: false });
    // A ordem da lista não importa: vale a hora de cada partida.
    expect(resumir([d, c, a, b])).toEqual([
      expect.objectContaining({
        jogador: ana,
        partidas: 4,
        vitorias: 3,
        melhorTempo: 50,
        melhorTempoEm: b.em,
        primeiraEm: a.em,
        ultimaEm: d.em,
        ultimaVitoriaEm: c.em,
      }),
    ]);
    expect(chaveDoJogador({ id: null, nome: ' Zé ' })).toBe(chaveDoJogador({ id: null, nome: 'zé' }));
  });
});

describe('recordes de antes do placar', () => {
  it('viram uma partida, com o nome do modo', () => {
    const em = '2026-12-17T00:00:00.000Z';
    expect(partidaDoRecordeAntigo('campo-minado:16x16', 120, ana, em)).toMatchObject({ jogo: 'campo-minado', modo: '16x16', nomeModo: 'Médio', segundos: 120, venceu: true });
    expect(partidaDoRecordeAntigo('campo-minado:11x18', 99, ana, em)?.nomeModo).toBe('Médio, celular em pé');
    expect(partidaDoRecordeAntigo('casa-cheia', 5000, ana, em)).toMatchObject({ jogo: 'casa-cheia', pontos: 5000, segundos: null });
    expect(partidaDoRecordeAntigo('spider:4', 600, ana, em)?.nomeModo).toBe('4 naipes');
    expect(partidaDoRecordeAntigo('paciencia:compra-3', 300, ana, em)?.nomeModo).toBe('Compra de 3');
    expect(partidaDoRecordeAntigo('xadrez:rapido', 10, ana, em)).toBeNull();
    expect(partidaDoRecordeAntigo('domino', 10, ana, em)).toBeNull();
  });
  it('nomeia os modos', () => {
    expect(nomeDoModo('campo-minado', '30x16')).toBe('Difícil');
    expect(nomeDoModo('spider', '1')).toBe('1 naipe');
    expect(nomeDoModo('casa-cheia', '')).toBe('');
  });
});

describe('ranking do início', () => {
  it('conta as vitórias nos jogos da categoria, e desempata por menos partidas', () => {
    const lista = [
      partida(ana, { jogo: 'paciencia', modo: 'compra-1' }),
      partida(ana, { jogo: 'paciencia', modo: 'compra-1', venceu: false }),
      partida(bia, { jogo: 'paciencia', modo: 'compra-1' }),
      partida(bia, { jogo: 'jogo-pixel', modo: 'sem-fim', venceu: false, pontos: 9 }),
      partida(convidado, { jogo: 'domino', modo: '', segundos: null }),
      partida(convidado, { jogo: 'domino', modo: '', segundos: null }),
    ];
    const geral = rankingDe(resumir(lista), 'geral');
    expect(geral.map((l) => [l.jogador.nome, l.vitorias, l.partidas])).toEqual([
      ['Convidado', 2, 2],
      ['Ana', 1, 2],
      ['Bia', 1, 2],
    ]);
    const cartas = rankingDe(resumir(lista), 'cartas');
    expect(cartas.map((l) => l.jogador.nome)).toEqual(['Bia', 'Ana']);
    expect(rankingDe(resumir(lista), 'ao-vivo').map((l) => l.jogador.nome)).toEqual(['Convidado']);
    // Quem só perdeu aparece também, no fim.
    expect(rankingDe(resumir(lista), 'acao')).toMatchObject([{ jogador: bia, vitorias: 0, partidas: 1 }]);
  });
});
