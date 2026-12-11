'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

const REGRAS = [
  { texto: 'Pelo menos 8 caracteres', ok: (s: string) => s.length >= 8 },
  { texto: 'Letras e números', ok: (s: string) => /[a-zA-Z]/.test(s) && /\d/.test(s) },
];

export function FormTrocarSenha({ usuario, provisoria, destino }: { usuario: string; provisoria: boolean; destino: string }) {
  const router = useRouter();
  const [nova, setNova] = useState('');
  const [confirma, setConfirma] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const contemUsuario = nova.length > 0 && nova.toLowerCase().includes(usuario.toLowerCase());

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (nova !== confirma) return setErro('A confirmação não bate com a senha nova.');
    const atual = new FormData(e.currentTarget).get('atual');
    setEnviando(true);
    setErro(null);
    try {
      const r = await fetch('/api/trocar-senha', { method: 'POST', body: JSON.stringify({ atual, nova }) });
      const corpo = await r.json();
      if (!r.ok) throw new Error(corpo.erro);
      router.replace(destino);
      router.refresh();
    } catch (err) {
      setErro(err instanceof Error && err.message ? err.message : 'Sem conexão com o servidor.');
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={enviar} className="mt-8 grid gap-4">
      <input type="text" name="username" autoComplete="username" value={usuario} readOnly hidden />
      <label className="grid gap-1.5 text-sm font-bold text-azul">
        {provisoria ? 'Senha provisória' : 'Senha atual'}
        <input name="atual" type="password" className="campo" autoComplete="current-password" required autoFocus />
      </label>
      <label className="grid gap-1.5 text-sm font-bold text-azul">
        Senha nova
        <input
          type="password"
          className="campo"
          autoComplete="new-password"
          value={nova}
          onChange={(e) => setNova(e.target.value)}
          required
        />
      </label>
      <ul className="grid gap-1 text-sm">
        {REGRAS.map((r) => (
          <li key={r.texto} className={r.ok(nova) ? 'font-semibold text-azul' : 'text-tinta/55'}>
            <span aria-hidden className={`mr-2 inline-block size-2.5 rounded-full ${r.ok(nova) ? 'bg-vermelho' : 'bg-rosa-borda'}`} />
            {r.texto}
          </li>
        ))}
        {contemUsuario && <li className="font-semibold text-vermelho">Não use o nome de usuário na senha</li>}
      </ul>
      <label className="grid gap-1.5 text-sm font-bold text-azul">
        Repita a senha nova
        <input
          type="password"
          className="campo"
          autoComplete="new-password"
          value={confirma}
          onChange={(e) => setConfirma(e.target.value)}
          required
        />
      </label>
      {erro && (
        <p role="alert" className="rounded-lg bg-rosa px-3 py-2 text-sm font-semibold text-vermelho">
          {erro}
        </p>
      )}
      <button type="submit" disabled={enviando} className="botao botao-vermelho mt-2 py-3.5 text-lg">
        {enviando ? 'Salvando…' : 'Salvar senha e continuar'}
      </button>
    </form>
  );
}
