'use client';

import { useEffect, useRef, useState } from 'react';
import { MAX_BOLAS, MIN_BOLAS, NOME_PADRAO, PADROES, type Padrao } from '@/domain/bingo';
import type { EstadoEvento } from '@/server/eventos';

type Evento = EstadoEvento['evento'];
type AcaoRodada = 'nova-rodada' | 'encerrar' | 'reabrir';

type Props = {
  evento: Evento;
  temCartelas: boolean;
  /** Bolas já sorteadas nesta rodada: com alguma, as formas de ganhar ficam travadas. */
  bolasNaRodada: number;
  aoMudar: (mudanca: Partial<Evento>) => Promise<string | null>;
  aoAcao: (acao: AcaoRodada) => Promise<string | null>;
  aoFechar: () => void;
};

const segundos = (ms: number) => `${(ms / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} s`;
const falado = (ms: number) => `${(ms / 1000).toLocaleString('pt-BR')} segundos`;

const CONFIRMAR: Record<AcaoRodada, { pergunta: string; botao: string }> = {
  'nova-rodada': {
    pergunta: 'As bolas voltam para o globo e as marcações recomeçam. As cartelas continuam as mesmas.',
    botao: 'Começar a nova rodada',
  },
  encerrar: { pergunta: 'O sorteio para e ninguém mais pega cartela. Dá para reabrir depois.', botao: 'Encerrar o evento' },
  reabrir: { pergunta: 'O sorteio volta a funcionar. A distribuição de cartelas continua fechada até você abrir.', botao: 'Reabrir' },
};

