'use client';

import Link from 'next/link';
import { Cartela } from '@/components/cartela';
import { Icone } from '@/components/icones';
import { MiniCartela } from '@/components/mini-cartela';
import { letraDo } from '@/domain/bingo';
import { COMO_GANHOU } from '@/domain/desempate';
import { diaEHora, hora, periodo } from '@/domain/horario';
import { inicioEFim, nomeDaPessoa, type CartelaNaPartida, type Partida } from '@/domain/partida';
import { fraseDoEmpate, fraseDosDeFora, NOME_PREMIO, NOME_REPETIR, nomesDosPremios } from '@/domain/premios';
import { descrever, GRUPOS, type Grupo, quemFez, type Registro } from '@/domain/registros';
import type { RodadaDoArquivo } from '@/server/arquivo';

export type Busca = { rodada?: string; cartela?: string; grupo?: string; pagina?: string };

type Props = RodadaDoArquivo & {
  evento: { id: number; nome: string; rodada: number; criadoEm: Date; excluidoEm: Date | null; encerrado: boolean };
  /** O código da cartela aberta. */
  codigo: number | null;
  grupo: Grupo | null;
  linhas: Registro[];
  total: number;
  pagina: number;
  paginas: number;
};

/**
 * Uma rodada no arquivo: prêmios, bolas, cartelas e o diário. Fica no navegador porque o diário é grande: montado no
 * servidor, o Next o manda em pedaços, e o React às vezes refazia a página inteira ao abrir.
 */
