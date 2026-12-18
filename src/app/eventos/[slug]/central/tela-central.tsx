'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Icone } from '@/components/icones';
import { useNomes } from '@/components/nomes';
import { PainelNumeros } from '@/components/painel-numeros';
import { liberarAudio, somGanhou } from '@/components/sons';
import { useConsulta } from '@/components/use-consulta';
import { COMO_GANHOU } from '@/domain/desempate';
import { disputando, esperaDesempate, fraseDoEmpate, fraseDosDeFora, listar, NOME_PREMIO, nomesDosPremios, type Premio } from '@/domain/premios';
import type { EstadoEvento } from '@/server/eventos';
import { Comando } from './comando';
import { Conferencia } from './conferencia';
import { ListaCartelas, type Filtro } from './lista-cartelas';
import { QuantoFalta } from './quanto-falta';

/** "a cartela completa (Fogão)" */
const comBrinde = (brindes: Partial<Record<Premio, string>>) => (p: Premio) => nomesDosPremios([p]) + (brindes[p] ? ` (${brindes[p]})` : '');

function irParaEntrar() {
  location.href = `/entrar?volta=${encodeURIComponent(location.pathname)}`;
}

export function TelaCentral({ slug, auditar }: { slug: string; /** Se a pessoa pode ver este evento no arquivo. */ auditar: boolean }) {
  const { dados, status, semConexao, recarregar } = useConsulta<EstadoEvento>(`/api/eventos/${slug}`, 1500);
  const [aberto, setAberto] = useState<string | null>(null);
  const [filtro, setFiltro] = useState<Filtro>({ tipo: 'todas' });
  const { mostrar, mudar, nomeDe } = useNomes();
  const vistos = useRef<Set<string> | null>(null);

  const bolas = useMemo(() => (dados ? dados.bolas.filter((b) => b.liberadaEm <= dados.agora) : []), [dados]);
  const sorteados = useMemo(() => new Set(bolas.map((b) => b.numero)), [bolas]);

  useEffect(() => {
    if (status === 401) irParaEntrar();
  }, [status]);

  // Som de vitória quando um prêmio sai.
  useEffect(() => {
    if (!dados) return;
    const agora = dados.premios.flatMap((p) => (p.ganhador ? [`${dados.evento.rodada}:${p.premio}:${p.ganhador}`] : []));
    if (vistos.current && agora.some((chave) => !vistos.current!.has(chave))) somGanhou();
    vistos.current = new Set([...(vistos.current ?? []), ...agora]);
  }, [dados]);

  const enviar = useCallback(
    async (url: string, metodo: 'PATCH' | 'POST' | 'DELETE', corpo?: object) => {
      try {
        const r = await fetch(url, { method: metodo, body: corpo && JSON.stringify(corpo) });
        const resposta = await r.json().catch(() => ({}));
        if (r.status === 401) irParaEntrar();
        // Apagar o que já não existe dá no mesmo.
        const ok = r.ok || (metodo === 'DELETE' && r.status === 404);
        await recarregar();
        return ok ? null : ((resposta.erro as string | undefined) ?? 'Não deu certo. Tente de novo.');
      } catch {
        return 'Sem conexão com o servidor. Nada mudou.';
      }
    },
    [recarregar],
  );

  if (status === 404) {
    return (
      <main className="conteudo py-16 text-center">
        <p className="text-2xl font-extrabold text-azul">Este evento não existe mais.</p>
        <Link href="/bingo" className="botao botao-azul mt-6 px-6 py-3">
          Voltar aos eventos
        </Link>
      </main>
    );
  }
  if (!dados) {
    return (
      <main className="conteudo respiro grid grid-cols-[minmax(0,1fr)] gap-6" aria-label="Carregando a central">
        <div className="h-52 animate-pulse rounded-[24px] bg-azul-claro" />
        <div className="h-20 animate-pulse rounded-[24px] bg-azul-claro" />
        <div className="h-80 animate-pulse rounded-[24px] bg-azul-claro" />
      </main>
    );
  }

  const { evento, jogadores, premios, estatisticas: est } = dados;
  const total = evento.totalBolas;
  const impressa = evento.modo === 'impressa';
  const { brindes } = evento.regras;
  const porId = new Map(jogadores.map((j) => [j.id, j]));
  const nomesDe = (ids: string[]) => ids.flatMap((id) => porId.get(id) ?? []).map(nomeDe);
  const saidos = premios.filter((p) => p.ganhador !== null);
  const empates = premios.filter(esperaDesempate);
  const porSair = premios.filter((p) => p.bola === null).map((p) => p.premio);
  const selecionado = jogadores.find((j) => j.id === aberto) ?? null;
  const restantes = total - dados.bolas.length;
  const presentes = jogadores.filter((j) => j.presente).length;
  const atrasadas = jogadores.filter((j) => disputando(j) && j.semMarcar.length > 0).length;

  const numeros: { nome: string; valor: string; detalhe: string; filtro?: Filtro; alerta?: boolean }[] = [
    {
      nome: 'Cartelas entregues',
      valor: String(jogadores.length),
      detalhe: evento.inscricoesAbertas ? 'distribuição aberta' : 'distribuição encerrada',
      filtro: { tipo: 'todas' },
    },
    {
      nome: 'Celulares abertos',
      valor: String(presentes),
      detalhe: presentes === jogadores.length ? 'todo mundo está com a cartela aberta' : `${jogadores.length - presentes} com o celular fechado`,
      filtro: { tipo: 'fechadas' },
    },
    {
      nome: 'A um número',
      valor: String(jogadores.filter((j) => disputando(j) && j.faltam === 1).length),
      detalhe: porSair.length ? 'cartelas que fecham um prêmio com a bola certa' : 'todos os prêmios já saíram',
      filtro: { tipo: 'faltam', de: 1, ate: 1 },
    },
    {
      nome: 'Para trás',
      valor: String(atrasadas),
      detalhe: atrasadas ? 'têm números que saíram e não marcaram' : 'todo mundo marcou em dia',
      filtro: { tipo: 'atrasadas' },
      alerta: atrasadas > 0,
    },
    {
      nome: 'Números marcados',
      valor: est.atencao === null ? '–' : `${Math.round(est.atencao * 100)}%`,
      detalhe: 'do que já saiu nas cartelas',
    },
  ];

  const painel = (
    <div className={`grid gap-7 ${impressa ? 'items-start gap-x-14 lg:grid-cols-2' : ''}`}>
      <section aria-labelledby="t-painel">
        <h2 id="t-painel" className="mb-3 text-xl font-extrabold text-azul">
          Bolas sorteadas
        </h2>
        <PainelNumeros sorteados={sorteados} total={total} ultimo={bolas.at(-1)?.numero} />
      </section>
      <section aria-labelledby="t-ordem">
        <h2 id="t-ordem" className="text-xl font-extrabold text-azul">
          Ordem do sorteio
        </h2>
        {bolas.length === 0 ? (
          <p className="mt-1 text-sm text-tinta/80">A primeira bola aparece aqui assim que sair.</p>
        ) : (
          <>
            <ol className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-1.5">
              {bolas.map((b) => (
                <li key={b.numero} className="ladrilho flex flex-col items-center py-1">
                  <span className="text-xs font-bold text-tinta/80">{b.ordem}ª</span>
                  <span className="font-black text-azul tabular-nums">{b.numero}</span>
                </li>
              ))}
            </ol>
            {est.maiorSeca && est.maiorSeca.bolas > 5 && (
              <p className="mt-3 text-sm text-tinta/80">
                A letra {est.maiorSeca.letra} já ficou {est.maiorSeca.bolas} bolas seguidas sem sair.
              </p>
            )}
          </>
        )}
      </section>
    </div>
  );

  return (
    <main className="conteudo respiro grid grid-cols-[minmax(0,1fr)] gap-[clamp(1.5rem,4vh,2.25rem)]" onPointerDown={liberarAudio}>
      {semConexao && (
        <p role="status" className="-mb-4 rounded-[14px] bg-vermelho px-4 py-2 font-bold text-white">
          Sem conexão com o servidor. Tentando de novo…
        </p>
      )}

      <Comando slug={slug} auditar={auditar} dados={dados} bolas={bolas} aoEnviar={enviar} />

      {empates.map((p) => (
        <section key={p.premio} aria-label={`Empate: ${NOME_PREMIO[p.premio]}`} className="surgir rounded-[24px] bg-ouro px-7 py-5 text-tinta">
          <p className="text-2xl font-black">
            Empate: {NOME_PREMIO[p.premio]}
            {brindes[p.premio] && ` (${brindes[p.premio]})`}
          </p>
          <p className="mt-1 font-semibold">
            {listar(nomesDe(p.empatados))} fecharam na {p.bola}ª bola.{' '}
            {dados.desempate?.premio === p.premio
              ? 'O telão está fazendo o desempate.'
              : evento.encerrado
                ? 'O evento foi encerrado antes do desempate.'
                : 'Escolha a brincadeira do desempate no telão.'}
          </p>
        </section>
      ))}

      {impressa && dados.noPapel.length > 0 && (
        <section aria-labelledby="t-papel" className="faixa no-vermelho surgir flex flex-wrap items-center gap-x-8 gap-y-4 px-7 py-5">
          <h2 id="t-papel" className="text-4xl font-black">
            {dados.noPapel.length > 1 ? 'Prêmios Liberados!' : 'Prêmio Liberado!'}
          </h2>
          <ul className="grid min-w-0 gap-2">
            {dados.noPapel.map((p, i) => (
              <li key={i} className="text-lg leading-tight">
                <b className="font-extrabold">{NOME_PREMIO[p.premio]}</b>
                {brindes[p.premio] && ` (${brindes[p.premio]})`}: {p.nome || 'sem nome'}, na {p.bola}ª bola.
                {p.empatados.length > 0 && ` ${fraseDoEmpate(p.empatados, p.jogo ? COMO_GANHOU[p.jogo] : undefined)}`}
              </li>
            ))}
          </ul>
        </section>
      )}

      {saidos.length > 0 && (
        <section aria-labelledby="t-bingo" className="faixa no-vermelho surgir flex flex-wrap items-center gap-x-8 gap-y-4 px-7 py-5">
          <h2 id="t-bingo" className="text-4xl font-black">
            {saidos.length > 1 ? 'Prêmios Liberados!' : 'Prêmio Liberado!'}
          </h2>
          <dl className="grid min-w-0 gap-3">
            {saidos.map((p) => (
              <div key={p.premio} className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <dt className="min-w-32 leading-tight">
                  <span className="block text-lg font-extrabold">{NOME_PREMIO[p.premio]}</span>
                  {brindes[p.premio] && <span className="block text-sm font-semibold">{brindes[p.premio]}</span>}
                </dt>
                <dd>
                  <button type="button" onClick={() => setAberto(p.ganhador)} className="botao botao-branco gap-3 px-4 py-2">
                    <span className="text-lg font-extrabold">{nomeDe(porId.get(p.ganhador!)!)}</span>
                    <span className="text-sm font-semibold text-tinta">na {p.bola}ª bola</span>
                  </button>
                </dd>
                {(p.empatados.length > 0 || p.deFora.length > 0) && (
                  <dd className="max-w-md text-sm font-semibold">
                    {[fraseDoEmpate(nomesDe(p.empatados), p.jogo ? COMO_GANHOU[p.jogo] : undefined), fraseDosDeFora(nomesDe(p.deFora))].filter(Boolean).join(' ')}
                  </dd>
                )}
              </div>
            ))}
          </dl>
          <p className="max-w-md text-sm font-semibold">
            Clique para conferir a cartela.
            {est.naTrave > 0 && ` ${est.naTrave === 1 ? 'Outra ficou' : `Outras ${est.naTrave} ficaram`} a um número.`}
            {porSair.length > 0 && ` Ainda ${porSair.length === 1 ? 'vale' : 'valem'} ${listar(porSair.map(comBrinde(brindes)))}.`}
          </p>
        </section>
      )}

      {impressa ? (
        <>
          <p className="superficie p-5">
            Este evento usa cartelas impressas, então não há placar. Quando alguém gritar BINGO, use “Conferir uma cartela” e compare com as
            bolas abaixo. Dá prêmio: {nomesDosPremios(evento.regras.premios)}.
          </p>
          {painel}
        </>
      ) : jogadores.length === 0 ? (
        <div className="grid items-start gap-x-14 gap-y-8 lg:grid-cols-2">
          <section className="superficie p-7">
            <h2 className="text-xl font-extrabold text-azul">Nenhuma cartela entregue</h2>
            <p className="mt-1">Quando as pessoas pegarem as cartelas, aparece aqui quanto falta para cada uma.</p>
            <Link href={`/eventos/${slug}/cartelas`} className="botao botao-vermelho mt-5">
              <Icone nome="cartela" />
              Liberar cartelas
            </Link>
          </section>
          {painel}
        </div>
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-3 lg:grid-cols-5">
            {numeros.map((n) => (
              <div key={n.nome} className="flex flex-col border-l-4 border-azul-claro pl-4">
                <dt className="text-sm font-semibold">{n.nome}</dt>
                <dd className="order-first text-4xl leading-tight font-black text-azul tabular-nums">
                  {n.filtro ? (
                    <button
                      type="button"
                      className="underline-offset-4 hover:underline"
                      title="Ver na lista de cartelas"
                      onClick={() => {
                        setFiltro(n.filtro!);
                        document.getElementById('cartelas')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                    >
                      {n.valor}
                    </button>
                  ) : (
                    n.valor
                  )}
                </dd>
                <dd className={`text-sm ${n.alerta ? 'font-semibold text-vermelho-escuro' : 'text-tinta/80'}`}>{n.detalhe}</dd>
              </div>
            ))}
          </dl>

          <QuantoFalta dados={dados} restantes={restantes} filtro={filtro} aoFiltrar={setFiltro} />

          <div id="cartelas" className="grid scroll-mt-4 items-start gap-x-12 gap-y-10 xl:grid-cols-[minmax(0,1fr)_26rem]">
            <ListaCartelas
              jogadores={jogadores}
              sorteados={sorteados}
              filtro={filtro}
              aoFiltrar={setFiltro}
              nomeDe={nomeDe}
              mostrarNomes={mostrar}
              aoMostrarNomes={mudar}
              aoAbrir={setAberto}
            />
            {painel}
          </div>
        </>
      )}

      {selecionado && (
        <Conferencia
          jogador={selecionado}
          nome={nomeDe(selecionado)}
          bolas={bolas}
          total={total}
          centro={evento.centro}
          posicao={jogadores.indexOf(selecionado) + 1}
          aoFechar={() => setAberto(null)}
          aoMarcar={
            evento.pausa === 'revisao' ? () => enviar(`/api/eventos/${slug}/marcar-pendentes`, 'POST', { cartela: selecionado.id }) : undefined
          }
          aoRemover={async () => {
            const erro = await enviar(`/api/eventos/${slug}/cartelas/${selecionado.id}`, 'DELETE');
            if (!erro) setAberto(null);
            return erro;
          }}
        />
      )}
    </main>
  );
}
