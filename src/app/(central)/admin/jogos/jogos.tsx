'use client';

import { useState } from 'react';
import { Icone, type NomeIcone } from '@/components/icones';
import { Interruptor } from '@/components/interruptor';
import { CHAVES_JOGOS, JOGOS, type ChaveJogo } from '@/domain/catalogo';
import { maisLugares, ehJogoDeSala } from '@/domain/sala';
import { NOME_MAX, NOMES_PADRAO, RESUMO_MAX, type ItemVitrine, type Site } from '@/domain/site';
import { useAjustes } from '../use-ajustes';

const GRUPOS: { titulo: string; itens: ItemVitrine[] }[] = [
  { titulo: 'Bingo', itens: ['bingo'] },
  { titulo: 'Com a turma', itens: CHAVES_JOGOS.filter((c) => JOGOS[c].aoVivo) },
  { titulo: 'Sozinho', itens: CHAVES_JOGOS.filter((c) => !JOGOS[c].aoVivo) },
];

const iconeDe = (i: ItemVitrine): NomeIcone => (i === 'bingo' ? 'globo' : JOGOS[i].icone);

/** O que fica embaixo do nome: quantos cabem na sala, ou quem abre o bingo. */
function sobreDe(i: ItemVitrine) {
  if (i === 'bingo') return 'Só quem organiza abre um bingo.';
  if (ehJogoDeSala(i)) return `Salas de 2 a ${maisLugares(i)} pessoas.`;
  return 'Uma pessoa por vez.';
}

/**
 * Os jogos do site: o nome e o resumo de cada um, se está no ar e se abre para quem não tem usuário. Cada mudança já vale,
 * na próxima tela que cada um abrir. Em que seção do início cada jogo aparece fica na aba Tela inicial.
 */
