'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Icone, type NomeIcone } from '@/components/icones';
import { NOME_PADRAO } from '@/domain/bingo';
import { NOME_ETAPA, type Etapa } from '@/domain/jogo';
import type { EventoResumo } from './tela-inicio';

type Tela = 'configurar' | 'cartelas' | 'sorteio' | 'central';

const ABAS: { tela: Tela; rotulo: string; icone: NomeIcone }[] = [
  { tela: 'configurar', rotulo: 'Configurar jogo', icone: 'ajustes' },
  { tela: 'cartelas', rotulo: 'Liberar cartelas', icone: 'cartela' },
  { tela: 'sorteio', rotulo: 'Abrir sorteador', icone: 'globo' },
  { tela: 'central', rotulo: 'Central de acompanhamento', icone: 'central' },
];

/** O próximo passo natural em cada etapa: é a aba que fica em vermelho. */
function proximoPasso(e: EventoResumo): Tela {
  if (e.etapa === 'encerrado') return 'central';
  if (e.etapa === 'pronto' || e.etapa === 'sorteando') return 'sorteio';
  if (e.etapa === 'distribuindo') return 'cartelas';
  return e.modo === 'impressa' ? 'sorteio' : 'cartelas';
}

const COR_ETAPA: Record<Etapa, string> = {
  'nao-iniciado': 'bg-azul-borda',
  distribuindo: 'bg-ouro',
  pronto: 'bg-azul',
  sorteando: 'bg-vermelho',
  encerrado: 'bg-azul-borda/50',
};

/** Selo "Novo", nas cores da cartela. */
export function SeloNovo() {
  return <span className="flex-none rounded-[6px] bg-vermelho px-2 py-0.5 text-sm font-extrabold text-white">Novo</span>;
}

function detalhe(e: EventoResumo) {
  const partes = [];
  if (e.modo === 'impressa') partes.push('cartelas impressas');
  else partes.push(e.cartelas === 1 ? '1 cartela' : `${e.cartelas} cartelas`);
  if (e.rodada > 1) partes.push(`rodada ${e.rodada}`);
  if (e.bolas > 0) partes.push(e.bolas === 1 ? '1 bola sorteada' : `${e.bolas} bolas sorteadas`);
  return partes.join(', ');
}

type Props = {
  evento: EventoResumo;
  /** Acabou de sair do presente: aparece com uma animação e recebe o foco. */
  recem?: boolean;
  aoMudar: () => void;
};

