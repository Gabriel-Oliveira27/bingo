import { describe, expect, it } from 'vitest';
import { calcularEstatisticas, numerosQueFecham } from '../estatisticas';
import {
  apurarPremios,
  avaliarPremio,
  compararPlacar,
  fraseDoEmpate,
  fraseDoGanhador,
  gravarRegras,
  lerRegras,
  mesmosPremios,
  nomesDosPremios,
  numerosQueCompletam,
  type Premio,
  premiosEmJogo,
  problemaNasRegras,
  progressoDaCartela,
} from '../premios';

// Primeira cartela da página 1 do PDF, em ordem de linha.
const CARTELA_PDF = [2, 15, 22, 31, 41, 5, 17, 28, 32, 43, 6, 18, 0, 33, 46, 8, 19, 29, 39, 48, 10, 20, 30, 40, 50];
const OUTRA = [1, 11, 21, 31, 42, 3, 12, 23, 33, 44, 4, 13, 0, 34, 45, 7, 14, 24, 35, 47, 9, 16, 25, 36, 49];

const ordem = (nums: number[]) => new Map(nums.map((n, i) => [n, i + 1]));
const cartela = (id: string, numeros = CARTELA_PDF, desde = 0) => ({ id, numeros, desde });

describe('regras gravadas no evento', () => {
  it('vão e voltam iguais, com os brindes', () => {
    const r = { premios: ['linha', 'coluna', 'z', 'cheia'] as Premio[], brindes: { cheia: 'Fogão' } };
    expect(lerRegras(JSON.parse(JSON.stringify(gravarRegras(r))))).toEqual(r);
  });

  it('eventos antigos continuam lidos como foram gravados', () => {
    expect(lerRegras(['cheia'])).toEqual({ premios: ['cheia'], brindes: {} });
    expect(lerRegras(['cheia', 'coluna', 'linha'])).toEqual({ premios: ['linha', 'coluna', 'cheia'], brindes: {} });
    expect(lerRegras(['cantos', 'diagonal'])).toEqual({ premios: ['cantos', 'diagonal'], brindes: {} });
  });

  it('lixo vira o padrão: cartela completa', () => {
    for (const x of [null, 'cheia', [], ['xis', 3, null]]) expect(lerRegras(x)).toEqual({ premios: ['cheia'], brindes: {} });
  });

  it('brinde em branco ou de prêmio desmarcado não fica; texto comprido é cortado', () => {
    const brindes = { cheia: '  Fogão\n 4 bocas ', linha: '   ', coluna: 'Sumiu', z: 7 };
    expect(lerRegras(gravarRegras({ premios: ['linha', 'cheia', 'z'], brindes })).brindes).toEqual({ cheia: 'Fogão 4 bocas' });
    expect(lerRegras(['cheia', { brindes: { cheia: 'x'.repeat(200) } }]).brindes.cheia).toHaveLength(60);
  });

  it('compara os prêmios sem ligar para a ordem', () => {
    expect(mesmosPremios(['linha', 'cheia'], ['cheia', 'linha'])).toBe(true);
    expect(mesmosPremios(['linha'], ['coluna'])).toBe(false);
    expect(mesmosPremios(['linha'], ['linha', 'cheia'])).toBe(false);
  });

  it('explica a escolha que não serve', () => {
    expect(problemaNasRegras({ premios: ['linha', 'coluna', 'x', 'z', 'cheia'] })).toBeNull();
    for (const x of [null, {}, { premios: [] }, { premios: 'cheia' }, { premios: ['xis'] }]) expect(problemaNasRegras(x)).toMatch(/pelo menos um prêmio/);
  });

  it('descreve o que vale, para o meio de uma frase', () => {
    expect(nomesDosPremios(['linha', 'linha-coluna', 'x', 'z', 'cheia'])).toBe('uma linha, a linha + coluna, as diagonais (X), o Z e a cartela completa');
    expect(nomesDosPremios(['cheia'])).toBe('a cartela completa');
  });

  it('diz quem ganhou e o que levou', () => {
    expect(fraseDoGanhador('Ana', 'Fogão')).toBe('Ana ganhou Fogão');
    expect(fraseDoGanhador('Ana')).toBe('Ana ganhou!');
    expect(fraseDoGanhador(undefined, 'Fogão')).toBe('Fogão');
    expect(fraseDoGanhador('', undefined)).toBe('');
  });

  it('diz que houve empate, sem despejar uma lista de nomes no telão', () => {
    expect(fraseDoEmpate([])).toBe('');
    expect(fraseDoEmpate(['Bia', 'Caio'])).toBe('Empatou com Bia e Caio. O desempate foi por sorteio.');
    expect(fraseDoEmpate(['a', 'b', 'c', 'd'])).toMatch(/com outras 4 pessoas\./);
  });
});

