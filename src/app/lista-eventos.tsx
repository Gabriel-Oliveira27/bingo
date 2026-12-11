'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { NOME_PADRAO, type Padrao } from '@/domain/bingo';
import { GerenciarEvento } from './gerenciar-evento';

type Evento = {
  slug: string;
  nome: string;
  rodada: number;
  encerrado: boolean;
  inscricoesAbertas: boolean;
  totalBolas: number;
  padroes: Padrao[];
  cartelas: number;
  criadoEm: string;
};

function plural(n: number, um: string, varios: string) {
  return `${n} ${n === 1 ? um : varios}`;
}

export function ListaEventos({ eventos }: { eventos: Evento[] }) {
  const router = useRouter();
  const [aberto, setAberto] = useState<string | null>(eventos.find((e) => !e.encerrado)?.slug ?? eventos[0]?.slug ?? null);
  const [nome, setNome] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [criando, setCriando] = useState(false);

  async function criar(e: React.FormEvent) {
    e.preventDefault();
    setCriando(true);
    setErro(null);
    try {
      const r = await fetch('/api/eventos', { method: 'POST', body: JSON.stringify({ nome }) });
      const corpo = await r.json().catch(() => ({}));
      if (!r.ok) return setErro(corpo.erro ?? 'Não foi possível criar o evento.');
      setNome('');
      setAberto(corpo.slug);
      router.refresh();
    } catch {
      setErro('Sem conexão com o servidor. O evento não foi criado.');
    } finally {
      setCriando(false);
    }
  }

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-azul">Eventos</h1>
          <p className="mt-1 text-tinta/80">Um bingo por setor: cartelas, rodadas e placar de um não se misturam com os dos outros.</p>
        </div>
      </div>

      <form onSubmit={criar} className="superficie no-claro flex flex-wrap items-center gap-3 p-4">
        <label htmlFor="nome-evento" className="font-bold text-azul">
          Novo evento
        </label>
        <input
          id="nome-evento"
          className="campo min-w-0 flex-1 basis-56"
          placeholder="Bingo da T.I"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          maxLength={60}
          required
          aria-describedby="ajuda-nome-evento"
        />
        <button type="submit" disabled={criando || nome.trim().length < 2} className="botao botao-vermelho">
          {criando ? 'Criando…' : 'Criar evento'}
        </button>
        <p id="ajuda-nome-evento" className="w-full text-sm text-tinta/75">
          O nome aparece no telão e no celular dos jogadores.
        </p>
        {erro && (
          <p role="alert" className="w-full text-sm font-semibold text-vermelho-escuro">
            {erro}
          </p>
        )}
      </form>

      {eventos.length === 0 ? (
        <p className="superficie p-6 text-tinta/80">
          Nenhum bingo criado ainda. Dê um nome ao primeiro, como <b>Bingo da T.I</b>, e as cartelas vão ficar vinculadas a ele.
        </p>
      ) : (
        <ul className="grid gap-3">
          {eventos.map((e) => {
            const expandido = aberto === e.slug;
            return (
              <li key={e.slug} className={`rounded-[24px] border-2 ${expandido ? 'border-azul' : 'border-azul-claro'}`}>
                <button
                  type="button"
                  onClick={() => setAberto(expandido ? null : e.slug)}
                  aria-expanded={expandido}
                  className="flex w-full flex-wrap items-baseline gap-x-5 gap-y-1 px-5 py-4 text-left"
                >
                  <span className="text-xl font-extrabold text-azul">{e.nome}</span>
                  <span className="text-sm text-tinta/80">{plural(e.cartelas, 'cartela', 'cartelas')}</span>
                  <span className="text-sm text-tinta/80">Rodada {e.rodada}</span>
                  <span
                    className={`text-sm font-bold ${e.encerrado ? 'text-tinta/75' : e.inscricoesAbertas ? 'text-vermelho-escuro' : 'text-azul'}`}
                  >
                    {e.encerrado ? 'Encerrado' : e.inscricoesAbertas ? 'Distribuindo cartelas' : 'Cartelas fechadas'}
                  </span>
                </button>
                {expandido && (
                  <div className="surgir px-5 pb-5">
                    <p className="text-sm text-tinta/80">
                      {e.totalBolas} bolas. Vale: {e.padroes.map((p) => NOME_PADRAO[p].toLowerCase()).join(', ')}.
                    </p>
                    <div className="mt-4 flex flex-wrap gap-3">
                      <Link href={`/eventos/${e.slug}/cartelas`} className="botao botao-azul">
                        Liberar cartelas
                      </Link>
                      <Link href={`/eventos/${e.slug}/sorteio`} className="botao botao-vermelho">
                        Abrir sorteador
                      </Link>
                      <Link href={`/eventos/${e.slug}/central`} className="botao botao-azul">
                        Abrir central de acompanhamento
                      </Link>
                    </div>
                    <p className="mt-2 text-sm text-tinta/75">
                      Cartelas: QR code e link para os celulares. Sorteador: o globo, para o telão. Central: placar ao vivo e
                      conferência.
                    </p>
                    <div className="mt-4">
                      <GerenciarEvento evento={e} aoMudar={() => router.refresh()} />
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
