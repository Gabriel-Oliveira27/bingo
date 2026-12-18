'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { CampoSenha } from '@/components/campo-senha';
import { Icone } from '@/components/icones';

const REGRAS = [
  { texto: 'Pelo menos 8 caracteres', ok: (s: string) => s.length >= 8 },
  { texto: 'Letras e números', ok: (s: string) => /[a-zA-Z]/.test(s) && /\d/.test(s) },
];

type Props = {
  usuario: string;
  /** Primeiro acesso: a senha de agora é a provisória, e a troca é obrigatória. */
  provisoria: boolean;
  /** Para onde ir depois. Sem isso (no perfil), fica na página e avisa que deu certo. */
  destino?: string;
  /** O visual da tela de entrada, com os ícones dentro dos campos. */
  entrada?: boolean;
};

/** Trocar a senha: a atual (ou a provisória), a nova com as regras à vista, e a confirmação. */
export function FormTrocarSenha({ usuario, provisoria, destino, entrada = false }: Props) {
  const router = useRouter();
  const [atual, setAtual] = useState('');
  const [nova, setNova] = useState('');
  const [confirma, setConfirma] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [trocou, setTrocou] = useState(false);
  const contemUsuario = nova.length > 0 && nova.toLowerCase().includes(usuario.toLowerCase());
  const rotulo = entrada ? 'grid gap-1.5 text-sm font-bold' : 'grid gap-1.5 text-sm font-bold text-azul';

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (nova !== confirma) return setErro('A confirmação não bate com a senha nova.');
    setEnviando(true);
    setErro(null);
    setTrocou(false);
    try {
      const r = await fetch('/api/trocar-senha', { method: 'POST', body: JSON.stringify({ atual, nova }) });
      const corpo = await r.json();
      if (!r.ok) throw new Error(corpo.erro);
      if (destino) {
        router.replace(destino);
        router.refresh();
        return;
      }
      setAtual('');
      setNova('');
      setConfirma('');
      setTrocou(true);
    } catch (err) {
      setErro(err instanceof Error && err.message ? err.message : 'Sem conexão com o servidor.');
    }
    setEnviando(false);
  }

  return (
    <form onSubmit={enviar} className="grid gap-4">
      <input type="text" name="username" autoComplete="username" value={usuario} readOnly hidden />
      <label className={rotulo}>
        {provisoria ? 'Senha provisória' : 'Senha atual'}
        <CampoSenha
          entrada={entrada}
          aria-label={provisoria ? 'Senha provisória' : 'Senha atual'}
          name="atual"
          autoComplete="current-password"
          placeholder={provisoria ? 'A que você recebeu' : undefined}
          value={atual}
          onChange={(e) => setAtual(e.target.value)}
          required
          autoFocus={provisoria}
        />
      </label>
      <label className={rotulo}>
        Senha nova
        <CampoSenha entrada={entrada} aria-label="Senha nova" autoComplete="new-password" value={nova} onChange={(e) => setNova(e.target.value)} required />
      </label>
      <ul className="grid gap-1 text-sm" aria-label="Regras da senha">
        {REGRAS.map((r) => (
          <li key={r.texto} className={r.ok(nova) ? 'flex items-center gap-2 font-semibold text-azul' : 'flex items-center gap-2 text-tinta/75'}>
            {r.ok(nova) ? (
              <Icone nome="check" className="size-4 text-vermelho" />
            ) : (
              <span aria-hidden className="mx-[0.1875rem] inline-block size-2.5 rounded-full bg-rosa-borda" />
            )}
            {r.texto}
            <span className="sr-only">{r.ok(nova) ? ': feito' : ': falta'}</span>
          </li>
        ))}
        {contemUsuario && <li className="font-semibold text-vermelho">Não use o nome de usuário na senha</li>}
      </ul>
      <label className={rotulo}>
        Repita a senha nova
        <CampoSenha entrada={entrada} aria-label="Repita a senha nova" autoComplete="new-password" value={confirma} onChange={(e) => setConfirma(e.target.value)} required />
      </label>
      {erro && (
        <p role="alert" className="rounded-lg bg-rosa px-3 py-2 text-sm font-semibold text-vermelho-escuro">
          {erro}
        </p>
      )}
      {trocou && (
        <p role="status" className="flex items-center gap-2 rounded-lg bg-azul-claro px-3 py-2 text-sm font-semibold text-azul">
          <Icone nome="check" className="size-4" />
          Senha trocada. Os outros aparelhos saíram da sua conta.
        </p>
      )}
      <button type="submit" disabled={enviando} className={entrada ? 'botao-entrar mt-1' : 'botao botao-vermelho justify-self-start px-6'}>
        {enviando ? 'Salvando…' : provisoria ? 'Salvar e entrar' : 'Trocar senha'}
        {entrada && !enviando && <Icone nome="direita" className="size-5" />}
      </button>
    </form>
  );
}