describe('avaliarPremio', () => {
  it('cartela completa só com os 24 números', () => {
    const quase = CARTELA_PDF.filter((n) => n && n !== 50);
    expect(avaliarPremio(CARTELA_PDF, ordem(quase), 'cheia')).toMatchObject({ faltam: 1, numerosFaltando: [50], bola: null });
    expect(avaliarPremio(CARTELA_PDF, ordem([...quase, 7, 50]), 'cheia')).toMatchObject({ faltam: 0, bola: 25 });
  });

  it('linha é deitada, coluna é em pé: uma não vale pela outra', () => {
    const linha = [2, 15, 22, 31, 41];
    expect(avaliarPremio(CARTELA_PDF, ordem(linha), 'linha')).toMatchObject({ faltam: 0, bola: 5, grupo: [0, 1, 2, 3, 4] });
    expect(avaliarPremio(CARTELA_PDF, ordem(linha), 'coluna').bola).toBeNull();
    const coluna = [2, 5, 6, 8, 10];
    expect(avaliarPremio(CARTELA_PDF, ordem(coluna), 'coluna')).toMatchObject({ faltam: 0, bola: 5, grupo: [0, 5, 10, 15, 20] });
    expect(avaliarPremio(CARTELA_PDF, ordem(coluna), 'linha').bola).toBeNull();
  });

  it('a linha e a coluna do meio fecham com 4 números, pelo centro livre', () => {
    expect(avaliarPremio(CARTELA_PDF, ordem([6, 18, 33, 46]), 'linha').bola).toBe(4);
    expect(avaliarPremio(CARTELA_PDF, ordem([22, 28, 29, 30]), 'coluna').bola).toBe(4);
  });

  it('linha + coluna pede uma de cada na mesma cartela, em qualquer lugar', () => {
    const linhaDoMeio = [6, 18, 33, 46];
    const ultimaColuna = [41, 43, 48, 50];
    expect(avaliarPremio(CARTELA_PDF, ordem(linhaDoMeio), 'linha-coluna').bola).toBeNull();
    // A casa em que elas se cruzam vale para as duas: 9 casas, menos o centro livre.
    expect(avaliarPremio(CARTELA_PDF, ordem([...linhaDoMeio, ...ultimaColuna]), 'linha-coluna')).toMatchObject({
      bola: 8,
      grupo: [4, 9, 10, 11, 12, 13, 14, 19, 24],
    });
    // Duas linhas não servem no lugar de uma linha e uma coluna.
    expect(avaliarPremio(CARTELA_PDF, ordem([...linhaDoMeio, 2, 15, 22, 31, 41]), 'linha-coluna').bola).toBeNull();
  });

  it('X são as duas diagonais: 8 números e o centro livre. Uma só não vale', () => {
    const x = [2, 17, 39, 50, 41, 32, 19, 10];
    expect(avaliarPremio(CARTELA_PDF, ordem(x), 'x')).toMatchObject({ bola: 8, grupo: [0, 4, 6, 8, 12, 16, 18, 20, 24] });
    expect(avaliarPremio(CARTELA_PDF, ordem(x.slice(0, 4)), 'x')).toMatchObject({ bola: null, faltam: 4 });
    expect(avaliarPremio(CARTELA_PDF, ordem(x), 'z').bola).toBeNull();
  });

  it('Z são a primeira linha, a última e a diagonal que liga as duas: 12 números', () => {
    const z = [2, 15, 22, 31, 41, 32, 19, 10, 20, 30, 40, 50];
    expect(avaliarPremio(CARTELA_PDF, ordem(z), 'z')).toMatchObject({ bola: 12, grupo: [0, 1, 2, 3, 4, 8, 12, 16, 20, 21, 22, 23, 24] });
    // Com a outra diagonal fica um Z ao contrário, que não vale.
    const espelhado = [2, 15, 22, 31, 41, 17, 39, 10, 20, 30, 40, 50];
    expect(avaliarPremio(CARTELA_PDF, ordem(espelhado), 'z')).toMatchObject({ bola: null, faltam: 2 });
  });

  it('os prêmios de eventos antigos continuam valendo', () => {
    expect(avaliarPremio(CARTELA_PDF, ordem([2, 41, 10, 50]), 'cantos')).toMatchObject({ bola: 4, grupo: [0, 4, 20, 24] });
    expect(avaliarPremio(CARTELA_PDF, ordem([41, 32, 19, 10]), 'diagonal')).toMatchObject({ bola: 4, grupo: [4, 8, 12, 16, 20] });
  });

  it('bate com a conta feita na força bruta, bola por bola', () => {
    let semente = 7;
    const aleatorio = (limite: number) => {
      semente = (Math.imul(semente, 1103515245) + 12345) & 0x7fffffff;
      return (semente >> 8) % limite;
    };
    // Escrito à parte das regras de propósito: confere a cartela como uma pessoa conferiria.
    const L = [0, 1, 2, 3, 4];
    const conferir: Record<'linha' | 'coluna' | 'linha-coluna' | 'x' | 'z' | 'cheia', (tem: (l: number, c: number) => boolean) => boolean> = {
      linha: (tem) => L.some((l) => L.every((c) => tem(l, c))),
      coluna: (tem) => L.some((c) => L.every((l) => tem(l, c))),
      'linha-coluna': (tem) => conferir.linha(tem) && conferir.coluna(tem),
      x: (tem) => L.every((i) => tem(i, i) && tem(i, 4 - i)),
      z: (tem) => L.every((i) => tem(0, i) && tem(i, 4 - i) && tem(4, i)),
      cheia: (tem) => L.every((l) => L.every((c) => tem(l, c))),
    };
    for (let vez = 0; vez < 60; vez++) {
      const bolas = Array.from({ length: 50 }, (_, i) => i + 1);
      for (let i = bolas.length - 1; i > 0; i--) {
        const j = aleatorio(i + 1);
        [bolas[i], bolas[j]] = [bolas[j], bolas[i]];
      }
      for (const premio of ['linha', 'coluna', 'linha-coluna', 'x', 'z', 'cheia'] as const) {
        const esperado =
          bolas.findIndex((_, i) => {
            const saiu = new Set(bolas.slice(0, i + 1));
            return conferir[premio]((l, c) => !CARTELA_PDF[l * 5 + c] || saiu.has(CARTELA_PDF[l * 5 + c]));
          }) + 1;
        expect(avaliarPremio(CARTELA_PDF, ordem(bolas), premio).bola).toBe(esperado);
      }
    }
  });
});

