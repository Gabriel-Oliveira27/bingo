import { describe, expect, it } from 'vitest';
import { ACOES, acoesDo, ehAcao, fraseDa, GRUPOS, gravarVisto, ONLINE_MS, presencaDe } from '../auditoria';
import { AVATARES, corDasIniciais, ehAvatar, GRUPOS_AVATAR, iniciais, NOME_AVATAR } from '../avatares';

describe('auditoria', () => {
  it('cada ação tem frase e grupo, e todo grupo tem ação', () => {
    for (const a of Object.keys(ACOES)) {
      expect(ehAcao(a)).toBe(true);
      expect(fraseDa(a, 'Ana Prado', 'Jogador').length).toBeGreaterThan(5);
    }
    for (const g of GRUPOS) expect(acoesDo(g).length).toBeGreaterThan(0);
    expect(acoesDo('convites')).toContain('convite-criado');
  });

  it('as frases levam o alvo e o detalhe', () => {
    expect(fraseDa('convite-criado', 'Ana Prado', 'organizador')).toBe('convidou Ana Prado como organizador');
    expect(fraseDa('convite-criado', 'Ana Prado', null)).toBe('convidou Ana Prado');
    expect(fraseDa('convite-aceito', null, 'ana.prado')).toBe('entrou pelo convite, como ana.prado');
    expect(fraseDa('clima', null, 'Natal')).toBe('mudou o clima do site para Natal');
    expect(fraseDa('usuario-excluido', null, null)).toBe('excluiu o usuário de alguém');
  });

  it('uma ação que não existe mais ainda vira texto', () => {
    expect(ehAcao('coisa-antiga')).toBe(false);
    expect(ehAcao('toString')).toBe(false);
    expect(fraseDa('coisa-antiga', null, null)).toBe('coisa antiga');
  });
});

describe('on-line', () => {
  const agora = new Date('2026-12-17T20:00:00Z');
  const antes = (ms: number) => new Date(agora.getTime() - ms);

  it('separa quem está on-line, usou hoje, na semana, antes ou nunca', () => {
    expect(presencaDe(antes(30_000), agora)).toBe('online');
    expect(presencaDe(antes(ONLINE_MS - 1), agora)).toBe('online');
    expect(presencaDe(antes(ONLINE_MS), agora)).toBe('hoje');
    expect(presencaDe(antes(23 * 3600e3), agora)).toBe('hoje');
    expect(presencaDe(antes(3 * 86400e3), agora)).toBe('semana');
    expect(presencaDe(antes(30 * 86400e3).toISOString(), agora)).toBe('antes');
    expect(presencaDe(null, agora)).toBe('nunca');
  });

  it('o "visto" é gravado no máximo de minuto em minuto', () => {
    expect(gravarVisto(null, agora)).toBe(true);
    expect(gravarVisto(antes(59_000), agora)).toBe(false);
    expect(gravarVisto(antes(60_000), agora)).toBe(true);
  });
});

describe('avatares', () => {
  it('todo avatar tem nome, e só eles valem', () => {
    for (const a of AVATARES) expect(NOME_AVATAR[a]).toBeTruthy();
    expect(ehAvatar('bola')).toBe(true);
    expect(ehAvatar('outro')).toBe(false);
    expect(ehAvatar(null)).toBe(false);
  });

  it('a escolha no perfil mostra cada avatar uma vez, em algum grupo', () => {
    const nosGrupos = GRUPOS_AVATAR.flatMap((g) => g.avatares);
    expect([...nosGrupos].sort()).toEqual([...AVATARES].sort());
    expect(new Set(nosGrupos).size).toBe(nosGrupos.length);
  });

  it('as chaves gravadas no banco continuam valendo', () => {
    for (const a of ['bola', 'domino', 'as', 'coroa', 'helicoptero', 'bandeira', 'casa', 'trofeu', 'estrela', 'controle', 'letra', 'mina']) {
      expect(ehAvatar(a)).toBe(true);
    }
  });

  it('as iniciais pegam o primeiro e o último nome', () => {
    expect(iniciais('Maria Clara Souza')).toBe('MS');
    expect(iniciais('  ana ')).toBe('A');
    expect(iniciais('')).toBe('?');
    expect(iniciais('Érica Ávila')).toBe('ÉÁ');
  });

  it('a cor das iniciais é sempre a mesma para o mesmo nome', () => {
    expect(corDasIniciais('Maria')).toEqual(corDasIniciais('Maria'));
  });
});
