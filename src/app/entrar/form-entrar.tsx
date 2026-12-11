'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { destinoSeguro } from '@/domain/destino';
import { CHAVE_ABERTURA } from '@/components/abertura';

export function FormEntrar({ destino }: { destino: string }) {
  const router = useRouter();
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const dados = new FormData(e.currentTarget);
    setEnviando(true);
    setErro(null);
    try {
      const r = await fetch('/api/entrar', {
        method: 'POST',
        body: JSON.stringify({ usuario: dados.get('usuario'), senha: dados.get('senha') }),
      });
      const corpo = await r.json();
      if (!r.ok) throw new Error(corpo.erro);
      try {
        sessionStorage.setItem(CHAVE_ABERTURA, '1');
      } catch {}
      const seguro = destinoSeguro(destino);
      router.replace(corpo.trocarSenha ? `/trocar-senha?volta=${encodeURIComponent(seguro)}` : seguro);
      router.refresh();
    } catch (err) {
      setErro(err instanceof Error && err.message ? err.message : 'Sem conexão com o servidor.');
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={enviar} className="mt-8 grid gap-4">
      <label className="grid gap-1.5 text-sm font-bold text-azul">
        Usuário
        <input name="usuario" className="campo" autoComplete="username" autoCapitalize="none" spellCheck={false} required autoFocus />
      </label>
      <label className="grid gap-1.5 text-sm font-bold text-azul">
        Senha
        <input name="senha" type="password" className="campo" autoComplete="current-password" required />
      </label>
      {erro && (
        <p role="alert" className="rounded-lg bg-rosa px-3 py-2 text-sm font-semibold text-vermelho">
          {erro}
        </p>
      )}
      <button type="submit" disabled={enviando} className="botao botao-vermelho mt-2 py-3.5 text-lg">
        {enviando ? 'Entrando…' : 'Entrar'}
      </button>
    </form>
  );
}
