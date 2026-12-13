'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Bola } from '@/components/bola';
import { Icone, type NomeIcone } from '@/components/icones';
import { SeloNovo } from './cartao-evento';

/** nome: caixa fechada. criando: ela balança. abrindo: a tampa voa e o evento sai. escolher: o que fazer primeiro. */
type Etapa = 'nome' | 'criando' | 'abrindo' | 'escolher';

const ABRIR_MS = 1500;

// Uma bola de cada letra (B, I, N, G, O) pula para fora da caixa.
const BOLAS = [
  { numero: 7, x: -11, y: -10, atraso: 0 },
  { numero: 18, x: -6, y: -14.5, atraso: 60 },
  { numero: 25, x: 0, y: -16, atraso: 20 },
  { numero: 33, x: 6, y: -14, atraso: 90 },
  { numero: 46, x: 11, y: -9.5, atraso: 40 },
];

export function NovoEvento({ aoFechar }: { aoFechar: (criou: boolean) => void }) {
  const router = useRouter();
  const janela = useRef<HTMLDialogElement>(null);
  const [etapa, setEtapa] = useState<Etapa>('nome');
  const [nome, setNome] = useState('');
  const [slug, setSlug] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [indo, setIndo] = useState<'configurar' | 'cartelas' | null>(null);

  useEffect(() => {
    const d = janela.current;
    if (d && !d.open) d.showModal();
    // O showModal foca o primeiro botão (o X); quem importa é o nome.
    d?.querySelector('input')?.focus();
  }, []);

  useEffect(() => {
    if (etapa !== 'abrindo') return;
    const t = setTimeout(() => setEtapa('escolher'), ABRIR_MS);
    return () => clearTimeout(t);
  }, [etapa]);

  async function criar(e: React.FormEvent) {
    e.preventDefault();
    if (etapa !== 'nome' || nome.trim().length < 2) return;
    setEtapa('criando');
    setErro(null);
    try {
      // A caixa balança pelo menos um instante, para a abertura não vir do nada.
      const [r] = await Promise.all([
        fetch('/api/eventos', { method: 'POST', body: JSON.stringify({ nome }) }),
        new Promise((ok) => setTimeout(ok, 700)),
      ]);
      const corpo = await r.json().catch(() => ({}));
      if (!r.ok) {
        setErro(corpo.erro ?? 'Não foi possível criar o evento. Tente de novo.');
        setEtapa('nome');
        return;
      }
      setSlug(corpo.slug);
      setEtapa('abrindo');
    } catch {
      setErro('Sem conexão com o servidor. O evento não foi criado.');
      setEtapa('nome');
    }
  }

  async function escolher(para: 'configurar' | 'cartelas') {
    if (!slug || indo) return;
    setIndo(para);
    setErro(null);
    if (para === 'cartelas') {
      try {
        const r = await fetch(`/api/eventos/${slug}/acao`, { method: 'POST', body: JSON.stringify({ acao: 'abrir-inscricoes' }) });
        if (!r.ok) throw new Error();
      } catch {
        setErro('Não deu para abrir a distribuição agora. Tente de novo.');
        setIndo(null);
        return;
      }
    }
    router.push(`/eventos/${slug}/${para}`);
  }

  const opcao = (para: 'configurar' | 'cartelas', icone: NomeIcone, titulo: string, texto: string) => (
    <button
      type="button"
      onClick={() => escolher(para)}
      disabled={indo !== null}
      className={`flex items-center gap-4 rounded-[14px] p-4 text-left ${para === 'configurar' ? 'botao-vermelho' : 'botao-claro'} disabled:opacity-70`}
    >
      <Icone nome={icone} className="size-8" />
      <span>
        <span className="block text-lg leading-tight font-extrabold">{titulo}</span>
        <span className="mt-0.5 block text-sm font-medium">{texto}</span>
      </span>
    </button>
  );

  const fora = etapa === 'abrindo' || etapa === 'escolher';

  return (
    <dialog
      ref={janela}
      aria-labelledby="t-novo-evento"
      onCancel={(e) => {
        // Esc no meio da criação não fecha: o evento apareceria na lista sem explicação.
        if (etapa === 'criando' || etapa === 'abrindo') e.preventDefault();
      }}
      onClose={() => aoFechar(slug !== null)}
      onClick={(e) => {
        if (e.target === janela.current && (etapa === 'nome' || etapa === 'escolher')) janela.current?.close();
      }}
      className="janela-presente m-auto w-[min(30rem,calc(100vw-2rem))] overflow-hidden rounded-[24px] bg-white p-0 text-tinta backdrop:bg-tinta/70"
    >
      <div className="presente no-vermelho" data-etapa={etapa} aria-hidden={!fora}>
        <button
          type="button"
          aria-label="Fechar"
          onClick={() => janela.current?.close()}
          disabled={etapa === 'criando' || etapa === 'abrindo'}
          className="absolute top-3 right-3 z-20 grid size-9 place-items-center rounded-full text-white hover:bg-white/15 disabled:invisible"
        >
          <Icone nome="fechar" />
        </button>

        <div className="presente-caixa">
          <div className="presente-fundo" />
          {etapa === 'abrindo' &&
            BOLAS.map((b) => (
              <div
                key={b.numero}
                className="presente-bola"
                style={{ '--x': `${b.x}rem`, '--y': `${b.y}rem`, animationDelay: `${b.atraso}ms` } as React.CSSProperties}
              >
                <Bola numero={b.numero} tamanho="3rem" />
              </div>
            ))}
          <div className="presente-frente" />
          <div className="presente-tampa">
            <svg viewBox="0 0 80 40" className="presente-laco" fill="#fff">
              <path d="M40 34C30 12 12 0 5 9s8 24 35 25zM40 34C50 12 68 0 75 9s-8 24-35 25z" />
              <path d="M40 30 26 40h9zM40 30l14 10h-9z" />
              <circle cx="40" cy="31" r="6" />
            </svg>
          </div>
        </div>

        {fora && (
          <div className="presente-evento">
            <p className="flex items-center justify-center gap-3 text-2xl leading-tight font-black text-azul">
              <span className="min-w-0 break-words">{nome.trim()}</span>
              <SeloNovo />
            </p>
            <p className="mt-1.5 flex items-center justify-center gap-2 text-sm font-bold text-tinta">
              <span className="size-2.5 rounded-full bg-azul-borda" aria-hidden />
              Ainda não iniciado
            </p>
          </div>
        )}
      </div>

      {etapa === 'escolher' ? (
        <div className="surgir grid gap-3 p-6">
          <h2 id="t-novo-evento" className="text-xl font-extrabold text-azul">
            Por onde começar?
          </h2>
          {opcao('configurar', 'ajustes', 'Configurar o jogo', 'Bolas, jeito de ganhar, globo e sorteio automático')}
          {opcao('cartelas', 'cartela', 'Liberar as cartelas', 'Já vale o padrão: 50 bolas e cartela cheia')}
          {erro && (
            <p role="alert" className="text-sm font-semibold text-vermelho-escuro">
              {erro}
            </p>
          )}
          <button
            type="button"
            className="justify-self-center px-3 py-1.5 text-sm font-bold text-azul underline-offset-4 hover:underline"
            onClick={() => janela.current?.close()}
          >
            Decidir depois
          </button>
        </div>
      ) : (
        <form onSubmit={criar} className="grid gap-3 p-6" inert={etapa !== 'nome'}>
          <label className="grid gap-1.5">
            <span id="t-novo-evento" className="text-xl font-extrabold text-azul">
              Nome do evento
            </span>
            <input
              className="campo text-lg"
              placeholder="Bingo da T.I"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              maxLength={60}
              required
            />
          </label>
          {erro && (
            <p role="alert" className="text-sm font-semibold text-vermelho-escuro">
              {erro}
            </p>
          )}
          <button type="submit" className="botao botao-vermelho py-3.5 text-lg" disabled={etapa === 'nome' && nome.trim().length < 2}>
            {etapa === 'nome' ? 'Criar evento' : 'Abrindo o presente…'}
          </button>
        </form>
      )}
    </dialog>
  );
}
