import { describe, expect, it } from 'vitest';
import { CHAVES_JOGOS, JOGOS } from '../catalogo';
import { papelValido, podeAuditar, podeComo, sugerirUsuario, USUARIO_VALIDO } from '../papeis';
import {
  ITENS_VITRINE,
  jogosDoConvidado,
  lerNomes,
  lerResumos,
  lerSelos,
  lerSite,
  lerVitrine,
  moverNaVitrine,
  NOME_MAX,
  nomeDe,
  NOMES_PADRAO,
  RESUMO_MAX,
  resumoDe,
  secaoDe,
  SECOES,
  SELO_MAX,
  SELOS_PADRAO,
  SITE_PADRAO,
  VITRINE_PADRAO,
  type Vitrine,
} from '../site';

describe('papéis', () => {
  it('cada papel pode o que o anterior pode, e nada além', () => {
    expect(podeComo('admin', 'organizador')).toBe(true);
    expect(podeComo('organizador', 'organizador')).toBe(true);
    expect(podeComo('organizador', 'admin')).toBe(false);
    expect(podeComo('jogador', 'organizador')).toBe(false);
  });

  it('cada organizador audita só os próprios eventos; o administrador, todos', () => {
    expect(podeAuditar({ id: 1, papel: 'organizador' }, 1)).toBe(true);
    expect(podeAuditar({ id: 1, papel: 'organizador' }, 2)).toBe(false);
    expect(podeAuditar({ id: 1, papel: 'organizador' }, null)).toBe(false);
    expect(podeAuditar({ id: 1, papel: 'admin' }, 2)).toBe(true);
    expect(podeAuditar({ id: 1, papel: 'admin' }, null)).toBe(true);
    // Quem deixou de ser organizador perde também o arquivo dos eventos que criou.
    expect(podeAuditar({ id: 1, papel: 'jogador' }, 1)).toBe(false);
  });

  it('um papel estranho no banco vira o que menos pode', () => {
    for (const x of ['deus', '', null, undefined, 3, 'ADMIN']) expect(papelValido(x)).toBe('jogador');
  });
});

describe('sugestão de usuário', () => {
  it('usa o primeiro e o último nome, sem acento', () => {
    expect(sugerirUsuario('Ana Lúcia Prado')).toBe('ana.prado');
    expect(sugerirUsuario('  João  ')).toBe('joao');
    expect(sugerirUsuario("Conceição D'Ávila")).toBe('conceicao.avila');
    expect(sugerirUsuario('')).toBe('');
  });

  it('um nome comum sempre dá um usuário que o servidor aceita', () => {
    for (const nome of ['José', 'Maria das Graças', 'Wandercleisson Albuquerque Vasconcelos Filho', 'Zé 2'])
      expect(sugerirUsuario(nome)).toMatch(USUARIO_VALIDO);
  });
});

describe('ajustes do site', () => {
  it('sem nada no banco, vale o padrão: clima normal e todos os jogos', () => {
    expect(lerSite({})).toEqual(SITE_PADRAO);
  });

  it('aproveita o que serve e ignora o resto', () => {
    expect(lerSite({ tema: 'natal', desligados: ['xadrez', 'paciencia', 7] })).toEqual({ ...SITE_PADRAO, tema: 'natal', desligados: ['paciencia'] });
    expect(lerSite({ tema: 'pascoa', desligados: 'paciencia' })).toEqual(SITE_PADRAO);
    expect(lerSite({ desligados: [...CHAVES_JOGOS].reverse() }).desligados).toEqual(CHAVES_JOGOS);
  });

  it('convidado joga só o que foi aberto a ele e está ligado', () => {
    expect(jogosDoConvidado(lerSite({ convidados: ['casa-cheia', 'paciencia', 'bingo'] }))).toEqual(['paciencia', 'casa-cheia']);
    expect(jogosDoConvidado(lerSite({ convidados: ['casa-cheia', 'paciencia'], desligados: ['paciencia'] }))).toEqual(['casa-cheia']);
    // Lista vazia é escolha de quem administra, não falta de ajuste.
    expect(jogosDoConvidado(lerSite({ convidados: [] }))).toEqual([]);
  });
});

