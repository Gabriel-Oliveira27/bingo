'use client';

import { Bola } from '@/components/bola';
import { SeloBingo } from '@/components/selo-bingo';
import type { Site, Tema } from '@/domain/site';
import { useAjustes } from './use-ajustes';

const CLIMAS: { tema: Tema; nome: string; sobre: string }[] = [
  { tema: 'normal', nome: 'Normal', sobre: 'Para o ano todo.' },
  { tema: 'natal', nome: 'Natal', sobre: 'Fita de presente, cartela “de natal”, enfeites na abertura e Jingle Bells no BINGO.' },
];

/** As bolinhas da amostra: número, lugar e tamanho do fio. */
const BOLINHAS = [
  { numero: 7, x: 16, fio: 0.5 },
  { numero: 24, x: 50, fio: 0.2 },
  { numero: 46, x: 84, fio: 0.75 },
];

/** Uma tela de abertura em miniatura, no clima que ela representa. */
function Amostra({ tema }: { tema: Tema }) {
  return (
    <span data-tema={tema} aria-hidden className="relative block h-30 overflow-hidden rounded-[10px] bg-azul">
      <span className="fita absolute inset-x-0 top-0 z-10 block h-1.5!" />
      {BOLINHAS.map((b) => (
        <span key={b.numero} className="absolute top-0 flex -translate-x-1/2 flex-col items-center" style={{ left: `${b.x}%` }}>
          <span className={`w-0.5 ${tema === 'natal' ? 'bg-white/70' : ''}`} style={{ height: `${0.75 + b.fio}rem` }} />
          <Bola numero={b.numero} tamanho="1.75rem" pequena />
        </span>
      ))}
      <span className="absolute inset-x-0 bottom-2.5 flex justify-center">
        <SeloBingo largura="8.5rem" />
      </span>
    </span>
  );
}

/** O clima do site, que vale para todo mundo. Fica na aba Tela inicial, ao lado dos jogos. */
export function AjustesDoSite({ site }: { site: Site }) {
  const { atual, erro, mudar } = useAjustes(site, (s) => {
    document.documentElement.dataset.tema = s.tema;
  });

  return (
    <div className="grid gap-9">
      <fieldset>
        <legend className="text-xl font-extrabold text-azul">Clima do site</legend>
        <div className="mt-4 grid grid-cols-2 items-stretch gap-3">
          {CLIMAS.map((c) => (
            <label key={c.tema} className="escolha block p-2 pb-3.5">
              <input type="radio" name="clima" className="sr-only" checked={atual.tema === c.tema} onChange={() => mudar({ tema: c.tema })} />
              <Amostra tema={c.tema} />
              <span className="mt-3 block px-1.5">
                <span className="block text-lg leading-tight font-extrabold">{c.nome}</span>
                <span className="mt-1 block text-sm leading-snug">{c.sobre}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {erro && (
        <p role="alert" className="rounded-[10px] bg-rosa px-4 py-3 text-sm font-semibold text-vermelho-escuro">
          {erro}
        </p>
      )}
    </div>
  );
}
