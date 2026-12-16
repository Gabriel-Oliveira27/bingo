'use client';

import { useEffect, useRef, useState } from 'react';
import { FormaPremio } from '@/components/forma-premio';
import { Icone } from '@/components/icones';
import { Marca } from '@/components/marca';
import { liberarAudio } from '@/components/sons';
import { EXPLICA_PREMIO, NOME_PREMIO, type Regras } from '@/domain/premios';

const CELULA = 'relative grid size-14 flex-none place-items-center rounded-[10px] bg-rosa text-xl font-black text-azul tabular-nums';

const COMO_MARCAR: { desenho: React.ReactNode; titulo: string; texto: string }[] = [
  {
    desenho: (
      <span className={`${CELULA} text-white`}>
        <i className="cartela-carimbo" style={{ animationDelay: '0.5s' }} />
        <span className="relative">7</span>
      </span>
    ),
    titulo: 'Saiu um número seu? Toque nele.',
    texto: 'O carimbo vermelho mostra que marcou.',
  },
  {
    desenho: <span className={`${CELULA} animate-[tremer_0.35s_ease_1.2s_2]`}>23</span>,
    titulo: 'Só marca número que já saiu.',
    texto: 'Se ainda não saiu no telão, a cartela não aceita.',
  },
  {
    desenho: (
      <span className={CELULA}>
        <Icone nome="relogio" className="size-7" />
      </span>
    ),
    titulo: 'Não adianta sair tocando em tudo.',
    texto: 'Com 3 enganos seguidos, a marcação para por 10 segundos.',
  },
];

/** Antes da cartela, na primeira vez neste aparelho: como se marca e, depois, o que dá prêmio. */
export function Instrucoes({ regras, aoEntender }: { regras: Regras; aoEntender: () => void }) {
  const [passo, setPasso] = useState<'marcar' | 'ganhar'>('marcar');
  const titulo = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    window.scrollTo({ top: 0 });
    titulo.current?.focus({ preventScroll: true });
  }, [passo]);

  return (
    <main className="no-vermelho min-h-dvh bg-azul text-white" onPointerDown={liberarAudio}>
      <div className="fita" />
      <div className="mx-auto flex min-h-[calc(100dvh-10px)] max-w-md flex-col px-4 pt-5 pb-6">
        <div>
          <Marca altura={28} link={false} />
        </div>
        <section key={passo} className="no-claro surgir my-auto rounded-[24px] bg-white p-5 text-tinta">
          <h1 ref={titulo} tabIndex={-1} className="text-3xl font-extrabold text-azul">
            {passo === 'marcar' ? 'Como marcar' : 'Como ganhar'}
          </h1>
          {passo === 'marcar' ? (
            <ul className="mt-5 grid gap-5">
              {COMO_MARCAR.map((c) => (
                <li key={c.titulo} className="flex items-center gap-4">
                  <span aria-hidden>{c.desenho}</span>
                  <span>
                    <b className="block leading-tight text-azul">{c.titulo}</b>
                    <span className="mt-1 block text-sm leading-snug">{c.texto}</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <>
              <p className="mt-2 leading-snug">
                {regras.premios.length > 1
                  ? 'Cada prêmio é de uma pessoa só: a primeira que completar. Depois o sorteio continua, com a mesma cartela, até o próximo. Se der empate, o telão sorteia quem leva.'
                  : 'Ganha uma pessoa só: a primeira que completar. Se der empate, o telão sorteia quem leva.'}
              </p>
              {regras.repetir !== 'pode' && (
                <p className="mt-2 leading-snug font-bold text-azul">
                  {regras.repetir === 'nao-pode'
                    ? `Cada pessoa leva um prêmio só${regras.alcance === 'rodada' ? ' por rodada' : ''}.`
                    : 'Quem já ganhou pode ganhar de novo, mas, se empatar, o prêmio fica com quem ainda não ganhou.'}
                </p>
              )}
              <ul className="mt-5 grid gap-4">
                {regras.premios.map((p) => (
                  <li key={p} className="flex items-center gap-4">
                    <FormaPremio premio={p} casa="size-2.5 rounded-[2.5px]" />
                    <span className="min-w-0">
                      <b className="block leading-tight text-azul">{NOME_PREMIO[p]}</b>
                      <span className="block text-sm leading-snug">{EXPLICA_PREMIO[p]}</span>
                      {regras.brindes[p] && (
                        <span className="mt-0.5 block leading-tight font-extrabold break-words text-vermelho-escuro">{regras.brindes[p]}</span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
          <button
            type="button"
            className="botao botao-vermelho mt-7 w-full py-4 text-lg"
            onClick={() => (passo === 'marcar' ? setPasso('ganhar') : aoEntender())}
          >
            {passo === 'marcar' ? 'Continuar' : 'Eu entendi'}
          </button>
        </section>
      </div>
    </main>
  );
}
