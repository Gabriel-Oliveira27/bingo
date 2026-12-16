'use client';

import Link from 'next/link';
import { useState } from 'react';
import { type AcaoRodada, CONFIRMAR } from '@/components/acoes-rodada';
import { Bola } from '@/components/bola';
import { Icone, type NomeIcone } from '@/components/icones';
import { NovaRodada } from '@/components/nova-rodada';
import { letraDo } from '@/domain/bingo';
import { NOME_ETAPA } from '@/domain/jogo';
import { esperaDesempate } from '@/domain/premios';
import type { EstadoEvento } from '@/server/eventos';

type Props = {
  slug: string;
  /** Mostra o caminho para o arquivo do evento. */
  auditar: boolean;
  dados: EstadoEvento;
  /** Só as que já chegaram ao histórico. */
  bolas: EstadoEvento['bolas'];
  /** Muda o evento. Retorna a mensagem de erro, ou null. */
  aoEnviar: (url: string, metodo: 'PATCH' | 'POST', corpo: object) => Promise<string | null>;
};

const hora = (ms: number) => new Date(ms).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
function duracao(ms: number) {
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s} s`;
  const m = Math.floor(s / 60);
  if (m < 60) return s % 60 ? `${m} min ${s % 60} s` : `${m} min`;
  return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`;
}

