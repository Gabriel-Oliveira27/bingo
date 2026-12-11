'use client';

import { useState } from 'react';

type Props = {
  evento: { slug: string; nome: string; cartelas: number; rodada: number };
  aoMudar: () => void;
};

/** Renomear e excluir um evento, com confirmação explícita antes de apagar. */
export function GerenciarEvento({ evento, aoMudar }: Props) {
  const [modo, setModo] = useState<'nada' | 'renomear' | 'excluir'>('nada');
  const [nome, setNome] = useState(evento.nome);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(metodo: 'PATCH' | 'DELETE') {
    setEnviando(true);
    setErro(null);
    try {
      const r = await fetch(`/api/eventos/${evento.slug}`, {
        method: metodo,
        body: metodo === 'PATCH' ? JSON.stringify({ nome }) : undefined,
      });
      const corpo = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(corpo.erro);
      setModo('nada');
      aoMudar();
    } catch (e) {
      setErro(e instanceof Error && e.message ? e.message : 'Sem conexão. Tente de novo.');
    } finally {
      setEnviando(false);
    }
  }

  if (modo === 'renomear')
    return (
      <form
        className="flex flex-wrap items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void enviar('PATCH');
        }}
      >
        <label className="sr-only" htmlFor={`nome-${evento.slug}`}>
          Novo nome do evento
        </label>
        <input
          id={`nome-${evento.slug}`}
          className="campo max-w-xs flex-1 py-2"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          maxLength={60}
          autoFocus
        />
        <button type="submit" className="botao botao-azul px-4 py-2 text-sm" disabled={enviando || nome.trim().length < 2}>
          Salvar nome
        </button>
        <button type="button" className="botao botao-rosa px-4 py-2 text-sm" onClick={() => setModo('nada')}>
          Cancelar
        </button>
        {erro && <p className="w-full text-sm font-semibold text-vermelho">{erro}</p>}
      </form>
    );

  if (modo === 'excluir')
    return (
      <div role="alert" className="rounded-[14px] border-2 border-vermelho p-4">
        <p className="font-black text-vermelho">Excluir “{evento.nome}”?</p>
        <p className="mt-1 text-sm text-tinta/80">
          {evento.cartelas > 0
            ? `${evento.cartelas === 1 ? 'A cartela entregue' : `As ${evento.cartelas} cartelas`}, ${evento.rodada === 1 ? 'a rodada' : `as ${evento.rodada} rodadas`} e o histórico de bolas somem junto. `
            : 'O histórico de bolas some junto. '}
          Não dá para desfazer.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className="botao botao-vermelho px-4 py-2 text-sm" disabled={enviando} onClick={() => enviar('DELETE')}>
            {enviando ? 'Excluindo…' : 'Excluir de vez'}
          </button>
          <button type="button" className="botao botao-rosa px-4 py-2 text-sm" onClick={() => setModo('nada')}>
            Cancelar
          </button>
        </div>
        {erro && <p className="mt-2 text-sm font-semibold text-vermelho">{erro}</p>}
      </div>
    );

  return (
    <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-bold">
      <button type="button" className="text-azul underline-offset-4 hover:underline" onClick={() => setModo('renomear')}>
        Renomear
      </button>
      <button type="button" className="text-vermelho underline-offset-4 hover:underline" onClick={() => setModo('excluir')}>
        Excluir evento
      </button>
    </div>
  );
}