describe('tela inicial', () => {
  it('começa com o bingo, o Jogo Pixel e a paciência em destaque, os jogos ao vivo como novos e todo jogo numa seção', () => {
    expect(VITRINE_PADRAO.destaque).toEqual(['bingo', 'jogo-pixel', 'paciencia']);
    expect(lerSite({}).vitrine).toEqual(VITRINE_PADRAO);
    expect(ITENS_VITRINE.every((i) => SECOES.some((s) => VITRINE_PADRAO[s].includes(i)))).toBe(true);
  });

  it('cada item numa seção só, sem o que não existe, e o que faltar vai para os adicionados', () => {
    const v = lerVitrine({ destaque: ['forca', 'bingo', 'xadrez', 'forca'], novos: ['bingo', 'spider'], adicionados: 'tudo' });
    expect(v.destaque).toEqual(['forca', 'bingo']);
    expect(v.novos).toEqual(['spider']);
    expect(v.adicionados).toEqual(ITENS_VITRINE.filter((i) => !['forca', 'bingo', 'spider'].includes(i)));
    expect(lerVitrine(null)).toEqual(VITRINE_PADRAO);
  });

  it('muda o item de seção e de lugar', () => {
    const inicio: Vitrine = { destaque: ['bingo'], novos: ['domino', 'pife', 'forca'], semana: [], adicionados: [] };
    const v = moverNaVitrine(inicio, 'pife', 'destaque');
    expect(v.destaque).toEqual(['bingo', 'pife']);
    expect(v.novos).toEqual(['domino', 'forca']);
    expect(secaoDe(v, 'pife')).toBe('destaque');
    expect(moverNaVitrine(v, 'pife', 'subir').destaque).toEqual(['pife', 'bingo']);
    expect(moverNaVitrine(v, 'domino', 'subir')).toBe(v);
    expect(moverNaVitrine(v, 'forca', 'descer')).toBe(v);
  });
});

describe('selos da tela inicial', () => {
  it('começam com o recado das novas fases e do retrô', () => {
    expect(lerSite({}).selos).toEqual(SELOS_PADRAO);
    expect(SELOS_PADRAO).toEqual({ 'jogo-pixel': 'Novas fases', paciencia: 'Retrô' });
  });

  it('só jogos que existem, sem espaço sobrando, curtos, e vazio não é selo', () => {
    const selos = lerSelos({ bingo: '  Natal   chegou ', xadrez: 'Novo', forca: '   ', pife: 42, domino: 'x'.repeat(40) });
    expect(selos).toEqual({ bingo: 'Natal chegou', domino: 'x'.repeat(SELO_MAX) });
    // Tirar todos é uma escolha: fica sem nenhum, e não volta aos do começo.
    expect(lerSelos({})).toEqual({});
    expect(lerSelos(null)).toEqual(SELOS_PADRAO);
  });
});

describe('nomes e resumos dos jogos', () => {
  it('começam os de sempre, e o bingo também tem nome', () => {
    expect(lerSite({})).toMatchObject({ nomes: {}, resumos: {} });
    expect(nomeDe(SITE_PADRAO, 'zas')).toBe('Zás');
    expect(nomeDe(SITE_PADRAO, 'bingo')).toBe('Bingo 3D');
    expect(resumoDe(SITE_PADRAO, 'pife')).toBe(JOGOS.pife.resumo);
    expect(Object.keys(NOMES_PADRAO)).toEqual(ITENS_VITRINE);
  });

  it('só jogos que existem, sem espaço sobrando e curtos; vazio ou igual ao de sempre volta ao de sempre', () => {
    const nomes = lerNomes({ zas: '  Zás   Turbo ', bingo: 'Bingão', xadrez: 'Xadrez', forca: '   ', pife: 42, domino: 'Dominó', spider: 'x'.repeat(40) });
    expect(nomes).toEqual({ zas: 'Zás Turbo', bingo: 'Bingão', spider: 'x'.repeat(NOME_MAX) });
    const site = lerSite({ nomes, resumos: { zas: 'Cartas coloridas.', bingo: 'Não tem resumo aqui', pife: JOGOS.pife.resumo } });
    expect(nomeDe(site, 'zas')).toBe('Zás Turbo');
    expect(nomeDe(site, 'forca')).toBe('Forca');
    expect(site.resumos).toEqual({ zas: 'Cartas coloridas.' });
    expect(lerResumos({ paciencia: 'y'.repeat(300) }).paciencia).toHaveLength(RESUMO_MAX);
    for (const x of [null, 'zas', [], 3]) expect(lerNomes(x)).toEqual({});
  });
});
