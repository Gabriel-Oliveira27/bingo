import { describe, expect, it } from 'vitest';
import { diaEHora, periodo } from '../horario';
import { descrever, GRUPOS, grupoValido, planilha, quemFez, TIPOS, tiposDoGrupo, type Grupo, type Tipo } from '../registros';

const frase = (tipo: Tipo, dados: Record<string, unknown> = {}, rodada = 1) => descrever({ tipo, dados, rodada }, 50);

describe('diário', () => {
  it('conta cada acontecimento numa frase', () => {
    expect(frase('bola', { ordem: 7, numero: 41 })).toBe('Saiu a 7ª bola: O-41');
    expect(frase('bola', { ordem: 1, numero: 11, automatico: true })).toBe('Saiu a 1ª bola: I-11, pelo automático');
    expect(frase('marcada-pelo-sorteador', { numeros: [1, 41] })).toBe('Marcou para a pessoa: B-1, O-41');
    expect(frase('premio', { premio: 'linha', brinde: 'Bombom', bola: 7 })).toBe('Ganhou uma linha (Bombom) na 7ª bola');
    expect(frase('desempate', { premio: 'linha', jogo: 'roleta', nomes: ['Ana', 'Caio'] })).toBe('Ganhou o desempate na roleta, entre Ana e Caio. Prêmio: Linha');
  });

  it('diz o que mudou na configuração', () => {
    expect(frase('configuracao', { mudou: { narrar: [true, false], totalBolas: [75, 50] } })).toBe('Mudou narração: de ligado para desligado; bolas no globo: de 75 para 50');
    expect(frase('configuracao', { mudou: { inventado: [1, 2] } })).toBe('Mudou a configuração');
  });

  it('descreve todos os tipos mesmo com os dados faltando', () => {
    for (const tipo of Object.keys(TIPOS) as Tipo[]) {
      const texto = frase(tipo);
      expect(texto, tipo).not.toBe(tipo);
      expect(texto.length, tipo).toBeGreaterThan(5);
    }
  });

  it('todo tipo aparece em um filtro, e só em um', () => {
    const porGrupo = (Object.keys(GRUPOS) as Grupo[]).flatMap(tiposDoGrupo);
    expect(porGrupo.toSorted()).toEqual(Object.keys(TIPOS).toSorted());
    expect(grupoValido('toString')).toBeNull();
    expect(grupoValido('premios')).toBe('premios');
  });

  it('diz quem fez', () => {
    expect(quemFez({ tipo: 'marcou', usuario: null, nome: 'Ana' })).toBe('Ana');
    expect(quemFez({ tipo: 'marcada-pelo-sorteador', usuario: 'Sorteador', nome: 'Ana' })).toBe('Sorteador');
    // Ninguém "faz" um prêmio: quem apura é o sistema.
    expect(quemFez({ tipo: 'premio', usuario: null, nome: 'Ana' })).toBe('Sistema');
    expect(quemFez({ tipo: 'encerrado', usuario: null, nome: null })).toBe('Sistema');
  });
});

describe('planilha', () => {
  it('abre no Excel em português: marca de UTF-8, ponto e vírgula e aspas', () => {
    expect(planilha(['Nome', 'Bola'], [['Ana; a "boa"', 7], ['Caio', null]])).toBe('﻿Nome;Bola\r\n"Ana; a ""boa""";7\r\nCaio;\r\n');
  });

  it('nome que começa como fórmula não roda no Excel', () => {
    const linha = (nome: string) => planilha(['Nome'], [[nome]]).split('\r\n')[1];
    expect(linha('=HYPERLINK("http://x")')).toBe('"\'=HYPERLINK(""http://x"")"');
    for (const c of ['+', '-', '@']) expect(linha(`${c}1`)).toBe(`'${c}1`);
    expect(planilha(['N'], [[-3]])).toContain('\r\n-3\r\n');
  });
});

describe('período de uma rodada', () => {
  // 22:42 UTC são 19:42 no Ceará, esteja o servidor onde estiver.
  const d = (iso: string) => new Date(iso);
  it('não repete a data no mesmo dia', () => {
    expect(diaEHora(d('2026-12-24T22:42:07Z'))).toBe('24/12/2026 às 19:42');
    expect(periodo(d('2026-12-24T22:42:07Z'), d('2026-12-24T23:15:00Z'))).toBe('Em 24/12/2026, das 19:42 às 20:15');
    expect(periodo(d('2026-12-24T22:42:07Z'), d('2026-12-24T22:42:50Z'))).toBe('Em 24/12/2026 às 19:42');
  });
  it('mostra as duas datas quando vira o dia', () => {
    expect(periodo(d('2026-12-25T02:42:00Z'), d('2026-12-25T03:15:00Z'))).toBe('De 24/12/2026 às 23:42 a 25/12/2026 às 00:15');
  });
});
