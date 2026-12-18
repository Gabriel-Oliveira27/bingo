'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { CampoSenha } from '@/components/campo-senha';
import { Icone } from '@/components/icones';

const REGRAS = [
  { texto: 'Pelo menos 8 caracteres', ok: (s: string) => s.length >= 8 },
  { texto: 'Letras e números', ok: (s: string) => /[a-zA-Z]/.test(s) && /\d/.test(s) },
];

/** Usuário (já sugerido a partir do nome), senha e a confirmação. As regras da senha são as mesmas da troca de senha. */
export function FormConvite({ codigo, sugestao }: { codigo: string; sugestao: string }) {
  const router = useRouter();
  const [usuario, setUsuario] = useState(sugestao);
  const [senha, setSenha] = useState('');
  const [confirma, setConfirma] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const contemUsuario = senha.length > 0 && usuario.length > 0 && senha.toLowerCase().includes(usuario.toLowerCase());

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (enviando) return;
    if (senha !== confirma) return setErro('A confirmação não bate com a senha.');
    setEnviando(true);
    setErro(null);
    try {
      const r = await fetch(`/api/convites/${codigo}`, { method: 'POST', body: JSON.stringify({ usuario, senha }) });
      const corpo = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(corpo.erro ?? 'Não deu certo. Tente de novo.');
      router.replace('/');
      router.refresh();
    } catch (x) {
      setErro(x instanceof Error && x.message ? x.message : 'Sem conexão com o servidor.');
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={enviar} className="grid gap-4">
      <div>
        <label htmlFor="convite-usuario" className="entrada-rotulo">
          Seu usuário
        </label>
        <span className="relative block">
          <Icone nome="usuario" className="campo-entrada-icone" />
          <input
            id="convite-usuario"
            name="username"
            className="campo-entrada"
            value={usuario}
            onChange={(e) => setUsuario(e.target.value.toLowerCase().replace(/\s/g, ''))}
            maxLength={32}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
            aria-describedby="convite-usuario-ajuda"
          />
        </span>
        <p id="convite-usuario-ajuda" className="mt-1.5 text-xs text-tinta/70">
          É com ele que você entra. Letras sem acento, números, ponto, _ ou -.
        </p>
      </div>
      <div>
        <label htmlFor="convite-senha" className="entrada-rotulo">
          Sua senha
        </label>
        <CampoSenha entrada id="convite-senha" placeholder="Crie uma senha" autoComplete="new-password" value={senha} onChange={(e) => setSenha(e.target.value)} required autoFocus />
        <ul className="mt-2 grid gap-1 text-sm">
          {REGRAS.map((r) => (
            <li key={r.texto} className={r.ok(senha) ? 'font-semibold text-azul' : 'text-tinta/70'}>
              <span aria-hidden className={`mr-2 inline-block size-2.5 rounded-full ${r.ok(senha) ? 'bg-vermelho' : 'bg-rosa-borda'}`} />
              {r.texto}
            </li>
          ))}
          {contemUsuario && <li className="font-semibold text-vermelho">Não use o nome de usuário na senha</li>}
        </ul>
      </div>
      <div>
        <label htmlFor="convite-confirma" className="entrada-rotulo">
          Repita a senha
        </label>
        <CampoSenha entrada id="convite-confirma" placeholder="Digite de novo" autoComplete="new-password" value={confirma} onChange={(e) => setConfirma(e.target.value)} required />
      </div>
      {erro && (
        <p role="alert" className="rounded-lg bg-rosa px-3 py-2 text-sm font-semibold text-vermelho-escuro">
          {erro}
        </p>
      )}
      <button type="submit" aria-disabled={enviando} className="botao-entrar mt-1 aria-disabled:cursor-default">
        {enviando ? 'Criando seu acesso…' : 'Criar meu acesso e entrar'}
        {!enviando && <Icone nome="direita" className="absolute right-4 size-5" />}
      </button>
    </form>
  );
}
