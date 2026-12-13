'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Icone } from '@/components/icones';
import { useNomes } from '@/components/nomes';
import { PainelNumeros } from '@/components/painel-numeros';
import { liberarAudio, somVitoria } from '@/components/sons';
import { useConsulta } from '@/components/use-consulta';
import { NOME_PADRAO } from '@/domain/bingo';
import type { EstadoEvento } from '@/server/eventos';
import { Comando } from './comando';
import { Conferencia } from './conferencia';
import { ListaCartelas, type Filtro } from './lista-cartelas';
import { QuantoFalta } from './quanto-falta';

function irParaEntrar() {
  location.href = `/entrar?volta=${encodeURIComponent(location.pathname)}`;
}

export function TelaCentral({ slug }: { slug: string }) {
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

  // Som de vitória quando aparece um ganhador novo.
  useEffect(() => {
    if (!dados) return;
    const chave = (id: string) => `${dados.evento.rodada}:${id}`;
    const agora = dados.jogadores.filter((j) => j.ganhou);
    if (!vistos.current) {
      vistos.current = new Set(agora.map((j) => chave(j.id)));
      return;
    }
    if (agora.some((j) => !vistos.current!.has(chave(j.id)))) somVitoria();
    agora.forEach((j) => vistos.current!.add(chave(j.id)));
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
        <Link href="/" className="botao botao-azul mt-6 px-6 py-3">
          Voltar ao início
        </Link>
      </main>
    );
  }
  if (!dados) {
    return (
      <main className="conteudo grid gap-6 pt-7" aria-label="Carregando a central">
        <div className="h-52 animate-pulse rounded-[24px] bg-azul-claro" />
        <div className="h-20 animate-pulse rounded-[24px] bg-azul-claro" />
        <div className="h-80 animate-pulse rounded-[24px] bg-azul-claro" />
      </main>
    );
  }

  const { evento, jogadores, estatisticas: est } = dados;
  const total = evento.totalBolas;
  const impressa = evento.modo === 'impressa';
  const ganhadores = jogadores.filter((j) => j.ganhou);
  const selecionado = jogadores.find((j) => j.id === aberto) ?? null;
  const restantes = total - dados.bolas.length;
  const presentes = jogadores.filter((j) => j.presente).length;
  const atrasadas = jogadores.filter((j) => !j.ganhou && j.semMarcar.length > 0).length;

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
      valor: String(jogadores.filter((j) => !j.ganhou && j.faltam === 1).length),
      detalhe: 'cartelas que fecham com a bola certa',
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
    <main className="conteudo grid gap-9 pt-7 pb-16" onPointerDown={liberarAudio}>
      {semConexao && (
        <p role="status" className="-mb-4 rounded-[14px] bg-vermelho px-4 py-2 font-bold text-white">
          Sem conexão com o servidor. Tentando de novo…
        </p>
      )}

      <Comando slug={slug} dados={dados} bolas={bolas} aoEnviar={enviar} />

      {ganhadores.length > 0 && (
        <section aria-labelledby="t-bingo" className="faixa no-vermelho surgir flex flex-wrap items-center gap-x-6 gap-y-3 px-7 py-4">
          <h2 id="t-bingo" className="text-4xl font-black">
            BINGO!
          </h2>
          <ul className="flex flex-wrap gap-2">
            {ganhadores.map((g) => (
              <li key={g.id}>
                <button type="button" onClick={() => setAberto(g.id)} className="botao botao-branco gap-3 px-4 py-2">
                  <span className="text-lg font-extrabold">{nomeDe(g)}</span>
                  <span className="text-sm font-semibold text-tinta">na {g.ganhouNaBola}ª bola</span>
                </button>
              </li>
            ))}
          </ul>
          <p className="text-sm font-semibold">
            Clique para conferir a cartela.
            {est.naTrave.length > 0 && ` ${est.naTrave.length === 1 ? 'Outra ficou' : `Outras ${est.naTrave.length} ficaram`} a um número.`}
          </p>
        </section>
      )}

      {impressa ? (
        <>
          <p className="superficie p-5">
            Este evento usa cartelas impressas, então não há placar. Quando alguém gritar BINGO, use “Conferir uma cartela” e compare com as
            bolas abaixo. Vale {evento.padroes.map((p) => NOME_PADRAO[p].toLowerCase()).join(', ')}.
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
          posicao={jogadores.indexOf(selecionado) + 1}
          aoFechar={() => setAberto(null)}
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
