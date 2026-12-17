import { describe, expect, it } from 'vitest';
import { chutar, darForca, dizer, jogadaNaForca, lerPalavra, MAIOR_DICA, PARTES, porPalavra, semAcento, separa, verForca, type Forca } from '../jogos/forca';
import { palavras } from '../jogos/palavras';

const PALAVRAS = palavras();
const certo = (r: Forca | string) => {
  if (typeof r === 'string') throw new Error(r);
  return r;
};
/** Uma rodada já com a palavra, aberta pelo lugar 0. */
const com = (palavra: string, pessoas = 3): Forca => ({ ...darForca(pessoas, false, 0), palavra, dica: 'Teste' });
const folha = (p: Forca, lugar: number | null = null) => verForca(p, lugar).casas.map((c) => c ?? '_').join('');
const ditas = (letras: string) => [...letras].map((letra) => ({ letra, lugar: 0 }));
/** Cada um na sua vez diz uma letra. */
const dizerTodas = (p: Forca, letras: string) => [...letras].reduce((x, l) => certo(dizer(x, x.vez, l)), p);

describe('a lista de palavras', () => {
  it('todas cabem na folha, têm dica e não se repetem', () => {
    expect(PALAVRAS.length).toBeGreaterThan(300);
    for (const { palavra, dica } of PALAVRAS) {
      expect(lerPalavra(palavra)).toEqual({ palavra });
      expect(dica.length).toBeLessThanOrEqual(MAIOR_DICA);
    }
    expect(new Set(PALAVRAS.map((p) => semAcento(p.palavra))).size).toBe(PALAVRAS.length);
  });

  it('a sala não repete palavra até ver todas', () => {
    let usadas: string[] = [];
    for (let i = 0; i < 80; i++) usadas = darForca(2, false, 0, usadas).usadas;
    expect(new Set(usadas).size).toBe(80);
    const todas = PALAVRAS.map((p) => p.palavra);
    expect(todas).toContain(darForca(2, false, 0, todas).palavra);
  });
});

describe('dizer uma letra', () => {
  it('abre todas as casas dela, com acento e cedilha, e quem acertou continua', () => {
    let p = certo(dizer(com('MAÇÃ DO AMOR'), 0, 'A'));
    expect(folha(p)).toBe('_A_Ã __ A___');
    expect(p).toMatchObject({ vez: 0, boneco: [], ditas: [{ letra: 'A', lugar: 0 }] });
    expect(p.lances.at(-1)).toMatchObject({ tipo: 'disse', letra: 'A', casas: [1, 3, 8] });
    p = certo(dizer(p, 0, 'C'));
    expect(folha(p)).toBe('_AÇÃ __ A___');
  });

  it('espaço e hífen já vêm na folha', () => {
    expect(folha(com('GUARDA-ROUPA'))).toBe('______-_____');
    expect(folha(com('PÔR DO SOL'))).toBe('___ __ ___');
  });

  it('errada, risca uma parte do boneco e passa a vez', () => {
    const p = certo(dizer(com('SOFÁ'), 0, 'Z'));
    expect(p).toMatchObject({ vez: 1, boneco: [0], ditas: [{ letra: 'Z', lugar: 0 }], fim: null });
    // Cada parte fica com o nome de quem errou.
    expect(dizerTodas(p, 'XWK')).toMatchObject({ vez: 1, boneco: [0, 1, 2, 0] });
  });

  it('recusa letra repetida, fora da vez e o que não é letra, sem castigo', () => {
    const p = certo(dizer(com('SOFÁ'), 0, 'Z'));
    expect(dizer(p, 1, 'Z')).toBe('A letra Z já foi.');
    expect(dizer(p, 0, 'A')).toBe('Ainda não é a sua vez.');
    for (const x of ['', 'a', 'Á', 'AB', '1', ' ', null, 7, {}]) expect(dizer(p, 1, x)).toBe('Escolha uma letra.');
  });

  it('quem abre a última casa leva 1 ponto', () => {
    const p = dizerTodas(com('SOFÁ'), 'SOFA');
    expect(p.fim).toEqual({ lugar: 0, como: 'letra', pontos: 1 });
    expect(folha(p)).toBe('SOFÁ');
    expect(dizer(p, 0, 'B')).toBe('A rodada já terminou.');
  });
});