export function CartaoEvento({ evento: e, recem = false, aoMudar }: Props) {
  const titulo = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (!recem) return;
    titulo.current?.focus({ preventScroll: true });
    // O cartão aberto é mais alto que o presente: garante que o começo dele fique à vista.
    titulo.current?.closest('li')?.scrollIntoView({ block: 'nearest' });
  }, [recem]);
  const [modo, setModo] = useState<'nada' | 'renomear' | 'excluir'>('nada');
  const [nome, setNome] = useState(e.nome);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const proximo = proximoPasso(e);

  async function enviar(metodo: 'PATCH' | 'DELETE') {
    setEnviando(true);
    setErro(null);
    try {
      const r = await fetch(`/api/eventos/${e.slug}`, {
        method: metodo,
        body: metodo === 'PATCH' ? JSON.stringify({ nome }) : undefined,
      });
      const corpo = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(corpo.erro);
      setModo('nada');
      aoMudar();
    } catch (x) {
      setErro(x instanceof Error && x.message && !(x instanceof TypeError) ? x.message : 'Sem conexão. Tente de novo.');
    } finally {
      setEnviando(false);
    }
  }

  function trocar(novo: typeof modo) {
    setErro(null);
    setNome(e.nome);
    setModo(novo);
  }

  const botaoIcone = 'grid size-9 flex-none place-items-center rounded-[10px] text-azul hover:bg-azul-claro';

  return (
    <li className={`@container flex scroll-my-4 flex-col rounded-[24px] border-2 border-azul-claro bg-white p-5 ${recem ? 'surgir' : ''}`}>
      {modo === 'renomear' ? (
        <form
          className="grid gap-2"
          onSubmit={(x) => {
            x.preventDefault();
            void enviar('PATCH');
          }}
          onKeyDown={(x) => x.key === 'Escape' && trocar('nada')}
        >
          <input
            aria-label="Nome do evento"
            className="campo py-2"
            value={nome}
            onChange={(x) => setNome(x.target.value)}
            maxLength={60}
            autoFocus
          />
          <div className="flex gap-2">
            <button type="submit" className="botao botao-azul px-4 py-2 text-sm" disabled={enviando || nome.trim().length < 2}>
              Salvar nome
            </button>
            <button type="button" className="botao botao-claro px-4 py-2 text-sm" onClick={() => trocar('nada')}>
              Cancelar
            </button>
          </div>
          {erro && (
            <p role="alert" className="text-sm font-semibold text-vermelho-escuro">
              {erro}
            </p>
          )}
        </form>
      ) : (
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <h2 ref={titulo} tabIndex={-1} className="text-xl leading-tight font-extrabold break-words text-azul">
              {e.nome}
            </h2>
            <p className="mt-1.5 flex items-center gap-2 text-sm font-bold">
              {e.etapa === 'nao-iniciado' && <SeloNovo />}
              <span className="flex items-center gap-2 whitespace-nowrap">
                <span className={`size-2.5 flex-none rounded-full ${COR_ETAPA[e.etapa]}`} aria-hidden />
                {NOME_ETAPA[e.etapa]}
              </span>
            </p>
          </div>
          <button type="button" aria-label={`Renomear ${e.nome}`} title="Renomear" className={botaoIcone} onClick={() => trocar('renomear')}>
            <Icone nome="lapis" />
          </button>
          <button
            type="button"
            aria-label={`Excluir ${e.nome}`}
            title="Excluir evento"
            className={`${botaoIcone} hover:bg-rosa hover:text-vermelho-escuro`}
            onClick={() => trocar('excluir')}
          >
            <Icone nome="lixeira" />
          </button>
        </div>
      )}

      {modo === 'excluir' ? (
        <div role="alert" className="mt-4 rounded-[14px] bg-rosa p-4">
          <p className="font-extrabold text-vermelho-escuro">Excluir “{e.nome}” de vez?</p>
          <p className="mt-1 text-sm">
            {e.cartelas > 0
              ? `${e.cartelas === 1 ? 'A cartela entregue' : `As ${e.cartelas} cartelas entregues`} e o histórico de bolas somem junto. `
              : 'O histórico de bolas some junto. '}
            Não dá para desfazer.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className="botao botao-vermelho px-4 py-2 text-sm" disabled={enviando} onClick={() => enviar('DELETE')}>
              <Icone nome="lixeira" className="size-4" />
              {enviando ? 'Excluindo…' : 'Excluir de vez'}
            </button>
            <button type="button" autoFocus className="botao bg-white px-4 py-2 text-sm text-azul" onClick={() => trocar('nada')}>
              Cancelar
            </button>
          </div>
          {erro && <p className="mt-2 text-sm font-semibold text-vermelho-escuro">{erro}</p>}
        </div>
      ) : (
        <>
          <p className="mt-3 mb-4 text-sm text-tinta/80">
            {e.totalBolas} bolas, {detalhe(e)}. Vale {e.padroes.map((p) => NOME_PADRAO[p].toLowerCase()).join(', ')}.
          </p>
          <nav aria-label={`Telas de ${e.nome}`} className="mt-auto grid gap-2 @min-[26rem]:grid-cols-2">
            {ABAS.filter((a) => a.tela !== 'cartelas' || e.modo === 'celular').map((a) => (
              <Link
                key={a.tela}
                href={`/eventos/${e.slug}/${a.tela}`}
                className={`flex items-center gap-3 rounded-[10px] px-3.5 py-3 text-sm leading-tight font-bold ${
                  a.tela === proximo ? 'botao-vermelho' : 'botao-claro'
                } ${e.modo === 'impressa' && a.tela === 'central' ? '@min-[26rem]:col-span-2' : ''}`}
              >
                <Icone nome={a.icone} className="size-5.5" />
                {a.rotulo}
              </Link>
            ))}
          </nav>
        </>
      )}
    </li>
  );
}
