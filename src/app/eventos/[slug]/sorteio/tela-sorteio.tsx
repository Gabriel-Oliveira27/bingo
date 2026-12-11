'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Abertura } from '@/components/abertura';
import { Bola } from '@/components/bola';
import { Cartela } from '@/components/cartela';
import { Confete } from '@/components/enfeites';
import { Globo } from '@/components/globo';
import { Marca } from '@/components/marca';
import { PainelNumeros } from '@/components/painel-numeros';
import { liberarAudio, narrar, somGiro, somSorteio, somVitoria } from '@/components/sons';
import { useConsulta } from '@/components/use-consulta';
import { letraDo } from '@/domain/bingo';
import type { EstadoEvento } from '@/server/eventos';
import { Controles } from './controles';

type Fase =
  | { tipo: 'parado' }
  | { tipo: 'girando'; numero: number; ate: number; revelarAte: number }
  | { tipo: 'revelada'; numero: number; ate: number }
  | { tipo: 'indo'; numero: number };

const DURACAO_IDA = 450;
/** Sem mexer no mouse por esse tempo, os botões do operador somem e o telão fica limpo. */
const OCIOSO_MS = 3000;

function relogio(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function listaNomes(nomes: string[]) {
  if (nomes.length <= 1) return nomes.join('');
  return `${nomes.slice(0, -1).join(', ')} e ${nomes.at(-1)}`;
}

function irParaEntrar() {
  location.href = `/entrar?volta=${encodeURIComponent(location.pathname)}`;
}

export function TelaSorteio({ slug, nome }: { slug: string; nome: string }) {
  const { dados, status, semConexao, recarregar, meioDaConsulta } = useConsulta<EstadoEvento>(`/api/eventos/${slug}`, 1500);
  const [fase, setFase] = useState<Fase>({ tipo: 'parado' });
  const [agora, setAgora] = useState(() => Date.now());
  const [aviso, setAviso] = useState<string | null>(null);
  const [controles, setControles] = useState(false);
  const [abertura, setAbertura] = useState(true);
  const [dispensados, setDispensados] = useState<ReadonlySet<string>>(new Set());
  const [ganhadoresNovos, setGanhadoresNovos] = useState<string[]>([]);
  const [autoDesde, setAutoDesde] = useState<number | null>(null);
  const [retomadoEm, setRetomadoEm] = useState(0);
  const [esperarAte, setEsperarAte] = useState(0);
  const [ocioso, setOcioso] = useState(false);
  const vistos = useRef<Set<string> | null>(null);
  const sorteando = useRef(false);
  const offset = useRef(0);
  const revelada = useRef<string | null>(null);
  const rodadaVista = useRef<number | null>(null);
  const revisaoAntes = useRef(false);
  const botaoControles = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (status === 401) irParaEntrar();
  }, [status]);

  // Relógio do servidor: a hora que ele mandou contra o meio da consulta (desconta a ida e a volta da rede).
  useEffect(() => {
    if (dados) offset.current = dados.agora - meioDaConsulta.current;
  }, [dados, meioDaConsulta]);
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 250);
    return () => clearInterval(t);
  }, []);
  const agoraServidor = agora + offset.current;

  const evento = dados?.evento;
  const total = evento?.totalBolas ?? 50;
  const bolas = useMemo(() => dados?.bolas ?? [], [dados]);
  const liberadas = useMemo(() => bolas.filter((b) => b.liberadaEm <= agoraServidor), [bolas, agoraServidor]);
  const sorteados = useMemo(() => new Set(liberadas.map((b) => b.numero)), [liberadas]);
  const ultimaLiberada = liberadas.at(-1) ?? null;
  const pendente = bolas.find((b) => b.liberadaEm > agoraServidor) ?? null;
  const acabou = bolas.length >= total;
  const emRevisao = evento?.pausa === 'revisao';
  const temBingoNaTela = ganhadoresNovos.length > 0;

  // Rodada nova (daqui ou de outra aba): para a animação da bola antiga e zera os avisos.
  useEffect(() => {
    if (!evento) return;
    if (rodadaVista.current !== null && rodadaVista.current !== evento.rodada) {
      setFase({ tipo: 'parado' });
      vistos.current = null;
      setGanhadoresNovos([]);
      setDispensados(new Set());
    }
    rodadaVista.current = evento.rodada;
  }, [evento]);

  // Fim da revisão: o automático recomeça a contar do zero. Quem continuou atrasado depois da revisão já foi visto por
  // todos; a sugestão só volta se entrar gente nova na lista.
  const atrasadosAgora = useRef<string[]>([]);
  atrasadosAgora.current = dados?.atrasados.map((a) => a.id) ?? [];
  useEffect(() => {
    if (revisaoAntes.current && !emRevisao) {
      setRetomadoEm(Date.now() + offset.current);
      setDispensados(new Set(atrasadosAgora.current));
    }
    revisaoAntes.current = emRevisao;
  }, [emRevisao]);

  // Ao abrir a tela com uma bola ainda a caminho do histórico, mostra ela em destaque até lá (uma vez só).
  useEffect(() => {
    if (fase.tipo !== 'parado' || !pendente || sorteando.current || !evento) return;
    const chave = `${evento.rodada}:${pendente.numero}`;
    if (revelada.current === chave) return;
    revelada.current = chave;
    setFase({ tipo: 'revelada', numero: pendente.numero, ate: pendente.liberadaEm - offset.current });
  }, [pendente, fase.tipo, evento]);

  // Avança as fases da animação.
  useEffect(() => {
    if (fase.tipo === 'parado') return;
    if (fase.tipo === 'indo') {
      const t = setTimeout(() => setFase({ tipo: 'parado' }), DURACAO_IDA);
      return () => clearTimeout(t);
    }
    const espera = Math.max(0, fase.ate - Date.now());
    const t = setTimeout(() => {
      if (fase.tipo === 'girando') {
        somSorteio();
        if (evento?.narrar) narrar(`${letraDo(fase.numero, total)}... ${fase.numero}`);
        setFase({ tipo: 'revelada', numero: fase.numero, ate: fase.revelarAte });
      } else {
        setFase({ tipo: 'indo', numero: fase.numero });
        void recarregar();
      }
    }, espera);
    return () => clearTimeout(t);
  }, [fase, evento?.narrar, total, recarregar]);

  const podeSortear =
    fase.tipo === 'parado' && !acabou && !emRevisao && !!evento && !evento.encerrado && !pendente && !temBingoNaTela && !abertura;

  const sortear = useCallback(async () => {
    if (sorteando.current || !podeSortear || !evento) return;
    sorteando.current = true;
    setAviso(null);
    try {
      const r = await fetch(`/api/eventos/${slug}/sortear`, { method: 'POST' });
      const corpo = await r.json().catch(() => ({}));
      if (r.status === 401) return irParaEntrar();
      if (!r.ok) {
        setAviso(corpo.erro ?? 'Não foi possível sortear. Tente de novo.');
        // O automático espera antes de tentar de novo, em vez de insistir a cada instante.
        setEsperarAte(Date.now() + (r.status === 409 ? 3000 : 15000));
        void recarregar();
        return;
      }
      const inicio = Date.now();
      revelada.current = `${evento.rodada}:${corpo.numero}`;
      somGiro(corpo.giroMs);
      setFase({
        tipo: 'girando',
        numero: corpo.numero,
        ate: inicio + corpo.giroMs,
        revelarAte: inicio + corpo.giroMs + corpo.historicoMs,
      });
      void recarregar();
    } catch {
      setAviso('Sem conexão com o servidor. Confira a rede e tente de novo.');
      setEsperarAte(Date.now() + 15000);
    } finally {
      sorteando.current = false;
    }
  }, [podeSortear, evento, slug, recarregar]);

  // Sugestão de revisão: gente demais com números sorteados sem marcar. Depois de "Seguir sem revisão", só volta a
  // aparecer se entrar alguém novo na lista.
  const atrasados = useMemo(() => dados?.atrasados ?? [], [dados]);
  const temAtrasadoNovo = atrasados.some((a) => !dispensados.has(a.id));
  const sugerirRevisao =
    !!evento &&
    !emRevisao &&
    liberadas.length > 0 &&
    atrasados.length >= evento.limiteRevisao &&
    temAtrasadoNovo &&
    fase.tipo === 'parado' &&
    !temBingoNaTela;

  // Sorteio automático: espera o intervalo a partir da chegada da última bola ao histórico (ou de quando voltou de uma
  // pausa). Fica parado durante a abertura, o BINGO na tela, a revisão e a sugestão de revisão.
  useEffect(() => {
    if (evento?.autoAtivo) setAutoDesde((d) => d ?? Date.now() + offset.current);
    else setAutoDesde(null);
  }, [evento?.autoAtivo]);
  const autoEsperando =
    !!evento?.autoAtivo && !emRevisao && !sugerirRevisao && !acabou && !evento.encerrado && !pendente && !abertura && !temBingoNaTela;
  const proximaAuto = autoEsperando
    ? Math.max(ultimaLiberada?.liberadaEm ?? 0, autoDesde ?? agoraServidor, retomadoEm) +
      (ultimaLiberada ? evento.autoIntervaloS * 1000 : 5000)
    : null;
  useEffect(() => {
    if (proximaAuto !== null && fase.tipo === 'parado' && Date.now() >= esperarAte && agoraServidor >= proximaAuto) void sortear();
  }, [proximaAuto, agoraServidor, fase.tipo, esperarAte, sortear]);

  // BINGO novo: fanfarra e aviso no telão.
  useEffect(() => {
    if (!dados) return;
    const chave = (id: string) => `${dados.evento.rodada}:${id}`;
    const ganhadores = dados.jogadores.filter((j) => j.ganhou);
    if (!vistos.current) {
      vistos.current = new Set(ganhadores.map((j) => chave(j.id)));
      return;
    }
    const novos = ganhadores.filter((j) => !vistos.current!.has(chave(j.id)));
    if (novos.length) {
      novos.forEach((j) => vistos.current!.add(chave(j.id)));
      setGanhadoresNovos((g) => [...g, ...novos.map((j) => j.id)]);
      somVitoria();
    }
  }, [dados]);

  const comecarSorteio = useCallback(() => {
    setAbertura(false);
    setRetomadoEm(Date.now() + offset.current);
  }, []);

  const dispensarBingo = useCallback(() => {
    setGanhadoresNovos([]);
    setRetomadoEm(Date.now() + offset.current);
  }, []);

  async function mudar(m: Partial<EstadoEvento['evento']>) {
    try {
      const r = await fetch(`/api/eventos/${slug}`, { method: 'PATCH', body: JSON.stringify(m) });
      const corpo = await r.json().catch(() => ({}));
      if (r.status === 401) irParaEntrar();
      void recarregar();
      return r.ok ? null : (corpo.erro ?? 'Não foi possível salvar. Tente de novo.');
    } catch {
      return 'Sem conexão com o servidor. Nada foi salvo.';
    }
  }

  async function acao(nomeAcao: string) {
    try {
      const r = await fetch(`/api/eventos/${slug}/acao`, { method: 'POST', body: JSON.stringify({ acao: nomeAcao }) });
      const corpo = await r.json().catch(() => ({}));
      if (r.status === 401) {
        irParaEntrar();
        return null;
      }
      if (!r.ok) {
        const erro = corpo.erro ?? 'Não deu certo. Tente de novo.';
        setAviso(erro);
        return erro;
      }
      void recarregar();
      return null;
    } catch {
      const erro = 'Sem conexão com o servidor. Nada mudou.';
      setAviso(erro);
      return erro;
    }
  }

  // Atalhos de teclado (o manipulador mais novo fica numa ref; o ouvinte é registrado uma vez).
  const tecla = useRef<(e: KeyboardEvent) => void>(() => {});
  tecla.current = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey || abertura) return;
    if (e.key === 'Escape') {
      if (temBingoNaTela) dispensarBingo();
      return;
    }
    if (e.repeat || controles || temBingoNaTela) return;
    const alvo = e.target as HTMLElement;
    if (alvo.closest('input, select, textarea')) return;
    const letra = e.key.toLowerCase();
    if (letra === 'r') {
      if (emRevisao) void acao('retomar');
      else if (liberadas.length > 0 && fase.tipo === 'parado') void acao('revisao');
      return;
    }
    if (alvo.closest('button, a, [role="switch"], [role="dialog"]')) return;
    if (e.code === 'Space' || e.code === 'Enter' || e.code === 'PageDown') {
      e.preventDefault();
      void sortear();
    } else if (letra === 'c') setControles(true);
  };
  useEffect(() => {
    const ouvir = (e: KeyboardEvent) => tecla.current(e);
    window.addEventListener('keydown', ouvir);
    return () => window.removeEventListener('keydown', ouvir);
  }, []);

  // Telão limpo: sem mexer no mouse, somem os botões e o cursor.
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined;
    const acordar = () => {
      setOcioso(false);
      clearTimeout(t);
      t = setTimeout(() => setOcioso(true), OCIOSO_MS);
    };
    acordar();
    const eventos = ['pointermove', 'pointerdown', 'keydown'] as const;
    eventos.forEach((n) => window.addEventListener(n, acordar));
    return () => {
      clearTimeout(t);
      eventos.forEach((n) => window.removeEventListener(n, acordar));
    };
  }, []);

  const numeroEmDestaque = fase.tipo === 'revelada' || fase.tipo === 'indo' ? fase.numero : null;
  // Bolas ainda no globo; a que está sendo sorteada só sai quando o giro termina.
  const noGloboLista = useMemo(() => {
    const fora = new Set(bolas.map((b) => b.numero));
    if (fase.tipo === 'girando') fora.delete(fase.numero);
    return Array.from({ length: total }, (_, i) => i + 1).filter((n) => !fora.has(n));
  }, [bolas, fase, total]);
  const noGlobo = noGloboLista.length;

  const vencedores = useMemo(
    () => ganhadoresNovos.map((id) => dados?.jogadores.find((j) => j.id === id)).filter((j) => j !== undefined),
    [ganhadoresNovos, dados],
  );
  const primeiro = vencedores[0];
  const decisiva = primeiro?.ganhouNaBola ? bolas.find((b) => b.ordem === primeiro.ganhouNaBola) : undefined;

  const escondido = `transition-opacity duration-500 ${ocioso ? 'pointer-events-none opacity-0' : ''}`;

  if (status === 404) {
    return (
      <main className="no-vermelho grid min-h-dvh place-items-center bg-azul p-6 text-center text-white">
        <div>
          <p className="text-2xl font-extrabold">Este evento não existe mais.</p>
          <Link href="/" className="botao botao-branco mt-6 px-6 py-3">
            Voltar ao início
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main
      className={`no-vermelho flex min-h-dvh flex-col bg-azul text-white lg:h-dvh lg:overflow-hidden ${ocioso ? 'cursor-none' : ''}`}
      onPointerDown={liberarAudio}
    >
      <Abertura quando="sempre" evento={nome} rotulo="Começar sorteio" aoComecar={comecarSorteio} />
      <div className="fita" />
      {semConexao && (
        <p role="status" className="bg-vermelho px-4 py-2 text-center font-bold">
          Sem conexão com o servidor. Tentando de novo…
        </p>
      )}
      <header className="flex flex-wrap items-center gap-x-6 gap-y-3 px-5 pt-4 sm:px-8">
        <Marca altura={28} selo />
        <div className="min-w-0">
          <p className="truncate text-[clamp(1.25rem,2.2vw,2.25rem)] leading-tight font-extrabold">{evento?.nome ?? nome}</p>
          <p className="text-[clamp(0.9rem,1.3vw,1.25rem)] text-white/85">Rodada {evento?.rodada ?? '–'}</p>
        </div>
        <nav className={`ml-auto flex flex-wrap gap-2 ${escondido}`} aria-label="Operação">
          <Link
            href={`/eventos/${slug}/central`}
            target="_blank"
            className="botao bg-white/15 px-4 py-2 text-sm hover:bg-white/25"
          >
            Central
          </Link>
          <button
            type="button"
            className="botao bg-white/15 px-4 py-2 text-sm hover:bg-white/25"
            onClick={() => acao('revisao')}
            disabled={emRevisao || !liberadas.length || fase.tipo !== 'parado'}
          >
            Revisão
          </button>
          <button
            ref={botaoControles}
            type="button"
            className="botao botao-branco px-4 py-2 text-sm"
            onClick={() => setControles(true)}
            aria-haspopup="dialog"
          >
            Controles
          </button>
        </nav>
      </header>

      <div className="grid min-h-0 flex-1 items-center gap-8 px-5 py-4 sm:px-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)_minmax(18rem,26rem)]">
        <div className="mx-auto w-[min(100%,78vw,48vh)]">
          {dados ? (
            <Globo numeros={noGloboLista} total={total} girando={fase.tipo === 'girando'} />
          ) : (
            <div className="aspect-square" />
          )}
          <p className="mt-3 text-center text-[clamp(0.9rem,1.3vw,1.3rem)] font-semibold text-white">
            {noGlobo === 1 ? 'Resta 1 bola' : `Restam ${noGlobo} bolas`}
          </p>
        </div>

        <div className="grid place-items-center text-center" aria-live="assertive">
          {numeroEmDestaque ? (
            <div key={numeroEmDestaque} className={fase.tipo === 'indo' ? 'ir-historico' : 'sair-bola'}>
              <Bola numero={numeroEmDestaque} total={total} tamanho="min(64vw,46vh)" />
              <span className="sr-only">
                Saiu {letraDo(numeroEmDestaque, total)} {numeroEmDestaque}
              </span>
            </div>
          ) : fase.tipo === 'girando' ? (
            <p className="text-[clamp(2rem,4.5vw,4.5rem)] font-black">Sorteando…</p>
          ) : ultimaLiberada ? (
            <div>
              <Bola numero={ultimaLiberada.numero} total={total} tamanho="min(56vw,40vh)" />
              <p className="mt-4 text-[clamp(1.1rem,2vw,2rem)] font-bold">
                {acabou
                  ? 'Todas as bolas saíram'
                  : proximaAuto !== null
                    ? `Próxima bola em ${relogio(proximaAuto - agoraServidor)}`
                    : `Última bola, a ${ultimaLiberada.ordem}ª`}
              </p>
            </div>
          ) : (
            <p className="max-w-md text-[clamp(1.6rem,3.4vw,3.4rem)] leading-tight font-black">
              {proximaAuto !== null ? `Primeira bola em ${relogio(proximaAuto - agoraServidor)}` : 'Tudo pronto para a primeira bola'}
            </p>
          )}
        </div>

        <section className="faixa p-4" aria-label="Painel">
          <PainelNumeros sorteados={sorteados} total={total} ultimo={ultimaLiberada?.numero} tom="vermelho" />
          <p className="mt-3 text-[clamp(0.9rem,1.2vw,1.2rem)] font-semibold text-white">
            {liberadas.length} de {total} bolas sorteadas
          </p>
        </section>
      </div>

      <section className="mx-5 rounded-[24px] bg-tinta/70 px-4 py-3 sm:mx-8" aria-label="Últimas bolas">
        <div className="flex min-h-20 items-center gap-3 overflow-hidden">
          {liberadas.length === 0 ? (
            <p className="text-lg text-white">As bolas sorteadas vão aparecendo aqui, da mais nova para a mais antiga.</p>
          ) : (
            [...liberadas]
              .reverse()
              .slice(0, 14)
              .map((b, i) => (
                <div key={b.numero} className={`${i === 0 ? 'chegar' : ''} flex flex-none flex-col items-center gap-1`}>
                  <Bola numero={b.numero} total={total} tamanho={i === 0 ? 'clamp(4.5rem,9vh,7rem)' : 'clamp(3.6rem,7vh,5.5rem)'} />
                  <span className="text-sm font-bold text-white">{b.ordem}ª</span>
                </div>
              ))
          )}
        </div>
      </section>

      <footer className="flex min-h-[5.5rem] flex-wrap items-center gap-4 px-5 py-4 sm:px-8">
        <button
          type="button"
          onClick={sortear}
          disabled={!podeSortear}
          className={`botao botao-vermelho px-10 py-4 text-2xl ${escondido}`}
        >
          {fase.tipo === 'girando' ? 'Girando…' : 'Sortear bola'}
        </button>
        {evento?.autoAtivo && (
          <button
            type="button"
            className={`botao bg-white/15 px-4 py-2.5 text-sm hover:bg-white/25 ${escondido}`}
            onClick={() => mudar({ autoAtivo: false })}
          >
            Parar sorteio automático
          </button>
        )}
        {evento?.encerrado && <p className="font-bold">Evento encerrado. Reabra nos controles (tecla C) para continuar.</p>}
        {aviso && (
          <p role="alert" className="rounded-[10px] bg-white px-3 py-2 text-sm font-bold text-vermelho-escuro">
            {aviso}
          </p>
        )}
      </footer>

      {sugerirRevisao && (
        <div
          role="alert"
          className="no-claro surgir fixed right-5 bottom-5 z-30 max-w-md rounded-[24px] bg-white p-5 text-tinta shadow-[0_12px_40px_-10px_rgb(0_0_0/0.6)]"
        >
          <p className="text-lg font-extrabold text-azul">Hora de uma revisão?</p>
          <p className="mt-1">
            {atrasados.length} pessoas têm números que já saíram e ainda não foram marcados. Os nomes estão na central.
            {evento?.autoAtivo && ' O sorteio automático está esperando.'}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className="botao botao-vermelho px-4 py-2.5 text-sm" onClick={() => acao('revisao')}>
              Fazer revisão
            </button>
            <button
              type="button"
              className="botao botao-rosa px-4 py-2.5 text-sm"
              onClick={() => setDispensados(new Set(atrasados.map((a) => a.id)))}
            >
              Seguir sem revisão
            </button>
          </div>
        </div>
      )}

      {emRevisao && evento && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-revisao"
          className="fixed inset-0 z-30 overflow-y-auto bg-azul text-white"
        >
          <div className="fita" />
          <div className="mx-auto grid max-w-[112rem] gap-10 px-8 py-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
            <div>
              <h2 id="titulo-revisao" className="text-[clamp(2.2rem,4.5vw,4.5rem)] leading-none font-extrabold">
                Revisão
              </h2>
              <p className="mt-3 text-[clamp(1.1rem,1.8vw,1.8rem)]">
                Confira sua cartela.{' '}
                {liberadas.length === 1 ? 'Saiu 1 bola nesta rodada.' : `Saíram ${liberadas.length} bolas nesta rodada.`}
              </p>
              <div className="mt-6">
                <PainelNumeros sorteados={sorteados} total={total} ultimo={ultimaLiberada?.numero} tom="azul" />
              </div>
            </div>
            <div>
              <h3 className="text-[clamp(1.2rem,1.6vw,1.6rem)] font-extrabold">Ordem do sorteio</h3>
              <ol className="mt-3 flex flex-wrap gap-2">
                {liberadas.map((b) => (
                  <li key={b.numero} className="flex flex-col items-center gap-0.5">
                    <Bola numero={b.numero} total={total} tamanho="clamp(3rem,5vh,4.2rem)" />
                    <span className="text-sm font-bold text-white">{b.ordem}ª</span>
                  </li>
                ))}
              </ol>
              <p className="mt-6 rounded-[24px] bg-white/10 p-4 text-lg font-semibold">
                {atrasados.length === 0
                  ? 'Todo mundo está com a cartela em dia.'
                  : atrasados.length === 1
                    ? '1 pessoa ainda tem números para marcar.'
                    : `${atrasados.length} pessoas ainda têm números para marcar.`}
              </p>
              <button
                type="button"
                autoFocus
                className={`botao botao-vermelho mt-6 px-8 py-4 text-xl ${escondido}`}
                onClick={() => acao('retomar')}
              >
                Retomar sorteio
              </button>
            </div>
          </div>
        </div>
      )}

      {temBingoNaTela && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="titulo-bingo"
          className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-vermelho p-6"
        >
          <Confete quantidade={160} />
          <div className="bingo-pulo relative grid items-center gap-10 lg:grid-cols-[minmax(0,auto)_minmax(0,24rem)]">
            <div className="text-center lg:text-left">
              <p id="titulo-bingo" className="text-[clamp(5rem,16vw,13rem)] leading-[0.85] font-black">
                BINGO!
              </p>
              <p className="mt-6 text-[clamp(1.6rem,4vw,3.4rem)] leading-tight font-black">
                {listaNomes(vencedores.map((v) => v.nome))}
              </p>
              {decisiva && (
                <p className="mt-3 text-[clamp(1.1rem,1.8vw,1.8rem)] font-bold">
                  Fechou com a {decisiva.ordem}ª bola, o {letraDo(decisiva.numero, total)}-{decisiva.numero}.
                </p>
              )}
              <div className="mt-10 flex flex-wrap justify-center gap-3 lg:justify-start">
                <Link href={`/eventos/${slug}/central`} target="_blank" className="botao botao-branco px-6 py-3">
                  Conferir na central
                </Link>
                <button
                  type="button"
                  autoFocus
                  className="botao bg-vermelho-escuro px-6 py-3 text-white hover:bg-tinta"
                  onClick={dispensarBingo}
                >
                  Voltar ao sorteio
                </button>
              </div>
            </div>
            {primeiro && (
              <div className="mx-auto w-[min(80vw,24rem,52vh)] -rotate-2 rounded-[24px] bg-white p-3 shadow-[0_30px_60px_-20px_rgb(0_0_0/0.6)]">
                <Cartela
                  numeros={primeiro.numeros}
                  marcados={new Set(primeiro.numeros.filter((n) => sorteados.has(n)))}
                  destaque={new Set(primeiro.grupo)}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {controles && evento && (
        <Controles
          evento={evento}
          temCartelas={(dados?.jogadores.length ?? 0) > 0}
          bolasNaRodada={bolas.length}
          aoMudar={mudar}
          aoAcao={acao}
          aoFechar={() => {
            setControles(false);
            botaoControles.current?.focus();
          }}
        />
      )}
    </main>
  );
}