describe('numerosQueCompletam', () => {
  it('junta todos os caminhos a um número do prêmio', () => {
    // Falta o 41 para a primeira linha e o 43 para a segunda.
    expect(numerosQueCompletam(CARTELA_PDF, new Set([2, 15, 22, 31, 5, 17, 28, 32]), 'linha').sort((a, b) => a - b)).toEqual([41, 43]);
    expect(numerosQueCompletam(CARTELA_PDF, new Set([2, 15, 22, 31, 41]), 'linha')).toEqual([]);
  });
});

describe('apurarPremios', () => {
  const VALENDO: Premio[] = ['linha', 'coluna', 'cheia'];
  const completar = (g: number[], menos: number[]) => g.filter((n) => n && !menos.includes(n));

  it('o prêmio sai para quem completa primeiro e fecha; o próximo continua valendo', () => {
    // Ana fecha a linha do meio na 4ª bola. Bia fecha a dela na 8ª (4, 13, 34, 45), tarde demais.
    const bolas = [6, 18, 33, 46, 4, 13, 34, 45];
    const r = apurarPremios([cartela('ana'), cartela('bia', OUTRA)], ordem(bolas), VALENDO);
    expect(r).toEqual([
      { premio: 'linha', bola: 4, ganhador: 'ana', empatados: [] },
      { premio: 'coluna', bola: null, ganhador: null, empatados: [] },
      { premio: 'cheia', bola: null, ganhador: null, empatados: [] },
    ]);
    expect(premiosEmJogo(r)).toEqual(['coluna', 'cheia']);
  });

  it('quem já levou a linha segue disputando o resto', () => {
    const bolas = [6, 18, 33, 46, 22, 28, 29, 30];
    const r = apurarPremios([cartela('ana'), cartela('bia', OUTRA)], ordem(bolas), VALENDO);
    expect(r[1]).toMatchObject({ premio: 'coluna', bola: 8, ganhador: 'ana' });
    const p = progressoDaCartela(cartela('ana'), ordem(bolas), r);
    expect(p.vitorias.map((v) => v.premio)).toEqual(['linha', 'coluna']);
    expect(p).toMatchObject({ acabou: false, alvo: 'cheia', faltam: 16 });
  });

  it('uma bola pode dar dois prêmios à mesma cartela', () => {
    // O 2 é o canto da primeira linha e da primeira coluna: fecha as duas de uma vez.
    const duplo = apurarPremios([cartela('a')], ordem([15, 22, 31, 41, 5, 6, 8, 10, 2]), VALENDO);
    expect(duplo.map((r) => [r.bola, r.ganhador])).toEqual([[9, 'a'], [9, 'a'], [null, null]]);
  });

  it('na mesma bola, um só leva, e quem perdeu o desempate não conta como ganhador', () => {
    const gente = ['a', 'b', 'c'].map((id) => cartela(id));
    const bolas = ordem([6, 18, 33, 46]);
    const [linha] = apurarPremios(gente, bolas, VALENDO);
    expect([linha.ganhador, ...linha.empatados].sort()).toEqual(['a', 'b', 'c']);
    const vitorias = gente.map((c) => progressoDaCartela(c, bolas, apurarPremios(gente, bolas, VALENDO)).vitorias.length);
    expect(vitorias.sort()).toEqual([0, 0, 1]);
  });

  it('o desempate dá sempre o mesmo nome: com mais bolas, em outra ordem de cartelas e sem quem perdeu', () => {
    const gente = ['a', 'b', 'c', 'd'].map((id) => cartela(id));
    const bolas = [6, 18, 33, 46];
    const [{ ganhador, empatados }] = apurarPremios(gente, ordem(bolas), ['linha']);
    const quem = (cs: typeof gente, bs = bolas) => apurarPremios(cs, ordem(bs), ['linha'])[0].ganhador;
    expect(quem([...gente].reverse())).toBe(ganhador);
    expect(quem(gente, [...bolas, 4, 13, 34])).toBe(ganhador);
    expect(quem(gente.filter((c) => c.id !== empatados[0]))).toBe(ganhador);
    // Se quem ganhou sai do evento, passa para outra.
    expect(quem(gente.filter((c) => c.id !== ganhador))).toBe(empatados[0]);
  });

  it('o desempate é justo: cada cartela ganha perto da mesma quantidade de vezes', () => {
    const ids = Array.from({ length: 4 }, (_, i) => `${i}f1c2d3e-0000-4000-8000-00000000000${i}`);
    const gente = ids.map((id) => cartela(id));
    const vezes = new Map(ids.map((id) => [id, 0]));
    const outros = Array.from({ length: 50 }, (_, i) => i + 1).filter((n) => !CARTELA_PDF.includes(n));
    let rodadas = 0;
    for (const x of outros) for (const y of outros) for (const z of outros) {
      if (x === y || y === z || x === z) continue;
      const { ganhador } = apurarPremios(gente, ordem([x, y, 6, 18, z, 33, 46]), ['linha'])[0];
      vezes.set(ganhador!, vezes.get(ganhador!)! + 1);
      rodadas++;
    }
    for (const n of vezes.values()) expect(Math.abs(n / rodadas - 0.25)).toBeLessThan(0.02);
  });

  it('depois que o último prêmio sai, a rodada acaba: quem completa em seguida não ganha', () => {
    const bolas = [...completar(CARTELA_PDF, []), ...completar(OUTRA, CARTELA_PDF)];
    const r = apurarPremios([cartela('bia', OUTRA), cartela('ana')], ordem(bolas), VALENDO);
    expect(r[2]).toEqual({ premio: 'cheia', bola: 24, ganhador: 'ana', empatados: [] });
    expect(premiosEmJogo(r)).toEqual([]);
    expect(progressoDaCartela(cartela('ana'), ordem(bolas), r)).toMatchObject({ acabou: true, faltam: 0 });
    expect(progressoDaCartela(cartela('bia', OUTRA), ordem(bolas), r)).toMatchObject({ acabou: true, vitorias: [] });
  });

  it('com um prêmio só, também é de uma pessoa só', () => {
    const r = apurarPremios([cartela('ana'), cartela('bia', OUTRA)], ordem([6, 18, 33, 46, 4, 13, 34, 45]), ['linha']);
    expect(r).toEqual([{ premio: 'linha', bola: 4, ganhador: 'ana', empatados: [] }]);
  });

  it('cartela entregue no meio da rodada não toma um prêmio que já saiu', () => {
    const bolas = [6, 18, 33, 46, 4, 13, 34, 45, 50];
    // A atrasada tem a linha do meio completa desde a 4ª bola, mas chegou depois da 8ª.
    const r = apurarPremios([cartela('atrasada', CARTELA_PDF, 8), cartela('bia', OUTRA)], ordem(bolas), VALENDO);
    expect(r[0]).toMatchObject({ bola: 8, ganhador: 'bia' });
    // Sozinha, ela leva com a primeira bola depois de chegar.
    expect(apurarPremios([cartela('atrasada', CARTELA_PDF, 8)], ordem(bolas.slice(0, 8)), VALENDO)[0].bola).toBeNull();
    expect(apurarPremios([cartela('atrasada', CARTELA_PDF, 8)], ordem(bolas), VALENDO)[0].bola).toBe(9);
  });
});

