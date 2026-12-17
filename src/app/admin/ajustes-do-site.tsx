'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { Bola } from '@/components/bola';
import { Icone } from '@/components/icones';
import { Interruptor } from '@/components/interruptor';
import { SeloBingo } from '@/components/selo-bingo';
import { CHAVES_JOGOS, JOGOS } from '@/domain/catalogo';
import type { Site, Tema } from '@/domain/site';
import { pedir, textoDoErro } from './pedir';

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

/** O que vale para todo mundo: o clima do site e os jogos que aparecem na central. Cada mudança já vale na hora. */
export function AjustesDoSite({ site }: { site: Site }) {
  const router = useRouter();
  const [atual, setAtual] = useState(site);
  const [erro, setErro] = useState<string | null>(null);
  const confirmado = useRef(site);
  const fila = useRef(Promise.resolve());

  function mostrar(s: Site) {
    setAtual(s);
    document.documentElement.dataset.tema = s.tema;
  }

  /** Aparece na hora e vai ao servidor uma de cada vez, na ordem dos cliques. */
  function mudar(mudanca: Partial<Site>) {
    mostrar({ ...atual, ...mudanca });
    setErro(null);
    fila.current = fila.current.then(async () => {
      try {
        await pedir('/api/admin/site', 'PATCH', mudanca);
        confirmado.current = { ...confirmado.current, ...mudanca };
        router.refresh();
      } catch (e) {
        mostrar(confirmado.current);
        setErro(textoDoErro(e));
      }
    });
  }

  return (
    <div className="grid gap-9">
      <fieldset>
        <legend className="text-xl font-extrabold text-azul">Clima do site</legend>
        <p className="mt-1 text-sm text-tinta/80">Vale para todo mundo, na próxima tela que cada um abrir.</p>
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

      <section aria-labelledby="t-jogos">
        <h2 id="t-jogos" className="text-xl font-extrabold text-azul">
          Jogos na central
        </h2>
        <p className="mt-1 text-sm text-tinta/80">
          Um jogo desligado some do início e do menu de todo mundo. O que estiver aberto a convidados funciona sem usuário, pelo botão da tela de entrada.
          Convidado não vê os bingos.
        </p>
        <p aria-hidden className="mt-4 flex justify-end gap-3 text-xs font-bold sm:text-sm">
          <span className="w-[4.6rem] sm:w-22 text-center">Na central</span>
          <span className="w-[4.6rem] sm:w-22 text-center">Convidados</span>
        </p>
        <ul className="divide-y-2 divide-azul-claro">
          {CHAVES_JOGOS.map((chave) => {
            const ligado = !atual.desligados.includes(chave);
            const { nome, icone } = JOGOS[chave];
            return (
              <li key={chave} className="flex items-center gap-3 py-3">
                <Icone nome={icone} className="size-5.5 text-azul" />
                <span className="flex-1 leading-tight font-bold">{nome}</span>
                <span className="flex w-[4.6rem] sm:w-22 justify-center">
                  <Interruptor
                    ligado={ligado}
                    rotulo={`${nome} na central`}
                    aoMudar={(liga) => mudar({ desligados: CHAVES_JOGOS.filter((c) => (c === chave ? !liga : atual.desligados.includes(c))) })}
                  />
                </span>
                <span className="flex w-[4.6rem] sm:w-22 justify-center">
                  <Interruptor
                    ligado={ligado && atual.convidados.includes(chave)}
                    disabled={!ligado}
                    rotulo={`${nome} para convidados`}
                    aoMudar={(liga) => mudar({ convidados: CHAVES_JOGOS.filter((c) => (c === chave ? liga : atual.convidados.includes(c))) })}
                  />
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      {erro && (
        <p role="alert" className="rounded-[10px] bg-rosa px-4 py-3 text-sm font-semibold text-vermelho-escuro">
          {erro}
        </p>
      )}
    </div>
  );
}
