'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { type AcaoRodada, CONFIRMAR } from '@/components/acoes-rodada';
import { Icone, type NomeIcone } from '@/components/icones';
import { ControleVolume } from '@/components/volume';
import type { EstadoEvento } from '@/server/eventos';

type Props = {
  evento: EstadoEvento['evento'];
  aberto: boolean;
  aoAbrir: (aberto: boolean) => void;
  podeConferir: boolean;
  aoConferir: () => void;
  /** Só depois da primeira bola: antes dela não há rodada para terminar. */
  podeNovaRodada: boolean;
  aoNovaRodada: () => void;
  aoAlternarAuto: () => void;
  aoAcao: (acao: AcaoRodada) => Promise<string | null>;
};

/** Menu discreto do canto do telão: o que o operador usa de vez em quando, fora da vista do público. */
export function MenuTelao({ evento, aberto, aoAbrir, podeConferir, aoConferir, podeNovaRodada, aoNovaRodada, aoAlternarAuto, aoAcao }: Props) {
  const [confirmando, setConfirmando] = useState<AcaoRodada | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);
  const botao = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!aberto) {
      setConfirmando(null);
      setErro(null);
      return;
    }
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      aoAbrir(false);
    };
    const fora = (e: PointerEvent) => {
      if (!caixa.current?.contains(e.target as Node)) aoAbrir(false);
    };
    window.addEventListener('keydown', tecla, true);
    window.addEventListener('pointerdown', fora);
    const b = botao.current;
    return () => {
      window.removeEventListener('keydown', tecla, true);
      window.removeEventListener('pointerdown', fora);
      // Sem foco no botão: o próximo Espaço tem que sortear, não reabrir o menu. O Tab continua daqui.
      b?.focus();
      b?.blur();
    };
  }, [aberto, aoAbrir]);

  async function confirmar(a: AcaoRodada) {
    setEnviando(true);
    const e = await aoAcao(a);
    setEnviando(false);
    setErro(e);
    if (!e) aoAbrir(false);
  }

  const item = (nome: NomeIcone, texto: string, aoClicar: () => void, extra?: { desligado?: boolean; forte?: boolean }) => (
    <button
      type="button"
      disabled={extra?.desligado}
      onClick={aoClicar}
      className={`flex w-full items-center gap-3 rounded-[10px] px-3 py-2.5 text-left font-bold hover:bg-azul-claro disabled:opacity-45 disabled:hover:bg-transparent ${
        extra?.forte ? 'text-vermelho-escuro' : 'text-azul'
      }`}
    >
      <Icone nome={nome} />
      {texto}
    </button>
  );

  return (
    <div ref={caixa} className="relative">
      <button
        ref={botao}
        type="button"
        aria-label="Opções do telão"
        aria-expanded={aberto}
        onClick={() => aoAbrir(!aberto)}
        className="grid size-11 place-items-center rounded-full bg-white/10 text-white hover:bg-white/25"
      >
        <Icone nome="mais" />
      </button>
      {aberto && (
        <div className="no-claro surgir absolute top-13 right-0 w-72 rounded-[16px] bg-white p-2 text-tinta shadow-[0_18px_50px_-12px_rgb(0_0_0/0.65)]">
          {confirmando ? (
            <div className="p-2">
              <p className="font-semibold">{CONFIRMAR[confirmando].pergunta}</p>
              {erro && (
                <p role="alert" className="mt-2 text-sm font-semibold text-vermelho-escuro">
                  {erro}
                </p>
              )}
              <div className="mt-3 grid gap-2">
                <button
                  type="button"
                  autoFocus
                  disabled={enviando}
                  className="botao botao-vermelho py-2.5"
                  onClick={() => confirmar(confirmando)}
                >
                  {CONFIRMAR[confirmando].botao}
                </button>
                <button type="button" className="botao botao-claro py-2.5" onClick={() => setConfirmando(null)}>
                  Cancelar
                </button>
              </div>
            </div>
          ) : (
            <>
              <ControleVolume className="px-3 pt-2 pb-2.5" />
              <div className="mb-1.5 border-t-2 border-azul-claro" />
              {item('telaCheia', document.fullscreenElement ? 'Sair da tela cheia' : 'Tela cheia', () => {
                if (document.fullscreenElement) void document.exitFullscreen();
                else void document.documentElement.requestFullscreen?.().catch(() => {});
                aoAbrir(false);
              })}
              {item(
                'pessoas',
                evento.modo === 'impressa' ? 'Conferir uma cartela' : 'Começar revisão',
                () => {
                  aoConferir();
                  aoAbrir(false);
                },
                { desligado: !podeConferir },
              )}
              {item(
                evento.autoAtivo ? 'pausa' : 'jogar',
                evento.autoAtivo ? 'Pausar automático' : 'Ligar automático',
                () => {
                  aoAlternarAuto();
                  aoAbrir(false);
                },
                { desligado: evento.encerrado },
              )}
              <Link href="/bingo" className="flex items-center gap-3 rounded-[10px] px-3 py-2.5 font-bold text-azul hover:bg-azul-claro">
                <Icone nome="esquerda" />
                Voltar aos eventos
              </Link>
              <div className="my-1.5 border-t-2 border-azul-claro" />
              {item(
                'novaRodada',
                'Nova rodada',
                () => {
                  aoNovaRodada();
                  aoAbrir(false);
                },
                { desligado: evento.encerrado || !podeNovaRodada },
              )}
              {evento.encerrado
                ? item('jogar', 'Reabrir evento', () => setConfirmando('reabrir'))
                : item('encerrar', 'Encerrar evento', () => setConfirmando('encerrar'), { forte: true })}
            </>
          )}
        </div>
      )}
    </div>
  );
}