export function Jogos({ site }: { site: Site }) {
  const { atual, erro, mudar } = useAjustes(site);

  const mudarTexto = (qual: 'nomes' | 'resumos', item: ItemVitrine, texto: string) => {
    const textos: Record<string, string> = { ...atual[qual] };
    if (texto) textos[item] = texto;
    else delete textos[item];
    mudar({ [qual]: textos });
  };
  const noAr = (chave: ChaveJogo, liga: boolean) => mudar({ desligados: CHAVES_JOGOS.filter((c) => (c === chave ? !liga : atual.desligados.includes(c))) });
  const paraConvidados = (chave: ChaveJogo, liga: boolean) =>
    mudar({ convidados: CHAVES_JOGOS.filter((c) => (c === chave ? liga : atual.convidados.includes(c))) });

  return (
    <div className="grid max-w-4xl min-w-0 gap-8">
      {GRUPOS.map((g) => (
        <section key={g.titulo} aria-labelledby={`t-${g.titulo}`}>
          <div className="flex items-end justify-between gap-3">
            <h2 id={`t-${g.titulo}`} className="text-xl font-extrabold text-azul">
              {g.titulo}
            </h2>
            {g.itens[0] !== 'bingo' && (
              <p aria-hidden className="hidden gap-3 text-sm font-bold md:flex">
                <span className="w-22 text-center">No ar</span>
                <span className="w-22 text-center">Convidados</span>
              </p>
            )}
          </div>
          <ul className="mt-2 divide-y-2 divide-azul-claro border-y-2 border-azul-claro">
            {g.itens.map((item) => {
              const ligado = item === 'bingo' || !atual.desligados.includes(item);
              return (
                <li key={item} className="grid gap-x-4 gap-y-3 py-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-start">
                  <div className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-2">
                    <span className="mt-2 grid size-9 place-items-center rounded-full bg-azul-claro">
                      <Icone nome={iconeDe(item)} className={`size-5 ${ligado ? 'text-azul' : 'text-tinta/40'}`} />
                    </span>
                    <div className="grid min-w-0 gap-2">
                      <CampoTexto
                        rotulo={`Nome de ${NOMES_PADRAO[item]}`}
                        valor={atual.nomes[item] ?? ''}
                        padrao={NOMES_PADRAO[item]}
                        max={NOME_MAX}
                        className="font-extrabold"
                        aoSalvar={(texto) => mudarTexto('nomes', item, texto)}
                      />
                      {item !== 'bingo' && (
                        <CampoTexto
                          rotulo={`Resumo de ${NOMES_PADRAO[item]}`}
                          valor={atual.resumos[item] ?? ''}
                          padrao={JOGOS[item].resumo}
                          max={RESUMO_MAX}
                          linhas
                          aoSalvar={(texto) => mudarTexto('resumos', item, texto)}
                        />
                      )}
                      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-tinta/75">
                        {sobreDe(item)}
                        {atual.nomes[item] && <span className="rounded-[6px] bg-azul-claro px-2 py-0.5 text-xs font-bold text-azul">Era {NOMES_PADRAO[item]}</span>}
                        {!ligado && <span className="rounded-[6px] bg-rosa px-2 py-0.5 text-xs font-bold text-vermelho-escuro">Desligado</span>}
                      </p>
                    </div>
                  </div>
                  {item !== 'bingo' && (
                    <div className="flex gap-3 pl-12 md:pt-2 md:pl-0">
                      <span className="flex w-22 flex-col items-center gap-1">
                        <span aria-hidden className="text-xs font-bold md:hidden">
                          No ar
                        </span>
                        <Interruptor ligado={ligado} rotulo={`${NOMES_PADRAO[item]} no ar`} aoMudar={(liga) => noAr(item, liga)} />
                      </span>
                      <span className="flex w-22 flex-col items-center gap-1">
                        <span aria-hidden className="text-xs font-bold md:hidden">
                          Convidados
                        </span>
                        <Interruptor
                          ligado={ligado && atual.convidados.includes(item)}
                          disabled={!ligado}
                          rotulo={`${NOMES_PADRAO[item]} para convidados`}
                          aoMudar={(liga) => paraConvidados(item, liga)}
                        />
                      </span>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      {erro && (
        <p role="alert" className="rounded-[10px] bg-rosa px-4 py-3 text-sm font-semibold text-vermelho-escuro">
          {erro}
        </p>
      )}
    </div>
  );
}

type PropsCampo = {
  rotulo: string;
  valor: string;
  /** O de sempre. Quem apaga tudo, ou escreve o de sempre, volta a ele. */
  padrao: string;
  max: number;
  linhas?: boolean;
  className?: string;
  aoSalvar: (texto: string) => void;
};

/**
 * Um texto do jogo, já com o que vale agora (o trocado ou o de sempre). Vai ao servidor quando o campo perde o foco (ou no
 * Enter), se mudou.
 */
function CampoTexto({ rotulo, valor, padrao, max, linhas = false, className = '', aoSalvar }: PropsCampo) {
  const [texto, setTexto] = useState(valor || padrao);
  const [de, setDe] = useState(valor);
  // O valor mudou por fora (o servidor recusou, outra tela salvou): o campo acompanha.
  if (valor !== de) {
    setDe(valor);
    setTexto(valor || padrao);
  }
  const salvar = () => {
    const limpo = texto.replace(/\s+/g, ' ').trim();
    const novo = limpo === padrao ? '' : limpo;
    setTexto(novo || padrao);
    if (novo !== valor) aoSalvar(novo);
  };
  const comum = {
    'aria-label': rotulo,
    className: `campo ${linhas ? 'resize-none py-2 text-sm leading-snug' : 'py-2'} ${className}`,
    value: texto,
    maxLength: max,
    placeholder: padrao,
    onBlur: salvar,
  };
  return linhas ? (
    <textarea
      {...comum}
      rows={2}
      onChange={(e) => setTexto(e.target.value)}
      onKeyDown={(e) => {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        e.currentTarget.blur();
      }}
    />
  ) : (
    <input {...comum} onChange={(e) => setTexto(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
  );
}
