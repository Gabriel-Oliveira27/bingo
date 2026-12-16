import { describe, expect, it } from 'vitest';
import { aleatorioCom, CONTAGEM_MS, CORRIDA_MAX_MS, DURACAO_MS, embaralhar, JOGOS, nomesCurtos } from '@/domain/desempate';
import type { Pincel } from '../desempate/cena';
import { montarCena } from '../desempate/cenas';
import { CHEGADA, escolherQueda } from '../desempate/corrida';
import { montarLista } from '../desempate/lista';
import { POTE, simularPote } from '../desempate/pote';
import { montarRoleta } from '../desempate/roleta';

const nomes = (n: number) => Array.from({ length: n }, (_, i) => `Pessoa${String.fromCharCode(65 + i)}`);

/** Um canvas que só anota o que foi escrito nele. */
function papel() {
  const escritos: string[] = [];
  const nada = () => ({ addColorStop: () => {} });
  const c = new Proxy({} as Record<string, unknown>, {
    get: (alvo, k: string) => {
      if (k === 'measureText') return (t: string) => ({ width: t.length * 30 });
      if (k === 'fillText') return (t: string) => escritos.push(t);
      return alvo[k] ?? nada;
    },
    set: (alvo, k: string, v) => ((alvo[k] = v), true),
  });
  return { pincel: { c, letra: 'sans-serif' } as unknown as Pincel, escritos };
}

describe('as brincadeiras', () => {
  it.each(JOGOS)('%s: termina no tempo combinado e desenha em qualquer instante', (jogo) => {
    for (const n of [2, 3, 7, 24]) {
      const { pincel, escritos } = papel();
      const cena = montarCena(jogo, nomes(n), n - 1, 12345 + n);
      expect(cena.duracaoMs).toBeLessThanOrEqual(DURACAO_MS[jogo]);
      for (let t = 0; t < DURACAO_MS[jogo] + 2500; t += 97) cena.desenhar(pincel, t);
      expect(escritos).toContain(`PessoaA`);
      const tempos = cena.barulhos.map((b) => b.t);
      expect(tempos).toEqual([...tempos].sort((a, b) => a - b));
    }
  });

  it.each(JOGOS)('%s: a mesma semente dá a mesma cena', (jogo) => {
    const barulhos = () => montarCena(jogo, nomes(4), 2, 99).barulhos;
    expect(barulhos()).toEqual(barulhos());
  });

  it('roleta: para na fatia de quem levou, seja quem for, e todo mundo tem o mesmo número de fatias', () => {
    for (let n = 2; n <= 14; n++)
      for (let ganhador = 0; ganhador < n; ganhador++) {
        const r = montarRoleta({ nomes: nomes(n), ganhador, semente: n * 100 + ganhador });
        expect(r.fatias[r.noPonteiro(r.fim)]).toBe(ganhador);
        const contas = nomes(n).map((_, i) => r.fatias.filter((f) => f === i).length);
        expect(new Set(contas).size).toBe(1);
        expect(r.fatias.length).toBeGreaterThanOrEqual(8);
      }
  });

  it('lista: para em quem levou e nunca volta para trás', () => {
    for (let n = 2; n <= 14; n++)
      for (let ganhador = 0; ganhador < n; ganhador++) {
        const l = montarLista({ nomes: nomes(n), ganhador, semente: n * 100 + ganhador });
        expect(l.naLinha(Math.round(l.posicao(l.fim)))).toBe(ganhador);
        for (let t = 0, antes = -1; t <= l.fim; t += 50) {
          expect(l.posicao(t)).toBeGreaterThanOrEqual(antes);
          antes = l.posicao(t);
        }
      }
  });
});

describe('a física', () => {
  it('corrida: alguém cruza a chegada em até 4 segundos, passando pela pista toda', () => {
    for (const n of [2, 3, 5, 10, 24])
      for (let semente = 1; semente <= 3; semente++) {
        const q = escolherQueda(n, semente * 7919);
        expect(q.chegou).toBeGreaterThan(1.4);
        expect(montarCena('corrida', nomes(n), 0, semente * 7919).duracaoMs - CONTAGEM_MS).toBeLessThanOrEqual(CORRIDA_MAX_MS);
        const naChegada = q.quadros[Math.ceil(q.chegou * 60)];
        const maisBaixo = Math.max(...naChegada.map((c) => c.y));
        expect(naChegada[q.primeira].y).toBe(maisBaixo);
        expect(maisBaixo).toBeGreaterThanOrEqual(CHEGADA - 1);
      }
  }, 20_000);

  it('pote: nenhuma bolinha escapa, nem chacoalhando', () => {
    for (const n of [2, 5, 12, 24]) {
      const { quadros, r, cai } = simularPote(n, n * 31);
      quadros.forEach((quadro, q) => {
        quadro.forEach(({ x, y }, i) => {
          const t = (q * 1000) / 60;
          if (t < cai(i)) return;
          expect(Math.abs(x)).toBeLessThan(POTE.meia - r + 12);
          expect(y).toBeLessThan(POTE.fundo - r + 12);
          if (t > 4000 && t < 5400) expect(y).toBeGreaterThan(r - 12);
        });
      });
    }
  });
});

describe('os nomes nas bolinhas', () => {
  it('usa o primeiro nome, e mais um pedaço de quem tem xará', () => {
    expect(nomesCurtos(['Ana Souza', 'Bia Lima', 'Caio'])).toEqual(['Ana', 'Bia', 'Caio']);
    expect(nomesCurtos(['Ana Souza', 'ana Pereira', 'Bia'])).toEqual(['Ana S.', 'ana P.', 'Bia']);
  });
  it('nunca repete', () => {
    for (const iguais of [['Ana', 'Ana'], ['Ana Souza', 'Ana Silva'], ['Ana Souza', 'Ana Silva', 'Ana'], ['ana', 'Ana', 'ANA']])
      expect(new Set(nomesCurtos(iguais).map((n) => n.toLowerCase())).size).toBe(iguais.length);
  });
});

it('embaralhar não perde nem favorece ninguém', () => {
  const primeiro = [0, 0, 0, 0];
  const aleatorio = aleatorioCom(7);
  for (let i = 0; i < 8000; i++) {
    const r = embaralhar([0, 1, 2, 3], aleatorio);
    expect([...r].sort()).toEqual([0, 1, 2, 3]);
    primeiro[r[0]]++;
  }
  for (const vezes of primeiro) expect(Math.abs(vezes - 2000)).toBeLessThan(200);
});