/** Gaveta de controles do sorteador. Cada mudança é salva na hora no evento. */
export function Controles({ evento, temCartelas, bolasNaRodada, aoMudar, aoAcao, aoFechar }: Props) {
  // Rascunho local dos controles deslizantes, para não pular enquanto arrasta.
  const [giro, setGiro] = useState(evento.tempoGiroMs);
  const [historico, setHistorico] = useState(evento.tempoHistoricoMs);
  const [bolas, setBolas] = useState(evento.totalBolas);
  // Formas de ganhar com estado local: dois cliques rápidos não fazem o segundo apagar o primeiro.
  const [padroes, setPadroes] = useState<Padrao[]>(evento.padroes);
  const [erro, setErro] = useState<string | null>(null);
  const [confirmando, setConfirmando] = useState<AcaoRodada | null>(null);
  const painel = useRef<HTMLDivElement>(null);

  useEffect(() => setGiro(evento.tempoGiroMs), [evento.tempoGiroMs]);
  useEffect(() => setHistorico(evento.tempoHistoricoMs), [evento.tempoHistoricoMs]);
  useEffect(() => setBolas(evento.totalBolas), [evento.totalBolas]);
  useEffect(() => setPadroes(evento.padroes), [evento.padroes]);

  // Esc fecha; o foco vai para o painel ao abrir. O telão redesenha 4 vezes por segundo, então o fechar fica numa ref
  // e o efeito roda uma vez só (senão o foco seria puxado de volta enquanto a pessoa mexe nos controles).
  const fechar = useRef(aoFechar);
  fechar.current = aoFechar;
  useEffect(() => {
    painel.current?.focus();
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        fechar.current();
      }
    };
    window.addEventListener('keydown', tecla, true);
    return () => window.removeEventListener('keydown', tecla, true);
  }, []);

  async function mudar(m: Partial<Evento>) {
    setErro(await aoMudar(m));
  }

  const formasTravadas = bolasNaRodada > 0;

  function alternarPadrao(p: Padrao) {
    const novos = padroes.includes(p) ? padroes.filter((x) => x !== p) : [...padroes, p];
    if (!novos.length) return setErro('Deixe pelo menos uma forma de ganhar marcada.');
    setPadroes(novos);
    void mudar({ padroes: novos });
  }

  async function confirmar(a: AcaoRodada) {
    const e = await aoAcao(a);
    setErro(e);
    if (!e) setConfirmando(null);
  }

  const grupo = 'border-t-2 border-azul-claro py-5 first:border-t-0 first:pt-0';
  const titulo = 'text-base font-extrabold text-azul';
  const ajuda = 'mt-1 text-sm text-tinta/75';

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-tinta/40" onClick={aoFechar}>
      <div
        ref={painel}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-controles"
        className="gaveta no-claro flex h-full w-full max-w-md flex-col bg-white text-tinta outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="fita" />
        <div className="flex items-center justify-between px-6 py-4">
          <h2 id="titulo-controles" className="text-2xl font-extrabold text-azul">
            Controles
          </h2>
          <button type="button" className="botao botao-rosa px-3 py-2 text-sm" onClick={aoFechar}>
            Fechar
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 pb-8">
          {erro && (
            <p role="alert" className="mb-4 rounded-[10px] bg-rosa px-3 py-2 text-sm font-semibold text-vermelho-escuro">
              {erro}
            </p>
          )}

          <section className={grupo}>
            <div className="flex items-baseline justify-between">
              <h3 id="rotulo-bolas" className={titulo}>
                Bolas no globo
              </h3>
              <output className="text-2xl font-black text-vermelho-escuro">{bolas}</output>
            </div>
            <input
              type="range"
              min={MIN_BOLAS}
              max={MAX_BOLAS}
              step={5}
              value={bolas}
              disabled={temCartelas}
              onChange={(e) => setBolas(Number(e.target.value))}
              onPointerUp={() => bolas !== evento.totalBolas && mudar({ totalBolas: bolas })}
              onKeyUp={() => bolas !== evento.totalBolas && mudar({ totalBolas: bolas })}
              className="mt-3 w-full accent-vermelho"
              aria-labelledby="rotulo-bolas"
              aria-describedby="ajuda-bolas"
            />
            <p id="ajuda-bolas" className={ajuda}>
              {temCartelas
                ? 'Já há cartelas neste evento, então a quantidade ficou fixa.'
                : `Cada coluna da cartela vai de ${bolas / 5} em ${bolas / 5} números.`}
            </p>
          </section>

          <section className={grupo}>
            <h3 className={titulo}>Como ganha</h3>
            <p className={ajuda}>
              {formasTravadas
                ? 'Travado: esta rodada já tem bolas. Para mudar, comece uma nova rodada.'
                : 'Vale BINGO quem completar qualquer uma das formas marcadas.'}
            </p>
            <fieldset className="mt-3 grid grid-cols-2 gap-2" disabled={formasTravadas}>
              <legend className="sr-only">Formas de ganhar</legend>
              {PADROES.map((p) => (
                <label
                  key={p}
                  className={`flex items-center gap-2 rounded-[10px] px-3 py-2.5 text-sm font-bold ${
                    formasTravadas ? 'bg-azul-claro text-tinta/70' : 'cursor-pointer bg-rosa text-azul'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={padroes.includes(p)}
                    onChange={() => alternarPadrao(p)}
                    className="size-4 accent-vermelho"
                  />
                  {NOME_PADRAO[p]}
                </label>
              ))}
            </fieldset>
          </section>

          <section className={`${grupo} flex items-center justify-between gap-4`}>
            <div>
              <h3 id="rotulo-narracao" className={titulo}>
                Narração
              </h3>
              <p className={ajuda}>Fala a letra e o número de cada bola.</p>
            </div>
            <div className="flex rounded-[10px] bg-rosa p-1 text-sm font-bold" role="radiogroup" aria-labelledby="rotulo-narracao">
              {[true, false].map((v) => (
                <button
                  key={String(v)}
                  type="button"
                  role="radio"
                  aria-checked={evento.narrar === v}
                  onClick={() => mudar({ narrar: v })}
                  className={`rounded-md px-3 py-1.5 ${evento.narrar === v ? 'bg-azul text-white' : 'text-azul'}`}
                >
                  {v ? 'Sim' : 'Não'}
                </button>
              ))}
            </div>
          </section>

          <section className={grupo}>
            <div className="flex items-baseline justify-between">
              <h3 id="rotulo-giro" className={titulo}>
                Giro do globo
              </h3>
              <output className="text-lg font-black text-vermelho-escuro">{segundos(giro)}</output>
            </div>
            <input
              type="range"
              min={2000}
              max={10000}
              step={500}
              value={giro}
              onChange={(e) => setGiro(Number(e.target.value))}
              onPointerUp={() => mudar({ tempoGiroMs: giro })}
              onKeyUp={() => mudar({ tempoGiroMs: giro })}
              className="mt-3 w-full accent-vermelho"
              aria-labelledby="rotulo-giro"
              aria-valuetext={falado(giro)}
            />
            <p className={ajuda}>Quanto tempo o globo gira antes de soltar a bola.</p>
          </section>

          <section className={grupo}>
            <div className="flex items-baseline justify-between">
              <h3 id="rotulo-historico" className={titulo}>
                Tempo da bola em destaque
              </h3>
              <output className="text-lg font-black text-vermelho-escuro">{segundos(historico)}</output>
            </div>
            <input
              type="range"
              min={500}
              max={10000}
              step={500}
              value={historico}
              onChange={(e) => setHistorico(Number(e.target.value))}
              onPointerUp={() => mudar({ tempoHistoricoMs: historico })}
              onKeyUp={() => mudar({ tempoHistoricoMs: historico })}
              className="mt-3 w-full accent-vermelho"
              aria-labelledby="rotulo-historico"
              aria-valuetext={falado(historico)}
            />
            <p className={ajuda}>
              Depois de sair, a bola fica grande no telão esse tempo. Só então vai para o histórico e vale no celular.
            </p>
          </section>

          <section className={grupo}>
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className={titulo}>Sorteio automático</h3>
                <p className={ajuda}>Sorteia sozinho, contando a espera depois que a bola chega ao histórico.</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={evento.autoAtivo}
                aria-label="Sorteio automático"
                onClick={() => mudar({ autoAtivo: !evento.autoAtivo })}
                className={`relative h-8 w-14 flex-none rounded-full border-2 transition-colors ${
                  evento.autoAtivo ? 'border-vermelho bg-vermelho' : 'border-azul-borda bg-azul-claro'
                }`}
              >
                <span
                  className={`absolute top-0.5 size-6 rounded-full shadow transition-[left] ${
                    evento.autoAtivo ? 'left-6.5 bg-white' : 'left-0.5 bg-azul-borda'
                  }`}
                />
              </button>
            </div>
            <div className="mt-3 flex gap-2" role="radiogroup" aria-label="Intervalo do sorteio automático">
              {[60, 120].map((s) => (
                <button
                  key={s}
                  type="button"
                  role="radio"
                  aria-checked={evento.autoIntervaloS === s}
                  onClick={() => mudar({ autoIntervaloS: s })}
                  className={`flex-1 rounded-[10px] px-3 py-2 text-sm font-bold ${evento.autoIntervaloS === s ? 'bg-azul text-white' : 'bg-rosa text-azul'}`}
                >
                  A cada {s / 60} min
                </button>
              ))}
            </div>
          </section>

          <section className={grupo}>
            <h3 className={titulo}>Sugerir revisão</h3>
            <p className={ajuda}>
              Quando essa quantidade de pessoas tiver números sorteados sem marcar, o telão sugere uma revisão e o automático
              espera.
            </p>
            <div className="mt-3 flex gap-2" role="radiogroup" aria-label="Pessoas para sugerir revisão">
              {[2, 3].map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={evento.limiteRevisao === n}
                  onClick={() => mudar({ limiteRevisao: n })}
                  className={`flex-1 rounded-[10px] px-3 py-2 text-sm font-bold ${evento.limiteRevisao === n ? 'bg-azul text-white' : 'bg-rosa text-azul'}`}
                >
                  {n} pessoas
                </button>
              ))}
            </div>
          </section>

          <section className={grupo}>
            <h3 className={titulo}>Rodada {evento.rodada}</h3>
            {confirmando ? (
              <div className="superficie mt-3 p-4" role="group" aria-label="Confirmar">
                <p className="text-sm font-semibold">{CONFIRMAR[confirmando].pergunta}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    autoFocus
                    className="botao botao-vermelho px-4 py-2 text-sm"
                    onClick={() => confirmar(confirmando)}
                  >
                    {CONFIRMAR[confirmando].botao}
                  </button>
                  <button type="button" className="botao botao-rosa px-4 py-2 text-sm" onClick={() => setConfirmando(null)}>
                    Cancelar
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button type="button" className="botao botao-rosa text-sm" onClick={() => setConfirmando('nova-rodada')}>
                  Nova rodada
                </button>
                {evento.encerrado ? (
                  <button type="button" className="botao botao-rosa text-sm" onClick={() => setConfirmando('reabrir')}>
                    Reabrir evento
                  </button>
                ) : (
                  <button
                    type="button"
                    className="botao border-2 border-vermelho bg-white text-sm text-vermelho-escuro hover:bg-rosa"
                    onClick={() => setConfirmando('encerrar')}
                  >
                    Encerrar evento
                  </button>
                )}
              </div>
            )}
          </section>

          <p className="text-sm text-tinta/75">
            Atalhos: espaço sorteia, C abre os controles, R começa ou termina a revisão, Esc fecha.
          </p>
        </div>
      </div>
    </div>
  );
}
