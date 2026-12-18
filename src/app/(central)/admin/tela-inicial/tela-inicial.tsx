'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Icone, type NomeIcone } from '@/components/icones';
import { Interruptor } from '@/components/interruptor';
import { CHAVES_JOGOS, JOGOS, type ChaveJogo } from '@/domain/catalogo';
import { moverNaVitrine, NOME_SECAO, SECOES, SELO_MAX, SOBRE_SECAO, type ItemVitrine, type Secao, type Site } from '@/domain/site';
import { useAjustes } from '../use-ajustes';

const nomeDe = (i: ItemVitrine) => (i === 'bingo' ? 'Bingo 3D' : JOGOS[i].nome);
const iconeDe = (i: ItemVitrine): NomeIcone => (i === 'bingo' ? 'globo' : JOGOS[i].icone);

/** O selo que aparece se o campo ficar vazio. */
const SELO_DA_SECAO: Record<Secao, string> = { destaque: 'Sem selo', novos: 'Novo', semana: '', adicionados: 'Sem selo' };

/**
 * A tela inicial de todo mundo: em que seção cada jogo aparece (Em destaque, Novos jogos, Destaque da semana, Jogos
 * adicionados), em que ordem, com que selo, se está na central e se abre para convidados. Cada mudança já vale, na
 * próxima tela que cada um abrir. Um jogo desligado some para todo mundo; convidado não vê o bingo.
 */
export function TelaInicial({ site }: { site: Site }) {
  const { atual, erro, mudar } = useAjustes(site);
  const mover = (item: ItemVitrine, para: Secao | 'subir' | 'descer') => mudar({ vitrine: moverNaVitrine(atual.vitrine, item, para) });
  const naCentral = (chave: ChaveJogo, liga: boolean) =>
    mudar({ desligados: CHAVES_JOGOS.filter((c) => (c === chave ? !liga : atual.desligados.includes(c))) });
  const paraConvidados = (chave: ChaveJogo, liga: boolean) =>
    mudar({ convidados: CHAVES_JOGOS.filter((c) => (c === chave ? liga : atual.convidados.includes(c))) });
  const mudarSelo = (item: ItemVitrine, texto: string) => {
    const selos = { ...atual.selos };
    if (texto) selos[item] = texto;
    else delete selos[item];
    mudar({ selos });
  };

  return (
    <div className="grid min-w-0 gap-8">
      <Link href="/" className="flex items-center gap-1.5 justify-self-start text-sm font-extrabold text-azul hover:underline">
        Ver o início
        <Icone nome="direita" className="size-4" />
      </Link>

      {SECOES.map((secao) => {
        const itens = atual.vitrine[secao];
        return (
          <section key={secao} aria-labelledby={`t-${secao}`}>
            <h2 id={`t-${secao}`} className="text-xl font-extrabold text-azul">
              {NOME_SECAO[secao]}
              <span className="ml-2 text-base font-bold text-tinta/70">{itens.length}</span>
            </h2>
            <p className="mt-0.5 text-sm text-tinta/80">{SOBRE_SECAO[secao]}</p>
            {itens.length === 0 ? (
              <p className="mt-3 rounded-[14px] border-2 border-dashed border-azul-claro px-4 py-3.5 text-sm">Vazia: a seção não aparece no início.</p>
            ) : (
              <>
                <p aria-hidden className="mt-3 hidden justify-end gap-3 text-xs font-bold sm:flex sm:text-sm">
                  {secao !== 'semana' && <span className="w-36 text-center">Selo</span>}
                  <span className="w-22 text-center">No ar</span>
                  <span className="w-22 text-center">Convidados</span>
                </p>
                <ol className="divide-y-2 divide-azul-claro border-y-2 border-azul-claro sm:border-t-0">
                  {itens.map((item, i) => (
                    <Linha
                      key={item}
                      item={item}
                      secao={secao}
                      primeiro={i === 0}
                      ultimo={i === itens.length - 1}
                      site={atual}
                      aoMover={(para) => mover(item, para)}
                      aoLigar={(liga) => item !== 'bingo' && naCentral(item, liga)}
                      aoAbrir={(liga) => item !== 'bingo' && paraConvidados(item, liga)}
                      aoSelar={(texto) => mudarSelo(item, texto)}
                    />
                  ))}
                </ol>
              </>
            )}
          </section>
        );
      })}

      {erro && (
        <p role="alert" className="rounded-[10px] bg-rosa px-4 py-3 text-sm font-semibold text-vermelho-escuro">
          {erro}
        </p>
      )}
    </div>
  );
}

