'use client';

import { useState } from 'react';
import { prepararSons } from '@/components/sons';

/** O nome do evento novo, no próprio cartão do jogo. Criado, ele aparece na lista como um presente fechado. */
export function NovoEvento({ aoCriar, aoCancelar }: { aoCriar: (slug: string) => void; aoCancelar: () => void }) {
  const [nome, setNome] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function criar(e: React.FormEvent) {
    e.preventDefault();
    if (enviando || nome.trim().length < 2) return;
    prepararSons('presente');
    setEnviando(true);
    setErro(null);
    try {
      const r = await fetch('/api/eventos', { method: 'POST', body: JSON.stringify({ nome }) });
      const corpo = await r.json().catch(() => ({}));
      if (r.ok) return aoCriar(corpo.slug);
      setErro(corpo.erro ?? 'Não foi possível criar o evento. Tente de novo.');
    } catch {
      setErro('Sem conexão com o servidor. O evento não foi criado.');
    }
    setEnviando(false);
  }

  return (
    <form onSubmit={criar} onKeyDown={(e) => e.key === 'Escape' && aoCancelar()} className="surgir mt-4 grid gap-3">
      <label className="grid gap-1.5 text-sm font-bold">
        Nome do evento
        <input
          className="campo text-lg text-tinta"
          placeholder="Bingo da T.I"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          maxLength={60}
          required
          autoFocus
        />
      </label>
      {erro && (
        <p role="alert" className="rounded-[10px] bg-white px-3 py-2 text-sm font-semibold text-vermelho-escuro">
          {erro}
        </p>
      )}
      <div className="flex gap-2">
        <button type="submit" className="botao botao-vermelho flex-1" disabled={enviando || nome.trim().length < 2}>
          {enviando ? 'Embrulhando…' : 'Criar'}
        </button>
        <button type="button" className="botao bg-white/15 text-white hover:bg-white/25" onClick={aoCancelar} disabled={enviando}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