export function TelaRodada({ evento, rodada, partida, situacao, codigo, grupo, linhas, total, pagina, paginas }: Props) {
  const cartela = partida.cartelas.find((c) => c.codigo === codigo) ?? null;

  /** O endereço desta página com alguma escolha trocada. Nulo tira a escolha. */
  const url = (m: Partial<Record<keyof Busca, string | number | null>>, ancora = '') => {
    const junto = { rodada, cartela: cartela?.codigo ?? null, grupo, pagina: null, ...m };
    const q = new URLSearchParams(Object.entries(junto).flatMap(([k, v]) => (v === null || v === undefined ? [] : [[k, String(v)]])));
    return `/arquivo/${evento.id}?${q}${ancora}`;
  };
  const { comecou, terminou } = inicioEFim(partida);
  // A rodada que ainda está sendo jogada não tem fim nem prêmio perdido.
  const emJogo = situacao === 'atual' && !evento.encerrado && !evento.excluidoEm && partida.bolas.length < partida.totalBolas;
  const bola = (numero: number) => `${letraDo(numero, partida.totalBolas)}-${numero}`;
  const chip = (ligado: boolean) =>
    `rounded-full px-3.5 py-1.5 text-sm font-bold ${ligado ? 'bg-azul text-white' : 'bg-azul-claro text-azul hover:bg-[#dddbf0]'}`;

  return (
    <main className="conteudo respiro grid grid-cols-[minmax(0,1fr)] gap-10">
      <div>
        <Link href="/arquivo" className="inline-flex items-center gap-1.5 text-sm font-bold text-azul underline-offset-4 hover:underline">
          <Icone nome="esquerda" className="size-4" />
          Todos os eventos
        </Link>
        <div className="mt-3 flex flex-wrap items-start justify-between gap-x-10 gap-y-4">
          <div className="min-w-0">
            <h1 className="text-3xl leading-tight font-extrabold break-words text-azul">{evento.nome}</h1>
            <p className="mt-1">
              Criado em {diaEHora(evento.criadoEm)}
              {evento.excluidoEm && <b className="text-vermelho-escuro">, excluído em {diaEHora(evento.excluidoEm)}</b>}
            </p>
          </div>
          <div>
            <p className="text-sm font-semibold">Baixar o evento todo</p>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {(
                [
                  ['ganhadores', 'Ganhadores (Excel)'],
                  ['diario', 'Diário (Excel)'],
                  ['tudo', 'Tudo (JSON)'],
                ] as const
              ).map(([formato, nome]) => (
                <a key={formato} href={`/api/arquivo/${evento.id}?formato=${formato}`} download className="botao botao-claro px-4 py-2 text-sm">
                  <Icone nome="baixar" className="size-4" />
                  {nome}
                </a>
              ))}
            </div>
          </div>
        </div>
        <nav aria-label="Rodadas" className="mt-5 flex flex-wrap gap-2">
          {Array.from({ length: evento.rodada }, (_, i) => i + 1).map((r) => (
            <Link key={r} href={url({ rodada: r, cartela: null, grupo: null })} aria-current={r === rodada ? 'page' : undefined} className={chip(r === rodada)}>
              Rodada {r}
              {r === evento.rodada && ' (atual)'}
            </Link>
          ))}
        </nav>
      </div>

      <section aria-labelledby="t-rodada">
        <h2 id="t-rodada" className="text-2xl font-extrabold text-azul">
          Rodada {rodada}
        </h2>
        <p className="mt-1 max-w-3xl">
          {!comecou || !terminou
            ? emJogo
              ? 'Nenhuma bola saiu ainda.'
              : 'Nenhuma bola saiu nesta rodada.'
            : emJogo
              ? `Começou em ${diaEHora(new Date(comecou))}. Até agora, ${partida.bolas.length} de ${partida.totalBolas} bolas.`
              : `${periodo(new Date(comecou), new Date(terminou))}, com ${partida.bolas.length} de ${partida.totalBolas} bolas.`}
          {situacao !== 'so-bolas' && ` Valia ${nomesDosPremios(partida.regras.premios)}.`}
          {situacao !== 'so-bolas' && partida.modo === 'celular' && partida.regras.repetir !== 'pode' && ` Quem já ganhou: ${NOME_REPETIR[partida.regras.repetir].toLowerCase()}.`}
        </p>
        {situacao === 'so-bolas' && (
          <p className="superficie mt-4 max-w-3xl p-5 font-semibold">
            Esta rodada é de antes de existir o arquivo. Dela, só as bolas sorteadas ficaram guardadas.
          </p>
        )}
        {situacao !== 'so-bolas' && <Premios partida={partida} emJogo={emJogo} />}
      </section>

      {partida.bolas.length > 0 && (
        <section aria-labelledby="t-bolas">
          <h2 id="t-bolas" className="text-xl font-extrabold text-azul">
            Bolas, na ordem em que saíram
          </h2>
          <ol className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(5.2rem,1fr))] gap-1.5">
            {partida.bolas.map((b) => (
              <li key={b.ordem} className="ladrilho flex flex-col items-center py-1.5 leading-tight">
                <span className="text-xs font-bold text-tinta/80">{b.ordem}ª</span>
                <span className="text-lg font-black text-azul tabular-nums">{bola(b.numero)}</span>
                <time dateTime={b.em} className="text-xs text-tinta/80 tabular-nums">
                  {hora(new Date(b.em))}
                </time>
                {b.automatico && <span className="text-xs font-semibold text-tinta/80">automático</span>}
              </li>
            ))}
          </ol>
        </section>
      )}

      {partida.cartelas.length > 0 && (
        <Cartelas partida={partida} emJogo={emJogo} aberta={cartela} href={(codigo) => url({ cartela: codigo }, codigo === null ? '#cartelas' : '#cartela')} />
      )}

      <section aria-labelledby="diario" className="min-w-0">
        <h2 id="diario" className="scroll-mt-4 text-xl font-extrabold text-azul">
          Diário {cartela ? `da cartela ${cartela.codigo}` : 'da rodada'}
        </h2>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Filtrar o diário">
          {([null, ...Object.keys(GRUPOS)] as (Grupo | null)[]).map((g) => (
            <Link key={g ?? 'tudo'} href={url({ grupo: g }, '#diario')} aria-current={g === grupo ? 'true' : undefined} className={chip(g === grupo)}>
              {g ? GRUPOS[g] : 'Tudo'}
            </Link>
          ))}
          {cartela && (
            <Link href={url({ cartela: null }, '#diario')} className={chip(false)}>
              Ver todas as cartelas
            </Link>
          )}
        </div>
        {linhas.length === 0 ? (
          <p className="superficie mt-4 max-w-3xl p-5">
            {grupo || cartela ? 'Nada anotado com este filtro.' : 'Nada anotado nesta rodada. O diário começou junto com o arquivo, então rodadas mais antigas não têm.'}
          </p>
        ) : (
          <>
            <p className="mt-3 text-sm text-tinta/80">
              {total === 1 ? '1 registro' : `${total.toLocaleString('pt-BR')} registros`}, do mais novo para o mais antigo.
            </p>
            {/* No celular a coluna "Quem" não cabe: o nome vai em cima do que aconteceu. */}
            <table className="mt-2 w-full table-fixed text-left text-sm">
              <thead className="text-tinta/80">
                <tr>
                  <th className="w-20 px-2 py-2 font-semibold sm:w-24">Hora</th>
                  <th className="hidden w-56 px-2 py-2 font-semibold sm:table-cell">Quem</th>
                  <th className="px-2 py-2 font-semibold">O que aconteceu</th>
                </tr>
              </thead>
              <tbody>
                {linhas.map((r) => (
                  <tr key={r.id} className="border-t-2 border-azul-claro align-top">
                    <td className="px-2 py-2 tabular-nums" title={diaEHora(r.em)}>
                      {hora(r.em)}
                    </td>
                    <td className="hidden px-2 py-2 font-bold break-words text-azul sm:table-cell">{quemFez(r)}</td>
                    <td className="px-2 py-2 break-words">
                      <span className="block font-bold text-azul sm:hidden">{quemFez(r)}</span>
                      {/* Quando quem fez não é a própria pessoa da cartela, diz de quem ela é. */}
                      {r.nome && quemFez(r) !== r.nome && <b>{nomeDaPessoa({ codigo: r.cartela, nome: r.nome })}: </b>}
                      {descrever(r, partida.totalBolas)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {paginas > 1 && (
              <nav aria-label="Páginas do diário" className="mt-4 flex items-center gap-3 text-sm font-semibold">
                {pagina > 1 && (
                  <Link href={url({ pagina: pagina - 1 }, '#diario')} className="botao botao-claro px-4 py-2">
                    Mais novos
                  </Link>
                )}
                Página {pagina} de {paginas}
                {pagina < paginas && (
                  <Link href={url({ pagina: pagina + 1 }, '#diario')} className="botao botao-claro px-4 py-2">
                    Mais antigos
                  </Link>
                )}
              </nav>
            )}
          </>
        )}
      </section>
    </main>
  );
}

function Premios({ partida, emJogo }: { partida: Partida; emJogo: boolean }) {
  return (
    <ul className="mt-4 grid gap-3 lg:grid-cols-2">
      {partida.premios.map((p, i) => {
        const notas = [
          p.ganhador ? fraseDoEmpate(p.empatados.map((e) => e.nome), p.jogo ? COMO_GANHOU[p.jogo] : undefined) : '',
          fraseDosDeFora(p.deFora.map((e) => e.nome)),
        ].filter(Boolean);
        const brinde = partida.regras.brindes[p.premio];
        return (
          <li key={i} className={`rounded-[24px] p-5 ${p.ganhador ? 'faixa' : 'superficie'}`}>
            <p className="text-sm font-bold">
              {NOME_PREMIO[p.premio]}
              {brinde && `: ${brinde}`}
            </p>
            <p className="mt-0.5 text-xl leading-tight font-extrabold break-words">
              {p.ganhador ? nomeDaPessoa(p.ganhador) : p.bola === null ? (emJogo ? 'Ainda não saiu' : 'Ninguém ganhou') : `Empate sem decidir: ${p.empatados.map((e) => e.nome).join(', ')}`}
            </p>
            {p.bola !== null && <p className="text-sm font-semibold">na {p.bola}ª bola</p>}
            {notas.length > 0 && <p className="mt-1.5 text-sm font-semibold">{notas.join(' ')}</p>}
          </li>
        );
      })}
    </ul>
  );
}

type PropsCartelas = { partida: Partida; emJogo: boolean; aberta: CartelaNaPartida | null; href: (codigo: number | null) => string };

function Cartelas({ partida, emJogo, aberta, href }: PropsCartelas) {
  const ordens = new Map(partida.bolas.map((b) => [b.numero, b.ordem]));
  const saiu = new Set(ordens.keys());
  const premiosDe = (codigo: number | null) => partida.premios.filter((p) => p.ganhador && p.ganhador.codigo === codigo).map((p) => NOME_PREMIO[p.premio]);
  return (
    <section aria-labelledby="cartelas" className="min-w-0">
      <h2 id="cartelas" className="scroll-mt-4 text-xl font-extrabold text-azul">
        Cartelas
      </h2>
      <p className="text-sm text-tinta/80">Como {emJogo ? 'está cada uma agora' : 'estava cada uma no fim da rodada'}. Clique para ver a cartela e o que a pessoa fez.</p>
      <div className="mt-3 grid items-start gap-x-12 gap-y-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <ul className="grid gap-1 sm:grid-cols-2 xl:max-h-[40rem] xl:overflow-y-auto">
          {partida.cartelas.map((c) => {
            const acertos = c.numeros.filter((n) => saiu.has(n)).length;
            const ganhou = premiosDe(c.codigo);
            return (
              <li key={c.id}>
                <Link
                  href={href(c.codigo)}
                  aria-current={c === aberta ? 'true' : undefined}
                  className={`flex items-center gap-4 rounded-[14px] p-2.5 ${c === aberta ? 'bg-azul-claro' : 'hover:bg-azul-claro/60'}`}
                >
                  <MiniCartela numeros={c.numeros} sorteados={saiu} marcados={new Set(c.marcados)} />
                  <span className="min-w-0 leading-tight">
                    <span className="block font-extrabold break-words text-azul">{c.nome}</span>
                    <span className="block text-sm">
                      Cartela {c.codigo}, marcou {c.marcados.length} de {acertos}
                    </span>
                    {ganhou.length > 0 && <span className="block text-sm font-bold text-vermelho-escuro">Ganhou: {ganhou.join(', ')}</span>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        {aberta && (
          <div id="cartela" className="mx-auto w-full max-w-88 scroll-mt-4 xl:sticky xl:top-4">
            <div className="mb-3 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-lg leading-tight font-extrabold break-words text-azul">{aberta.nome}</h3>
                <p className="text-sm">
                  Cartela {aberta.codigo}, entregue em {diaEHora(new Date(aberta.entregueEm))}
                  {aberta.automarcacao && ', com marcação automática'}
                </p>
              </div>
              <Link href={href(null)} className="botao botao-claro flex-none px-3 py-1.5 text-sm">
                Fechar
              </Link>
            </div>
            <Cartela numeros={aberta.numeros} centro={partida.centro} marcados={new Set(aberta.marcados)} sorteados={saiu} ordens={ordens} />
            <p className="mt-2 text-sm text-tinta/80">Carimbo: marcou. Contorno vermelho: saiu e não marcou. O número pequeno é a ordem da bola.</p>
          </div>
        )}
      </div>
    </section>
  );
}