type PropsLinha = {
  item: ItemVitrine;
  secao: Secao;
  primeiro: boolean;
  ultimo: boolean;
  site: Site;
  aoMover: (para: Secao | 'subir' | 'descer') => void;
  aoLigar: (liga: boolean) => void;
  aoAbrir: (liga: boolean) => void;
  aoSelar: (texto: string) => void;
};

/** O selo do jogo: vai ao servidor quando o campo perde o foco (ou no Enter), se mudou. */
function CampoSelo({ nome, valor, padrao, aoSalvar }: { nome: string; valor: string; padrao: string; aoSalvar: (texto: string) => void }) {
  const [texto, setTexto] = useState(valor);
  const [de, setDe] = useState(valor);
  // O valor mudou por fora (o servidor recusou, outra tela salvou): o campo acompanha.
  if (valor !== de) {
    setDe(valor);
    setTexto(valor);
  }
  const salvar = () => {
    const limpo = texto.replace(/\s+/g, ' ').trim();
    setTexto(limpo);
    if (limpo !== valor) aoSalvar(limpo);
  };
  return (
    <label className="w-36">
      <span className="sr-only">Selo de {nome}</span>
      <input
        className="campo py-2 text-sm"
        value={texto}
        maxLength={SELO_MAX}
        placeholder={padrao}
        onChange={(e) => setTexto(e.target.value)}
        onBlur={salvar}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      />
    </label>
  );
}

function Linha({ item, secao, primeiro, ultimo, site, aoMover, aoLigar, aoAbrir, aoSelar }: PropsLinha) {
  const nome = nomeDe(item);
  const ligado = item === 'bingo' || !site.desligados.includes(item);
  const seta = 'grid size-10 place-items-center rounded-[10px] text-azul hover:bg-azul-claro disabled:opacity-30 disabled:hover:bg-transparent';
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
      <span className="flex min-w-48 flex-1 items-center gap-3">
        <Icone nome={iconeDe(item)} className={`size-5.5 ${ligado ? 'text-azul' : 'text-tinta/40'}`} />
        <span className={`leading-tight font-bold ${ligado ? '' : 'text-tinta/60 line-through'}`}>{nome}</span>
        {!ligado && <span className="rounded-[6px] bg-rosa px-2 py-0.5 text-xs font-bold text-vermelho-escuro">Desligado</span>}
      </span>
      <span className="flex items-center gap-1">
        <button type="button" className={seta} disabled={primeiro} onClick={() => aoMover('subir')} aria-label={`Subir ${nome}`}>
          <Icone nome="abaixo" className="size-5 rotate-180" />
        </button>
        <button type="button" className={seta} disabled={ultimo} onClick={() => aoMover('descer')} aria-label={`Descer ${nome}`}>
          <Icone nome="abaixo" className="size-5" />
        </button>
        <label className="ml-1">
          <span className="sr-only">Seção de {nome}</span>
          <select className="campo w-auto py-2 pr-8 text-sm" value={secao} onChange={(e) => aoMover(e.target.value as Secao)}>
            {SECOES.map((s) => (
              <option key={s} value={s}>
                {NOME_SECAO[s]}
              </option>
            ))}
          </select>
        </label>
      </span>
      {secao !== 'semana' && <CampoSelo nome={nome} valor={site.selos[item] ?? ''} padrao={SELO_DA_SECAO[secao]} aoSalvar={aoSelar} />}
      {item === 'bingo' ? (
        <span className="w-full text-sm text-tinta/75 sm:w-[11.75rem] sm:text-center">Só quem organiza abre</span>
      ) : (
        <span className="flex gap-3">
          <span className="flex w-22 flex-col items-center gap-1">
            <span aria-hidden className="text-xs font-bold sm:hidden">
              No ar
            </span>
            <Interruptor ligado={ligado} rotulo={`${nome} no ar`} aoMudar={aoLigar} />
          </span>
          <span className="flex w-22 flex-col items-center gap-1">
            <span aria-hidden className="text-xs font-bold sm:hidden">
              Convidados
            </span>
            <Interruptor ligado={ligado && site.convidados.includes(item)} disabled={!ligado} rotulo={`${nome} para convidados`} aoMudar={aoAbrir} />
          </span>
        </span>
      )}
    </li>
  );
}