describe('chutar a palavra', () => {
  it('certo com três letras ou mais escondidas vale 2; com menos, 1', () => {
    expect(certo(chutar(com('SOFÁ'), 0, 'sofa')).fim).toEqual({ lugar: 0, como: 'chute', pontos: 2 });
    expect(certo(chutar(dizerTodas(com('SOFÁ'), 'S'), 0, 'SOFÁ')).fim).toMatchObject({ pontos: 2 });
    expect(certo(chutar(dizerTodas(com('SOFÁ'), 'SO'), 0, 'SOFÁ')).fim).toMatchObject({ pontos: 1 });
    expect(certo(chutar(com('GUARDA-ROUPA'), 0, 'guardaroupa')).fim).toMatchObject({ lugar: 0 });
  });

  it('errado custa duas partes, passa a vez e mostra o que foi dito na forma da palavra', () => {
    const p = certo(chutar(com('PÔR DO SOL'), 0, 'mar do sul'));
    expect(p).toMatchObject({ vez: 1, boneco: [0, 0], fim: null });
    expect(p.lances.at(-1)).toMatchObject({ tipo: 'chutou', palavra: 'MAR DO SUL', certo: false });
    expect(folha(p)).toBe('___ __ ___');
  });

  it('com o número errado de letras não vale como chute', () => {
    expect(chutar(com('SOFÁ'), 0, 'sofás')).toBe('A palavra tem 4 letras.');
    expect(chutar(com('SOFÁ'), 0, '')).toBe('A palavra tem 4 letras.');
    expect(chutar(com('SOFÁ'), 0, null)).toBe('A palavra tem 4 letras.');
  });
});

describe('o boneco pronto', () => {
  it('acaba a rodada: ninguém leva, e a palavra aparece', () => {
    const p = certo(dizer({ ...com('SOFÁ'), boneco: [1, 2, 0, 1, 2] }, 0, 'B'));
    expect(p.fim).toEqual({ lugar: null, como: 'enforcou', pontos: 0 });
    expect(verForca(p, null)).toMatchObject({ palavra: 'SOFÁ', casas: [null, null, null, null] });
  });

  it('o chute errado não passa de seis partes', () => {
    const p = certo(chutar({ ...com('SOFÁ'), boneco: [1, 2, 0, 1, 2] }, 0, 'TATU'));
    expect(p.boneco).toEqual([1, 2, 0, 1, 2, 0]);
    expect(p.boneco).toHaveLength(PARTES);
    expect(p.fim).toMatchObject({ como: 'enforcou' });
  });
});