/** Faixa do topo da central: em que pé está o sorteio, o ritmo e os comandos que também existem no telão. */
export function Comando({ slug, auditar, dados, bolas, aoEnviar }: Props) {
  const { evento, agora } = dados;
  const [confirmando, setConfirmando] = useState<AcaoRodada | null>(null);
  const [pedindoRodada, setPedindoRodada] = useState(false);
  const [marcou, setMarcou] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const total = evento.totalBolas;
  const ultima = bolas.at(-1);
  const primeira = bolas[0];
  const saindo = dados.bolas.length > bolas.length;
  const emRevisao = evento.pausa === 'revisao';
  const impressa = evento.modo === 'impressa';
  const empate = !evento.encerrado && dados.premios.some(esperaDesempate);
  const situacao = () => {
    if (emRevisao) return impressa ? 'Conferindo uma cartela' : 'Telão em revisão';
    if (dados.desempate) return 'Desempate no telão';
    return empate ? 'Empate: o sorteio espera o desempate' : NOME_ETAPA[evento.etapa];
  };

  async function enviar(url: string, metodo: 'PATCH' | 'POST', corpo: object) {
    setEnviando(true);
    const e = await aoEnviar(url, metodo, corpo);
    setErro(e);
    setEnviando(false);
    return e;
  }
  const acao = (nome: string) => enviar(`/api/eventos/${slug}/acao`, 'POST', { acao: nome });

  const fatos: [string, string][] = [['Rodada', String(evento.rodada)]];
  if (primeira) fatos.push(['Começou', hora(primeira.liberadaEm)]);
  if (primeira && ultima && bolas.length > 1)
    fatos.push(['Uma bola a cada', duracao((ultima.liberadaEm - primeira.liberadaEm) / (bolas.length - 1))]);
  if (ultima) fatos.push(['Última há', duracao(Math.max(0, agora - ultima.liberadaEm))]);

  const comando = (icone: NomeIcone, texto: string, aoClicar: () => void, desligado = false) => (
    <button type="button" className="botao botao-vidro px-4 py-2.5 text-sm" onClick={aoClicar} disabled={desligado || enviando}>
      <Icone nome={icone} className="size-4.5" />
      {texto}
    </button>
  );

  return (
    <section aria-label="Sorteio" className="no-vermelho rounded-[24px] bg-azul p-5 text-white sm:p-7">
      <div className="flex flex-wrap items-center gap-x-8 gap-y-5">
        {ultima ? (
          <div key={ultima.numero} className="surgir flex-none">
            <Bola numero={ultima.numero} total={total} tamanho="6.5rem" />
          </div>
        ) : (
          <div className="grid size-26 flex-none place-items-center rounded-full border-4 border-white/35">
            <Icone nome="globo" className="size-10" />
          </div>
        )}
        <div className="min-w-60 flex-1">
          <h1 className="text-2xl leading-tight font-extrabold">{situacao()}</h1>
          <p className="mt-0.5 font-semibold">
            {saindo ? 'Saindo uma bola agora…' : ultima ? `Última bola: ${letraDo(ultima.numero, total)}-${ultima.numero}` : 'Nenhuma bola saiu nesta rodada.'}
          </p>
          <div className="mt-3 flex max-w-md items-center gap-3">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/20" aria-hidden>
              <div className="h-full rounded-full bg-white transition-[width] duration-700" style={{ width: `${(bolas.length / total) * 100}%` }} />
            </div>
            <p className="text-sm font-bold tabular-nums">
              {bolas.length} de {total} bolas
            </p>
          </div>
        </div>
        <dl className="flex flex-wrap gap-x-8 gap-y-3">
          {fatos.map(([nome, valor]) => (
            <div key={nome}>
              <dt className="text-sm text-white/85">{nome}</dt>
              <dd className="text-xl font-extrabold">{valor}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-white/20 pt-5">
        {confirmando ? (
          <>
            <p className="mr-2 max-w-xl font-semibold">{CONFIRMAR[confirmando].pergunta}</p>
            <button
              type="button"
              autoFocus
              disabled={enviando}
              className="botao botao-vermelho px-4 py-2.5 text-sm"
              onClick={async () => {
                if (!(await acao(confirmando))) setConfirmando(null);
              }}
            >
              {CONFIRMAR[confirmando].botao}
            </button>
            {comando('fechar', 'Cancelar', () => setConfirmando(null))}
          </>
        ) : (
          <>
            <Link href={`/eventos/${slug}/sorteio`} className="botao botao-vermelho px-4 py-2.5 text-sm">
              <Icone nome="globo" className="size-4.5" />
              Abrir sorteador
            </Link>
            {auditar && (
              <Link href={`/arquivo/${evento.id}`} className="botao botao-vidro order-last px-4 py-2.5 text-sm">
                <Icone nome="arquivo" className="size-4.5" />
                Ver no arquivo
              </Link>
            )}
            {evento.encerrado ? (
              comando('jogar', 'Reabrir evento', () => setConfirmando('reabrir'))
            ) : (
              <>
                {emRevisao
                  ? comando('jogar', 'Voltar ao sorteio', () => void acao('retomar'))
                  : comando('pessoas', impressa ? 'Conferir uma cartela' : 'Fazer revisão', () => void (setMarcou(false), acao('revisao')), saindo || bolas.length === 0)}
                {emRevisao &&
                  dados.pendentes > 0 &&
                  comando('check', `Marcar para quem falta (${dados.pendentes} ${dados.pendentes === 1 ? 'cartela' : 'cartelas'})`, async () =>
                    setMarcou(!(await enviar(`/api/eventos/${slug}/marcar-pendentes`, 'POST', {}))),
                  )}
                {comando(evento.autoAtivo ? 'pausa' : 'jogar', evento.autoAtivo ? 'Pausar automático' : 'Ligar automático', () =>
                  void enviar(`/api/eventos/${slug}`, 'PATCH', { autoAtivo: !evento.autoAtivo }),
                )}
                {comando('novaRodada', 'Nova rodada', () => setPedindoRodada(true), saindo || dados.bolas.length === 0 || dados.desempate !== null)}
                {comando('encerrar', 'Encerrar evento', () => setConfirmando('encerrar'))}
              </>
            )}
          </>
        )}
        {emRevisao && !impressa && dados.pendentes === 0 && (
          <p role="status" className="w-full text-sm font-semibold">
            {marcou ? 'Pronto, os números que faltavam foram marcados.' : 'Todas as cartelas estão em dia.'}
          </p>
        )}
        {erro && (
          <p role="alert" className="w-full rounded-[10px] bg-white px-3 py-2 text-sm font-semibold text-vermelho-escuro">
            {erro}
          </p>
        )}
      </div>
      {pedindoRodada && (
        <NovaRodada
          dados={dados}
          aoConfirmar={(rodada) => aoEnviar(`/api/eventos/${slug}/acao`, 'POST', { acao: 'nova-rodada', rodada })}
          aoFechar={() => setPedindoRodada(false)}
        />
      )}
    </section>
  );
}
