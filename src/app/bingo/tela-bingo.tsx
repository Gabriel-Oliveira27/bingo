'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Globo } from '@/components/globo';
import { Icone } from '@/components/icones';
import { NomeDoJogo } from '@/components/nomes-dos-jogos';
import type { Etapa, Modo } from '@/domain/jogo';
import { CartaoEvento } from './cartao-evento';
import { NovoEvento } from './novo-evento';
import { CartaoPresente } from './presente';

export type EventoResumo = {
  slug: string;
  nome: string;
  rodada: number;
  modo: Modo;
  etapa: Etapa;
  /** Ainda é um presente fechado. */
  fechado: boolean;
  totalBolas: number;
  cartelas: number;
  /** Bolas já sorteadas na rodada atual. */
  bolas: number;
};

const CINQUENTA = Array.from({ length: 50 }, (_, i) => i + 1);

export function TelaBingo({ eventos }: { eventos: EventoResumo[] }) {
  const router = useRouter();
  const [criando, setCriando] = useState(false);
  /** Evento que acabou de ser criado (o presente cai na lista). */
  const [recem, setRecem] = useState<string | null>(null);
  /** Presentes abertos nesta visita: continuam no lugar, perguntando por onde começar, até a pessoa decidir. */
  const [presentes, setPresentes] = useState<Record<string, 'aberto' | 'decidido'>>({});
  const abertos = eventos.filter((e) => e.etapa !== 'encerrado');
  const encerrados = eventos.filter((e) => e.etapa === 'encerrado');

  function abrir(slug: string) {
    setRecem(null);
    setPresentes((p) => ({ ...p, [slug]: 'aberto' }));
    // Se falhar, o presente só aparece fechado de novo na próxima visita.
    void fetch(`/api/eventos/${slug}/acao`, { method: 'POST', body: JSON.stringify({ acao: 'abrir-presente' }) }).catch(() => {});
  }

  return (
    <main className="conteudo respiro grid grid-cols-[minmax(0,1fr)] overflow-x-clip items-start gap-x-12 gap-y-[clamp(1.5rem,5vh,2.5rem)] lg:grid-cols-[minmax(17rem,22rem)_minmax(0,1fr)]">
      <section aria-labelledby="t-bingo">
        <div className="no-vermelho overflow-hidden rounded-[24px] bg-azul text-white">
          {/* A capa é o próprio globo do jogo, girando. */}
          <div className="mx-auto w-[min(82%,20rem)] pt-5">
            <Globo numeros={CINQUENTA} total={50} sorteio={null} />
          </div>
          <div className="p-5 pt-2">
            <h1 id="t-bingo" className="text-2xl font-black">
              <NomeDoJogo item="bingo" />
            </h1>
            <p className="mt-1 text-sm text-white/90">Globo no telão, cartelas no celular ou impressas.</p>
            {criando ? (
              <NovoEvento
                aoCriar={(slug) => {
                  setCriando(false);
                  setRecem(slug);
                  router.refresh();
                }}
                aoCancelar={() => setCriando(false)}
              />
            ) : (
              <button type="button" className="botao botao-vermelho mt-4 w-full" onClick={() => setCriando(true)}>
                <Icone nome="presente" />
                Criar evento
              </button>
            )}
          </div>
        </div>
      </section>

      <section aria-labelledby="t-eventos" className="min-w-0">
        <div className="flex items-center justify-between gap-3">
          <h2 id="t-eventos" className="text-xl font-extrabold text-azul">
            Eventos
          </h2>
          <Link href="/arquivo" className="botao botao-claro px-4 py-2 text-sm">
            <Icone nome="arquivo" className="size-4.5" />
            Arquivo
          </Link>
        </div>
        {eventos.length === 0 ? (
          <p className="superficie mt-4 max-w-xl p-6">
            Nenhum evento ainda. Cada setor pode ter o seu bingo, com cartelas e rodadas separadas. Comece pelo botão Criar evento.
          </p>
        ) : (
          <>
            <ul className="mt-4 grid gap-5 sm:grid-cols-[repeat(auto-fill,minmax(min(100%,25rem),1fr))]">
              {abertos.map((e) =>
                presentes[e.slug] === 'aberto' || (e.fechado && !presentes[e.slug]) ? (
                  <CartaoPresente
                    key={e.slug}
                    evento={e}
                    recem={recem === e.slug}
                    aoAbrir={() => abrir(e.slug)}
                    aoDecidirDepois={() => setPresentes((p) => ({ ...p, [e.slug]: 'decidido' }))}
                  />
                ) : (
                  <CartaoEvento key={e.slug} evento={e} recem={presentes[e.slug] === 'decidido'} aoMudar={() => router.refresh()} />
                ),
              )}
            </ul>
            {abertos.length === 0 && <p className="superficie max-w-xl p-6">Todos os eventos foram encerrados. Crie um novo quando quiser.</p>}
            {encerrados.length > 0 && (
              <details className="mt-8">
                <summary className="cursor-pointer font-bold text-azul">
                  Encerrados ({encerrados.length})
                </summary>
                <ul className="mt-4 grid gap-5 sm:grid-cols-[repeat(auto-fill,minmax(min(100%,25rem),1fr))]">
                  {encerrados.map((e) => (
                    <CartaoEvento key={e.slug} evento={e} aoMudar={() => router.refresh()} />
                  ))}
                </ul>
              </details>
            )}
          </>
        )}
      </section>
    </main>
  );
}
