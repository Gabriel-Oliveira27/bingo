import Link from 'next/link';
import { Abertura } from '@/components/abertura';
import { Cabecalho } from '@/components/cabecalho';
import { COR_ETAPA } from '@/components/cor-etapa';
import { Globo } from '@/components/globo';
import { Icone } from '@/components/icones';
import { CHAVES_JOGOS } from '@/domain/catalogo';
import { NOME_ETAPA } from '@/domain/jogo';
import { podeComo } from '@/domain/papeis';
import { listarEventos } from '@/server/eventos';
import { exigirUsuario } from '@/server/sessao';
import { ajustesDoSite } from '@/server/site';
import { capaDe } from './capas';

export const dynamic = 'force-dynamic';

const CINQUENTA = Array.from({ length: 50 }, (_, i) => i + 1);
/** Quantos bingos cabem no painel; os outros estão na página do bingo. */
const NO_PAINEL = 3;

export default async function Inicio() {
  const usuario = await exigirUsuario();
  const organiza = podeComo(usuario.papel, 'organizador');
  const [site, eventos] = await Promise.all([ajustesDoSite(), organiza ? listarEventos() : []]);
  const abertos = eventos.filter((e) => e.etapa !== 'encerrado' && !e.fechado).slice(0, NO_PAINEL);
  const jogos = CHAVES_JOGOS.filter((c) => !site.desligados.includes(c));

  return (
    <>
      <Abertura de="central" />
      <Cabecalho usuario={usuario} atual="jogos" />
      <main className="conteudo pt-8 pb-16">
        <h1 className="text-2xl font-extrabold text-azul">O que vamos jogar?</h1>
        <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(19rem,5fr)_minmax(0,9fr)]">
          <section aria-labelledby="t-bingo" className="no-vermelho flex flex-col overflow-hidden rounded-[24px] bg-azul text-white">
            {/* A capa é o próprio globo do jogo, girando. */}
            <div className="m-auto w-[min(92%,28rem)] pt-4">
              <Globo numeros={CINQUENTA} total={50} sorteio={null} />
            </div>
            <div className="p-6 pt-2">
              <h2 id="t-bingo" className="text-3xl font-black">
                Bingo 3D
              </h2>
              <p className="mt-1.5 text-white/90">Globo no telão, cartelas no celular ou impressas.</p>
              {organiza ? (
                <>
                  {abertos.length > 0 && (
                    <ul className="mt-5 grid gap-1.5" aria-label="Bingos abertos">
                      {abertos.map((e) => (
                        <li key={e.slug}>
                          <Link href={`/eventos/${e.slug}/sorteio`} className="flex items-center gap-3 rounded-[10px] bg-white/10 px-3.5 py-2.5 font-bold hover:bg-white/20">
                            <span className={`size-2.5 flex-none rounded-full ring-2 ring-white/70 ${COR_ETAPA[e.etapa]}`} aria-hidden />
                            <span className="min-w-0">
                              <span className="block truncate leading-tight">{e.nome}</span>
                              <span className="block text-sm font-semibold text-white/85">{NOME_ETAPA[e.etapa]}</span>
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                  <Link href="/bingo" className="botao botao-vermelho mt-5 w-full text-lg">
                    <Icone nome="globo" />
                    Abrir o bingo
                  </Link>
                </>
              ) : (
                <p className="mt-5 rounded-[14px] bg-white/10 p-4 font-semibold">Para jogar, leia com o celular o QR code que aparece na tela do evento.</p>
              )}
            </div>
          </section>

          <ul className="grid content-start gap-5 sm:grid-cols-2">
            {jogos.map((chave) => {
              const { titulo, resumo, capa } = capaDe(chave);
              return (
                <li key={chave}>
                  <Link href={`/jogos/${chave}`} className="no-vermelho block h-full overflow-hidden rounded-[24px] bg-azul text-white hover:bg-[#2a2172]">
                    <div className="capa-moldura" aria-hidden>
                      {capa}
                    </div>
                    <div className="px-5 pt-4 pb-5">
                      {titulo}
                      <span className="mt-2 block leading-snug text-white/90">{resumo}</span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </main>
    </>
  );
}
