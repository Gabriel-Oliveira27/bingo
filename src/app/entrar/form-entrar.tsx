'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useRef, useState } from 'react';
import { CHAVE_ABERTURA } from '@/components/abertura';
import { CampoSenha } from '@/components/campo-senha';
import { destinoSeguro } from '@/domain/destino';
import { DesenhoEntrando } from './desenho-entrando';

type Estado = 'parado' | 'entrando' | 'pronto';

export function FormEntrar({ destino }: { destino: string }) {
  const router = useRouter();
  const [estado, setEstado] = useState<Estado>('parado');
  const [erro, setErro] = useState<string | null>(null);
  const para = useRef('/');

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (estado !== 'parado') return;
    const form = e.currentTarget;
    const dados = new FormData(form);
    setEstado('entrando');
    setErro(null);
    try {
      const r = await fetch('/api/entrar', {
        method: 'POST',
        body: JSON.stringify({ usuario: dados.get('usuario'), senha: dados.get('senha') }),
      });
      const corpo = await r.json().catch(() => ({}));
      if (!r.ok) {
        setErro(corpo.erro ?? 'Não deu para entrar agora. Tente de novo.');
        setEstado('parado');
        form.querySelector<HTMLInputElement>('[name="senha"]')?.select();
        return;
      }
      try {
        sessionStorage.setItem(CHAVE_ABERTURA, '1');
      } catch {}
      const seguro = destinoSeguro(destino);
      para.current = corpo.trocarSenha ? `/trocar-senha?volta=${encodeURIComponent(seguro)}` : seguro;
      router.prefetch(para.current);
      setEstado('pronto');
    } catch {
      setErro('Sem conexão com o servidor.');
      setEstado('parado');
    }
  }

  // Depois do check, entra.
  const entrar = useCallback(() => {
    router.replace(para.current);
    router.refresh();
  }, [router]);

  return (
    <form onSubmit={enviar} className="grid gap-4">
      <label className="grid gap-1.5 text-sm font-bold text-azul">
        Usuário
        <input
          name="usuario"
          className="campo"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
          autoFocus
          readOnly={estado !== 'parado'}
        />
      </label>
      <label className="grid gap-1.5 text-sm font-bold text-azul">
        Senha
        <CampoSenha aria-label="Senha" name="senha" autoComplete="current-password" required readOnly={estado !== 'parado'} />
      </label>
      {erro && (
        <p role="alert" className="text-sm font-semibold text-vermelho-escuro">
          {erro}
        </p>
      )}
      <button type="submit" aria-disabled={estado !== 'parado'} className="botao botao-vermelho mt-2 h-15 py-0 text-lg aria-disabled:cursor-default">
        {estado === 'parado' ? (
          'Entrar'
        ) : (
          <>
            <DesenhoEntrando pronto={estado === 'pronto'} aoTerminar={entrar} />
            Entrando
          </>
        )}
      </button>
    </form>
  );
}
