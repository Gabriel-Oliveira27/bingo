import Link from 'next/link';
import { Abertura } from '@/components/abertura';
import { Cabecalho } from '@/components/cabecalho';
import { COR_ETAPA } from '@/components/cor-etapa';
import { Globo } from '@/components/globo';
import { Icone } from '@/components/icones';
import { RodapeZenir } from '@/components/marca';
import { CHAVES_JOGOS, JOGOS } from '@/domain/catalogo';
import { NOME_ETAPA } from '@/domain/jogo';
import { podeComo } from '@/domain/papeis';
import { listarEventos } from '@/server/eventos';
import { exigirUsuario } from '@/server/sessao';
import { ajustesDoSite } from '@/server/site';
import { CartoesJogos } from './cartoes-jogos';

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
  const sozinho = jogos.filter((c) => !JOGOS[c].aoVivo);

  return (
    <>
      <Abertura de="central" />
      <Cabecalho site={site} usuario={usuario} atual="jogos" />
      <main className="conteudo pagina">
        <h1 className="text-2xl font-extrabold text-azul">O que vamos jogar?</h1>
        <div className="inicio-turma">
          <section aria-labelledby="t-bingo" className="bingo-cartao no-vermelho">
            {/* A capa é o próprio globo do jogo, girando. */}
            <div className="bingo-cartao-globo">
              <Globo numeros={CINQUENTA} total={50} sorteio={null} />
            </div>
            <div className="bingo-cartao-texto">
              <h2 id="t-bingo" className="text-[clamp(1.5rem,7cqi,2rem)] leading-tight font-black">
                Bingo 3D
              </h2>
              <p className="mt-1 leading-snug text-white/90">Globo no telão, cartelas no celular ou impressas.</p>
            </div>
            <div className="bingo-cartao-acoes">
              {organiza ? (
                <>
                  {abertos.length > 0 && (
                    <ul className="mb-3 grid grid-cols-[minmax(0,1fr)] gap-1.5" aria-label="Bingos abertos">
                      {abertos.map((e) => (
                        <li key={e.slug}>
                          <Link href={`/eventos/${e.slug}/sorteio`} className="flex items-center gap-3 rounded-[10px] bg-white/10 px-3.5 py-2 font-bold hover:bg-white/20">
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
                  <Link href="/bingo" className="botao botao-vermelho w-full text-lg">
                    <Icone nome="globo" />
                    Abrir o bingo
                  </Link>
                </>
              ) : (
                <p className="rounded-[14px] bg-white/10 p-4 font-semibold">Para jogar, leia com o celular o QR code que aparece na tela do evento.</p>
              )}
            </div>
          </section>
          <CartoesJogos jogos={jogos.filter((c) => JOGOS[c].aoVivo)} className="cartoes-turma" />
        </div>
        {sozinho.length > 0 && (
          <section aria-labelledby="t-sozinho">
            <h2 id="t-sozinho" className="mt-[clamp(1.5rem,4vh,2.25rem)] text-xl font-extrabold text-azul">
              Para jogar sozinho
            </h2>
            <CartoesJogos jogos={sozinho} className="mt-3.5" />
          </section>
        )}
        <RodapeZenir />
      </main>
    </>
  );
}
