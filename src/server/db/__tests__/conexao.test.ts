import { X509Certificate } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { CA_SUPABASE, ehNeon, opcoesPg } from '../conexao.mjs';

const SUPABASE = 'postgresql://postgres.abc:senha@aws-1-sa-east-1.pooler.supabase.com:6543/postgres';

describe('conexão com o banco da internet', () => {
  it('reconhece o Neon pelo endereço', () => {
    expect(ehNeon('postgresql://u:s@ep-algo-pooler.c-2.sa-east-1.aws.neon.tech/neondb?sslmode=require')).toBe(true);
    expect(ehNeon(SUPABASE)).toBe(false);
  });

  it('no Supabase, confere o certificado pela raiz dele', () => {
    const { ssl, connectionString } = opcoesPg(SUPABASE);
    expect(ssl).toEqual({ ca: CA_SUPABASE });
    expect(new URL(connectionString).port).toBe('6543');
    expect(new X509Certificate(CA_SUPABASE.trim()).subject).toContain('Supabase Root 2021 CA');
  });

  it('tira do endereço o sslmode, que passaria por cima da conferência', () => {
    const { connectionString, ssl } = opcoesPg(`${SUPABASE}?sslmode=require&application_name=bingo`);
    const u = new URL(connectionString);
    expect(u.searchParams.has('sslmode')).toBe(false);
    expect(u.searchParams.get('application_name')).toBe('bingo');
    expect(ssl).toEqual({ ca: CA_SUPABASE });
  });

  it('para mudar tabelas, usa a porta de sessão do pooler do Supabase', () => {
    expect(new URL(opcoesPg(SUPABASE, { sessao: true }).connectionString).port).toBe('5432');
    const outro = 'postgresql://u:s@banco.exemplo.com:6543/x';
    expect(new URL(opcoesPg(outro, { sessao: true }).connectionString).port).toBe('6543');
  });

  it('fora do Supabase usa as autoridades do sistema; neste computador, sem TLS', () => {
    expect(opcoesPg('postgresql://u:s@banco.exemplo.com/x').ssl).toBe(true);
    expect(opcoesPg('postgres://bingo:s@127.0.0.1:54329/bingo').ssl).toBe(false);
  });
});
