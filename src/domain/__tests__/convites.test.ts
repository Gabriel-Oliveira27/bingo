import { describe, expect, it } from 'vitest';
import {
  CODIGO_VALIDO,
  codigoDeBytes,
  linkDoConvite,
  nomeDoConvidado,
  papelDoConvite,
  problemaNoConvite,
  situacaoDo,
  TAMANHO_CODIGO,
  vencimentoDoConvite,
} from '../convites';

const agora = new Date('2026-12-17T12:00:00Z');
const amanha = new Date('2026-12-18T12:00:00Z');
const ontem = new Date('2026-12-16T12:00:00Z');

describe('código do convite', () => {
  it('sai com dez letras fáceis de ler e casa com a regra das rotas', () => {
    const bytes = Uint8Array.from({ length: 32 }, (_, i) => i * 7);
    const codigo = codigoDeBytes(bytes)!;
    expect(codigo).toHaveLength(TAMANHO_CODIGO);
    expect(codigo).toMatch(CODIGO_VALIDO);
    expect(codigo).not.toMatch(/[01ilo]/);
  });
  it('pula os bytes que dariam vantagem a algumas letras', () => {
    // 248 em diante sobraria na divisão por 31 letras.
    expect(codigoDeBytes(Uint8Array.from([250, 251, 252, 253, 254, 255, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9]))).toBe('abcdefghjk');
    expect(codigoDeBytes(Uint8Array.from([255, 255, 255]))).toBeNull();
  });
  it('recusa o que não é código', () => {
    for (const x of ['abc', 'abcdefghjk1', 'ABCDEFGHJK', 'abcdefghjl', '../../etc', 'abcdefghjko']) expect(x).not.toMatch(CODIGO_VALIDO);
  });
});

describe('link', () => {
  it('junta o endereço e o código, com ou sem barra no fim', () => {
    expect(linkDoConvite('https://playzenir.vercel.app', 'abcdefghjk')).toBe('https://playzenir.vercel.app/invite/abcdefghjk');
    expect(linkDoConvite('https://playzenir.vercel.app//', 'abcdefghjk')).toBe('https://playzenir.vercel.app/invite/abcdefghjk');
  });
});

describe('situação', () => {
  it('aguarda, vence, é cancelado ou aceito', () => {
    expect(situacaoDo({ usadoEm: null, canceladoEm: null, expiraEm: amanha }, agora)).toBe('aguardando');
    expect(situacaoDo({ usadoEm: null, canceladoEm: null, expiraEm: ontem }, agora)).toBe('vencido');
    expect(situacaoDo({ usadoEm: null, canceladoEm: ontem, expiraEm: amanha }, agora)).toBe('cancelado');
    // Quem aceitou a tempo continua aceito depois do vencimento.
    expect(situacaoDo({ usadoEm: ontem, canceladoEm: null, expiraEm: ontem.toISOString() }, agora)).toBe('aceito');
  });
  it('explica por que o link não serve', () => {
    expect(problemaNoConvite(null, agora)).toMatch(/não existe/);
    expect(problemaNoConvite({ usadoEm: null, canceladoEm: null, expiraEm: amanha }, agora)).toBeNull();
    expect(problemaNoConvite({ usadoEm: null, canceladoEm: null, expiraEm: ontem }, agora)).toMatch(/venceu/);
    expect(problemaNoConvite({ usadoEm: agora, canceladoEm: null, expiraEm: amanha }, agora)).toMatch(/já foi usado/);
  });
  it('vale uma semana', () => {
    expect(vencimentoDoConvite(agora).toISOString()).toBe('2026-12-24T12:00:00.000Z');
  });
});

describe('dados do convite', () => {
  it('arruma o nome e recusa o que não é nome', () => {
    expect(nomeDoConvidado('  Ana   Lúcia  Prado ')).toBe('Ana Lúcia Prado');
    expect(nomeDoConvidado('A')).toBeNull();
    expect(nomeDoConvidado('x'.repeat(61))).toBeNull();
    expect(nomeDoConvidado(42)).toBeNull();
  });
  it('sem papel, entra como jogador', () => {
    expect(papelDoConvite(undefined)).toBe('jogador');
    expect(papelDoConvite('organizador')).toBe('organizador');
    expect(papelDoConvite('dono')).toBeNull();
  });
});
