'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Icone, type NomeIcone } from '@/components/icones';
import { JOGOS } from '@/domain/catalogo';
import { moverNaVitrine, nomeDe, NOME_SECAO, SECOES, SELO_MAX, SOBRE_SECAO, type ItemVitrine, type Secao, type Site } from '@/domain/site';
import { useAjustes } from '../use-ajustes';

const iconeDe = (i: ItemVitrine): NomeIcone => (i === 'bingo' ? 'globo' : JOGOS[i].icone);

/** O selo que aparece se o campo ficar vazio. */
const SELO_DA_SECAO: Record<Secao, string> = { destaque: 'Sem selo', novos: 'Novo', semana: '', adicionados: 'Sem selo' };

/**
 * A tela inicial de todo mundo: em que seção cada jogo aparece (Em destaque, Novos jogos, Destaque da semana, Jogos
 * adicionados), em que ordem e com que selo. Cada mudança já vale, na próxima tela que cada um abrir. Ligar e desligar
 * os jogos fica na aba Jogos: aqui o desligado só aparece riscado.
 */
export function TelaInicial({ site }: { site: Site }) {
  const { atual, erro, mudar } = useAjustes(site);
  const mover = (item: ItemVitrine, para: Secao | 'subir' | 'descer') => mudar({ vitrine: moverNaVitrine(atual.vitrine, item, para) });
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
                {secao !== 'semana' && (
                  <p aria-hidden className="mt-3 hidden justify-end text-xs font-bold sm:flex sm:text-sm">
                    <span className="w-36 text-center">Selo</span>
                  </p>
                )}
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

function Linha({ item, secao, primeiro, ultimo, site, aoMover, aoSelar }: PropsLinha) {
  const nome = nomeDe(site, item);
  const ligado = item === 'bingo' || !site.desligados.includes(item);
  const seta = 'grid size-10 place-items-center rounded-[10px] text-azul hover:bg-azul-claro disabled:opacity-30 disabled:hover:bg-transparent';
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
      <span className="flex min-w-48 flex-1 items-center gap-3">
        <Icone nome={iconeDe(item)} className={`size-5.5 ${ligado ? 'text-azul' : 'text-tinta/40'}`} />
        <span className={`leading-tight font-bold ${ligado ? '' : 'text-tinta/60 line-through'}`}>{nome}</span>
        {!ligado && (
          <Link href="/admin/jogos" className="rounded-[6px] bg-rosa px-2 py-0.5 text-xs font-bold text-vermelho-escuro hover:underline">
            Desligado
          </Link>
        )}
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
    </li>
  );
}