describe('quando a turma põe a palavra', () => {
  const aberta = () => darForca(3, true, 1);

  it('quem abre escreve, e os outros adivinham a partir do próximo', () => {
    const antes = aberta();
    expect(antes).toMatchObject({ passo: 'palavra', autor: 1, vez: 1, palavra: '' });
    expect(dizer(antes, 1, 'A')).toBe('Falta a palavra desta rodada.');
    expect(porPalavra(antes, 0, 'sofá')).toBe('Quem põe a palavra agora é outra pessoa.');
    const p = certo(porPalavra(antes, 1, ' sofá  cama ', ' Na  sala '));
    expect(p).toMatchObject({ passo: 'letras', palavra: 'SOFÁ CAMA', dica: 'Na sala', vez: 2 });
    expect(p.lances).toMatchObject([{ tipo: 'pos', lugar: 1 }]);
    expect(porPalavra(p, 1, 'outra')).toBe('A palavra já está na mesa.');
    // A vez nunca cai em quem pôs a palavra.
    expect(dizerTodas(p, 'ZX').vez).toBe(2);
  });

  it('sem ideia, sai uma da lista, com a dica dela', () => {
    const p = certo(porPalavra(aberta(), 1));
    expect(PALAVRAS).toContainEqual({ palavra: p.palavra, dica: p.dica });
  });

  it('se ninguém adivinha, o ponto é de quem pôs', () => {
    let p = certo(porPalavra(darForca(2, true, 0), 0, 'sofá'));
    p = dizerTodas(p, 'BCDEGH');
    expect(p.fim).toEqual({ lugar: 0, como: 'enforcou', pontos: 1 });
  });

  it('confere o que a pessoa escreve', () => {
    expect(lerPalavra('  guarda - chuva ')).toEqual({ palavra: 'GUARDA-CHUVA' });
    expect(lerPalavra('-coração-')).toEqual({ palavra: 'CORAÇÃO' });
    expect(lerPalavra('')).toBe('Escreva uma palavra.');
    expect(lerPalavra(' - ')).toBe('Escreva uma palavra.');
    for (const x of ['abc1', 'olá!', 'наука', '😀😀😀']) expect(lerPalavra(x)).toBe('Use só letras, espaço e hífen.');
    expect(lerPalavra('oi')).toContain('três letras');
    expect(lerPalavra('aáà')).toContain('letras diferentes');
    expect(lerPalavra('anticonstitucional')).toContain('até 14');
    expect(lerPalavra('uma frase muito comprida mesmo')).toContain('no máximo 24');
    for (const x of [null, 7, {}, ['sofá']]) expect(typeof lerPalavra(x)).toBe('string');
  });
});

describe('o que cada um vê', () => {
  it('a palavra só vai para quem a pôs, até a rodada acabar', () => {
    const p = certo(porPalavra(darForca(3, true, 0), 0, 'geladeira'));
    expect(verForca(p, 0).palavra).toBe('GELADEIRA');
    for (const lugar of [1, 2, null]) {
      expect(JSON.stringify(verForca(p, lugar))).not.toContain('GELADEIRA');
      expect(JSON.stringify(verForca(p, lugar))).not.toContain('usadas');
    }
    const fim = certo(chutar(p, 1, 'geladeira'));
    for (const lugar of [0, 1, 2, null]) expect(verForca(fim, lugar).palavra).toBe('GELADEIRA');
  });
});

describe('o computador', () => {
  it('só faz lance permitido e toda rodada termina', () => {
    const como = { letra: 0, chute: 0, enforcou: 0 };
    for (let vez = 0; vez < 400; vez++) {
      let p = darForca(2 + (vez % 5), vez % 2 === 1, vez % 2);
      for (let i = 0; !p.fim; i++) {
        if (i > 200) throw new Error('não termina');
        const j = jogadaNaForca(p);
        p = certo(j.tipo === 'palavra' ? porPalavra(p, p.vez) : j.tipo === 'chutar' ? chutar(p, p.vez, j.palavra) : dizer(p, p.vez, j.letra));
      }
      como[p.fim.como]++;
    }
    // Nem acerta sempre, nem perde sempre.
    expect(como.letra + como.chute).toBeGreaterThan(200);
  });

  it('não olha a palavra: com a mesma folha, joga igual', () => {
    const sortear = (n: number) => Math.floor(n * 0.37);
    const duas = ['CARTEIRO', 'PADEIROS'].map((x) => com(x));
    expect(jogadaNaForca(duas[0], sortear)).toEqual(jogadaNaForca(duas[1], sortear));
  });

  it('reconhece uma palavra da lista quando mais da metade aparece', () => {
    let p = { ...com('VIOLÃO'), ditas: ditas('VIO') };
    expect(jogadaNaForca(p, () => 1)).toEqual({ tipo: 'chutar', palavra: 'VIOLÃO' });
    p = { ...com('VIOLÃO'), ditas: ditas('VIOL') };
    expect(jogadaNaForca(p, () => 0)).toEqual({ tipo: 'letra', letra: 'A' });
  });
});

it('cada casa da palavra é uma letra ou um separador', () => {
  for (const { palavra } of PALAVRAS) for (const c of palavra) expect(separa(c) || /^[A-Z]$/.test(semAcento(c))).toBe(true);
});
