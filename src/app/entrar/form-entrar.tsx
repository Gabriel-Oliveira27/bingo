'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useRef, useState } from 'react';
import { CampoSenha } from '@/components/campo-senha';
import { Icone } from '@/components/icones';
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
      const seguro = destinoSeguro(destino);
      para.current = corpo.trocarSenha ? `/trocar-senha?volta=${encodeURIComponent(seguro)}` : seguro;
      router.prefetch(para.current);
      setEstado('pronto');
    } catch {
      setErro('Sem conexão com o servidor.');
      setEstado('parado');
    }
  }

  // Depois do check, entra direto na central.
  const entrar = useCallback(() => {
    router.replace(para.current);
    router.refresh();
  }, [router]);

  return (
    <form onSubmit={enviar} className="grid gap-4">
      <div>
        <label htmlFor="entrar-usuario" className="entrada-rotulo">
          Usuário
        </label>
        <span className="relative block">
          <Icone nome="usuario" className="campo-entrada-icone" />
          <input
            id="entrar-usuario"
            name="usuario"
            className="campo-entrada"
            placeholder="nome.sobrenome"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
            autoFocus
            readOnly={estado !== 'parado'}
          />
        </span>
      </div>
      <div>
        <label htmlFor="entrar-senha" className="entrada-rotulo">
          Senha
        </label>
        <CampoSenha
          entrada
          id="entrar-senha"
          name="senha"
          autoComplete="current-password"
          required
          readOnly={estado !== 'parado'}
        />
      </div>
      {erro && (
        <p role="alert" className="rounded-lg bg-rosa px-3 py-2 text-sm font-semibold text-vermelho-escuro">
          {erro}
        </p>
      )}
      <button type="submit" aria-disabled={estado !== 'parado'} className="botao-entrar mt-1 aria-disabled:cursor-default">
        {estado === 'parado' ? (
          <>
            Entrar
            <Icone nome="direita" className="absolute right-4 size-5" />
          </>
        ) : (
          <>
            <DesenhoEntrando pronto={estado === 'pronto'} aoTerminar={entrar} />
            Entrando
          </>
        )}
      </button>
      <p className="text-sm text-tinta/75">Esqueceu a senha? Quem administra o ArcadeZ cria uma provisória para você.</p>
    </form>
  );
}