describe('progressoDaCartela', () => {
  it('mostra o que falta para o próximo prêmio em jogo, não para o que já saiu', () => {
    const bolas = [6, 18, 33, 46, 4, 13, 34];
    const r = apurarPremios([cartela('ana'), cartela('bia', OUTRA)], ordem(bolas), ['linha', 'coluna', 'cheia']);
    // Bia está a um número da linha, mas esse prêmio já é da Ana.
    const bia = progressoDaCartela(cartela('bia', OUTRA), ordem(bolas), r);
    expect(bia).toMatchObject({ alvo: 'coluna', vitorias: [], acabou: false });
    expect(bia.faltam).toBeGreaterThan(1);
  });
});

describe('compararPlacar', () => {
  const ordenar = (lista: (Parameters<typeof compararPlacar>[0] & { id: string })[]) => [...lista].sort(compararPlacar).map((c) => c.id);

  it('durante a rodada, quem falta menos vem primeiro, depois quem acertou mais', () => {
    const base = { acabou: false, vitorias: [] };
    expect(ordenar([
      { ...base, id: 'longe', faltam: 3, acertos: 9 },
      { ...base, id: 'perto', faltam: 1, acertos: 4, vitorias: [{ premio: 'linha' }] },
      { ...base, id: 'perto, com mais acertos', faltam: 1, acertos: 6 },
    ])).toEqual(['perto, com mais acertos', 'perto', 'longe']);
  });

  it('com a rodada decidida, quem ganhou vem antes, pelo maior prêmio', () => {
    const base = { acabou: true, acertos: 20 };
    expect(ordenar([
      { ...base, id: 'quase', faltam: 1, vitorias: [] },
      { ...base, id: 'linha', faltam: 9, vitorias: [{ premio: 'linha' }] },
      { ...base, id: 'fogão', faltam: 0, vitorias: [{ premio: 'cheia' }] },
      { ...base, id: 'empatou no fogão', faltam: 0, vitorias: [] },
    ])).toEqual(['fogão', 'linha', 'empatou no fogão', 'quase']);
  });
});

