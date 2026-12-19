import Link from 'next/link';
import { COR_ETAPA } from '@/components/cor-etapa';
import { Globo } from '@/components/globo';
import { Icone } from '@/components/icones';
import { NomeDoJogo } from '@/components/nomes-dos-jogos';
import { RodapeZenir } from '@/components/marca';
import { NOME_ETAPA } from '@/domain/jogo';
import { podeComo } from '@/domain/papeis';
import { CATEGORIAS, rankingDe, type Categoria, type LinhaRanking } from '@/domain/placar';
import { listarEventos } from '@/server/eventos';
import { resumosDoPlacar } from '@/server/placar';
import { exigirUsuario } from '@/server/sessao';
import { ajustesDoSite } from '@/server/site';
import { avataresDeTodos } from '@/server/usuarios';
import { CartaoRanking } from '@/app/cartao-ranking';
import { SelosDestaque, Vitrine } from '@/app/vitrine';

export const dynamic = 'force-dynamic';

const CINQUENTA = Array.from({ length: 50 }, (_, i) => i + 1);
/** Quantos bingos abertos cabem no cartão; os outros estão na página do bingo. */
const NO_PAINEL = 2;
/** Quantas pessoas o cartão do ranking mostra em cada grupo; o resto está na página do ranking. */
const NO_RANKING = 4;

export default async function Inicio() {
  const usuario = await exigirUsuario();
  const organiza = podeComo(usuario.papel, 'organizador');
  const [site, eventos, avatares, resumos] = await Promise.all([
    ajustesDoSite(),
    organiza ? listarEventos() : [],
    avataresDeTodos(),
    resumosDoPlacar(),
  ]);
  const abertos = eventos.filter((e) => e.etapa !== 'encerrado' && !e.fechado).slice(0, NO_PAINEL);
  const rankings = Object.fromEntries(CATEGORIAS.map((c) => [c, rankingDe(resumos, c).slice(0, NO_RANKING)])) as Record<Categoria, LinhaRanking[]>;

  const bingo = (
    <article aria-labelledby="t-bingo" className="destaque-cartao no-vermelho">
      {/* A capa é o próprio globo do jogo, girando. */}
      <div className="destaque-globo">
        <Globo numeros={CINQUENTA} total={50} sorteio={null} />
      </div>
      <div className="destaque-texto">
        <SelosDestaque recado={site.selos.bingo} />
        <h2 id="t-bingo" className="destaque-nome">
          <NomeDoJogo item="bingo" />
        </h2>
        <p className="destaque-resumo">O globo gira no telão; as cartelas ficam no celular de cada um ou no papel.</p>
      </div>
      <div className="destaque-acoes">
        {organiza ? (
          <>
            {abertos.length > 0 && (
              <ul className="mb-2.5 grid max-w-md grid-cols-[minmax(0,1fr)] gap-1" aria-label="Bingos abertos">
                {abertos.map((e) => (
                  <li key={e.slug}>
                    <Link href={`/eventos/${e.slug}/sorteio`} className="flex items-center gap-2.5 rounded-[10px] bg-white/10 px-3 py-1.5 text-sm font-bold hover:bg-white/20">
                      <span className={`size-2.5 flex-none rounded-full ring-2 ring-white/70 ${COR_ETAPA[e.etapa]}`} aria-hidden />
                      <span className="min-w-0 flex-1 truncate">{e.nome}</span>
                      <span className="flex-none font-semibold text-white/80">{NOME_ETAPA[e.etapa]}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/bingo" className="botao botao-vermelho">
              <Icone nome="jogar" />
              Abrir o bingo
            </Link>
          </>
        ) : (
          <p className="max-w-md rounded-[12px] bg-white/10 px-3.5 py-2.5 text-sm font-semibold">Para jogar, leia com o celular o QR code da tela do evento.</p>
        )}
      </div>
    </article>
  );

  return (
    <>
      <main className="conteudo pagina entrar-tela">
        <h1 className="inicio-titulo">
          <Icone nome="controle" className="size-8 flex-none text-vermelho" />
          O que vamos jogar?
        </h1>
        <Vitrine
          site={site}
          mostra={(i) => i === 'bingo' || !site.desligados.includes(i)}
          bingo={bingo}
          linkBingo={organiza ? '/bingo' : null}
          lado={<CartaoRanking eu={{ id: usuario.id, nome: usuario.nome }} avatares={avatares} rankings={rankings} />}
        />
        <RodapeZenir />
      </main>
    </>
  );
}
