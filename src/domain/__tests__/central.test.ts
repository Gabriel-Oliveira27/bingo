import { describe, expect, it } from 'vitest';
import { CHAVES_JOGOS } from '../catalogo';
import { papelValido, podeComo, sugerirUsuario, USUARIO_VALIDO } from '../papeis';
import { lerSite, SITE_PADRAO } from '../site';

describe('papéis', () => {
  it('cada papel pode o que o anterior pode, e nada além', () => {
    expect(podeComo('admin', 'organizador')).toBe(true);
    expect(podeComo('organizador', 'organizador')).toBe(true);
    expect(podeComo('organizador', 'admin')).toBe(false);
    expect(podeComo('jogador', 'organizador')).toBe(false);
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
    expect(lerSite({ tema: 'natal', desligados: ['xadrez', 'paciencia', 7] })).toEqual({ tema: 'natal', desligados: ['paciencia'] });
    expect(lerSite({ tema: 'pascoa', desligados: 'paciencia' })).toEqual(SITE_PADRAO);
    expect(lerSite({ desligados: [...CHAVES_JOGOS].reverse() }).desligados).toEqual(CHAVES_JOGOS);
  });
});