describe('estatísticas dos prêmios', () => {
  const cartelas = [
    { id: 'a', numeros: CARTELA_PDF, marcados: [6, 18] },
    { id: 'b', numeros: OUTRA, marcados: [] },
  ];
  const apurar = (bolas: number[], premios: Premio[]) => apurarPremios(cartelas.map((c) => ({ ...c, desde: 0 })), ordem(bolas), premios);

  it('conta quem ficou a um número na bola em que o prêmio saiu', () => {
    const naTrave = (bolas: number[]) => calcularEstatisticas(cartelas, bolas, apurar(bolas, ['linha', 'cheia']), 50);
    expect(naTrave([6, 18, 33]).naTrave).toBe(0);
    // Bia já tinha 4, 13 e 34 quando Ana fechou.
    expect(naTrave([4, 13, 34, 6, 18, 33, 46]).naTrave).toBe(1);
    // Aqui ela só chegou perto depois.
    const e = naTrave([6, 18, 33, 46, 4, 13, 34]);
    expect(e.naTrave).toBe(0);
    expect(e.porLetra.find((l) => l.letra === 'G')?.bolas).toBe(2);
    expect(e.atencao).toBe(0.25); // Ana marcou 2 de 4, Bia 0 de 3
  });

  it('só mostra os números que fecham um prêmio ainda em jogo', () => {
    const antes = [6, 18, 33, 4, 13, 34];
    expect(numerosQueFecham(cartelas, new Set(antes), apurar(antes, ['linha', 'cheia'])).map((n) => n.numero)).toEqual([45, 46]);
    const depois = [...antes, 46];
    expect(numerosQueFecham(cartelas, new Set(depois), apurar(depois, ['linha', 'cheia']))).toEqual([]);
  });
});
