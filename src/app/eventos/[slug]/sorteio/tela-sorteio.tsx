'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Abertura } from '@/components/abertura';
import { Bola } from '@/components/bola';
import { Icone } from '@/components/icones';
import { IDA_MS, PalcoGlobo, type FasePalco } from '@/components/palco-globo';
import { liberarAudio, narrar, prepararSons, somDoGlobo, somPortinhola, somPouso, somQueda, somRevelar, somVitoria } from '@/components/sons';
import { useConsulta } from '@/components/use-consulta';
import { useTelaAcesa } from '@/components/use-tela-acesa';
import { letraDo } from '@/domain/bingo';
import { BATIDA_MS, nomeDaTecla, QUEDA_MS } from '@/domain/jogo';
import type { EstadoEvento } from '@/server/eventos';
import { AvisoRevisao, FestaBingo, Revisao } from './avisos-telao';
import { MenuTelao } from './menu-telao';

/** A fase na tela, quando ela termina (performance.now()) e quanto tempo a bola fica em destaque. */
type Cena = { fase: FasePalco; ate: number; destaqueMs: number };
const PARADO: Cena = { fase: { tipo: 'parado' }, ate: 0, destaqueMs: 0 };

/** Sem mexer no mouse por esse tempo, os botões do operador somem e o telão fica limpo. */
const OCIOSO_MS = 3000;

function relogio(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function irParaEntrar() {
  location.href = `/entrar?volta=${encodeURIComponent(location.pathname)}`;
}

export function TelaSorteio({ slug, nome }: { slug: string; nome: string }) {
  const { dados, status, semConexao, recarregar, meioDaConsulta } = useConsulta<EstadoEvento>(`/api/eventos/${slug}`, 1500);
  const [cena, setCena] = useState<Cena>(PARADO);
  const { fase } = cena;
  const [agora, setAgora] = useState(() => Date.now());
  const [aviso, setAviso] = useState<{ texto: string; erro: boolean } | null>(null);
  const [menu, setMenu] = useState(false);
  const [abertura, setAbertura] = useState(true);
  const [dispensados, setDispensados] = useState<ReadonlySet<string>>(new Set());
  const [ganhadoresNovos, setGanhadoresNovos] = useState<string[]>([]);
  const [festaImpressa, setFestaImpressa] = useState(false);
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
  const destino = useRef<HTMLDivElement>(null);

  useTelaAcesa(true);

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
  const impressa = evento?.modo === 'impressa';
  const bolas = useMemo(() => dados?.bolas ?? [], [dados]);
  const emCena = fase.tipo === 'girando' ? fase.sorteio.numero : fase.tipo === 'parado' ? null : fase.numero;
  // O que já está no histórico. A bola que ainda está na cena só entra quando pousa.
  const liberadas = useMemo(
    () => bolas.filter((b) => b.liberadaEm <= agoraServidor && b.numero !== emCena),
    [bolas, agoraServidor, emCena],
  );
  const ultima = liberadas.at(-1) ?? null;
  const pendente = bolas.find((b) => b.liberadaEm > agoraServidor) ?? null;
  const acabou = bolas.length >= total;
  const emRevisao = evento?.pausa === 'revisao';
  const temBingoNaTela = festaImpressa || (ganhadoresNovos.length > 0 && fase.tipo === 'parado');

  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), aviso.erro ? 8000 : 3500);
    return () => clearTimeout(t);
  }, [aviso]);

  // Rodada nova (daqui ou da central): para a animação da bola antiga e zera os avisos.
  useEffect(() => {
    if (!evento) return;
    if (rodadaVista.current !== null && rodadaVista.current !== evento.rodada) {
      setCena(PARADO);
      vistos.current = null;
      setGanhadoresNovos([]);
      setFestaImpressa(false);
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
      setFestaImpressa(false);
    }
    revisaoAntes.current = emRevisao;
  }, [emRevisao]);

  // Ao abrir a tela com uma bola ainda a caminho do histórico, mostra ela em destaque até lá (uma vez só).
  useEffect(() => {
    if (fase.tipo !== 'parado' || !pendente || sorteando.current || !evento) return;
    const chave = `${evento.rodada}:${pendente.numero}`;
    if (revelada.current === chave) return;
    revelada.current = chave;
    const falta = Math.max(0, pendente.liberadaEm - offset.current - Date.now());
    setCena({
      fase: { tipo: 'destaque', numero: pendente.numero, duranteMs: falta, doCopinho: false },
      ate: performance.now() + falta,
      destaqueMs: falta,
    });
  }, [pendente, fase.tipo, evento]);

  // Avança a cena: giro e queda → bola grande → voo para o histórico → parado.
  const narrarBolas = evento?.narrar ?? false;
  useEffect(() => {
    if (fase.tipo === 'parado') return;
    const falta = Math.max(0, cena.ate - performance.now());
    const timers = [
      setTimeout(() => {
        if (fase.tipo === 'girando') {
          const { numero } = fase.sorteio;
          const letra = letraDo(numero, total);
          somRevelar('BINGO'.indexOf(letra));
          if (narrarBolas) narrar(`${letra}... ${numero}`, 480);
          setCena({
            fase: { tipo: 'destaque', numero, duranteMs: cena.destaqueMs, doCopinho: true },
            ate: cena.ate + cena.destaqueMs,
            destaqueMs: cena.destaqueMs,
          });
        } else if (fase.tipo === 'destaque') {
          setCena({ fase: { tipo: 'indo', numero: fase.numero }, ate: performance.now() + IDA_MS, destaqueMs: 0 });
          void recarregar();
        } else {
          somPouso();
          setCena(PARADO);
        }
      }, falta),
    ];
    if (fase.tipo === 'girando') {
      timers.push(setTimeout(somPortinhola, Math.max(0, falta - QUEDA_MS)));
      timers.push(setTimeout(somQueda, Math.max(0, falta - QUEDA_MS + BATIDA_MS)));
    }
    return () => timers.forEach(clearTimeout);
  }, [cena, fase, narrarBolas, total, recarregar]);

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
        setAviso({ texto: corpo.erro ?? 'Não foi possível sortear. Tente de novo.', erro: true });
        // O automático espera antes de tentar de novo, em vez de insistir a cada instante.
        setEsperarAte(Date.now() + (r.status === 409 ? 3000 : 15000));
        void recarregar();
        return;
      }
      const inicio = performance.now();
      revelada.current = `${evento.rodada}:${corpo.numero}`;
      setCena({
        fase: { tipo: 'girando', sorteio: { numero: corpo.numero, inicio, giroMs: corpo.giroMs, velocidade: evento.velocidadeGiro } },
        ate: inicio + corpo.giroMs + QUEDA_MS,
        destaqueMs: corpo.historicoMs,
      });
      void recarregar();
    } catch {
      setAviso({ texto: 'Sem conexão com o servidor. Confira a rede e tente de novo.', erro: true });
      setEsperarAte(Date.now() + 15000);
    } finally {
      sorteando.current = false;
    }
  }, [podeSortear, evento, slug, recarregar]);

  // Sugestão de revisão: gente demais com números sorteados sem marcar. Depois de "Seguir", só volta a aparecer se
  // entrar alguém novo na lista.
  const atrasados = useMemo(() => dados?.atrasados ?? [], [dados]);
  const sugerirRevisao =
    !!evento &&
    evento.revisaoAtiva &&
    !impressa &&
    !evento.encerrado &&
    !emRevisao &&
    liberadas.length > 0 &&
    atrasados.length >= evento.limiteRevisao &&
    atrasados.some((a) => !dispensados.has(a.id)) &&
    fase.tipo === 'parado' &&
    !temBingoNaTela;

  // Sorteio automático: espera o intervalo a partir da chegada da última bola ao histórico (ou de quando voltou de uma
  // pausa). Fica parado durante a abertura, o BINGO na tela, a revisão e a sugestão de revisão.
  useEffect(() => {
    if (evento?.autoAtivo) setAutoDesde((d) => d ?? Date.now() + offset.current);
    else setAutoDesde(null);
  }, [evento?.autoAtivo]);
  const autoEsperando =
    !!evento?.autoAtivo &&
    !emRevisao &&
    !sugerirRevisao &&
    !acabou &&
    !evento.encerrado &&
    !pendente &&
    !abertura &&
    !temBingoNaTela &&
    fase.tipo === 'parado';
  const proximaAuto = autoEsperando
    ? Math.max(ultima?.liberadaEm ?? 0, autoDesde ?? agoraServidor, retomadoEm) + (ultima ? evento.autoIntervaloS * 1000 : 5000)
    : null;
  useEffect(() => {
    if (proximaAuto !== null && Date.now() >= esperarAte && agoraServidor >= proximaAuto) void sortear();
  }, [proximaAuto, agoraServidor, esperarAte, sortear]);

  // BINGO novo: espera a bola pousar no histórico e então faz a festa.
  const faseTipo = fase.tipo;
  useEffect(() => {
    if (!dados) return;
    const chave = (id: string) => `${dados.evento.rodada}:${id}`;
    const ganhadores = dados.jogadores.filter((j) => j.ganhou);
    if (!vistos.current) {
      vistos.current = new Set(ganhadores.map((j) => chave(j.id)));
      return;
    }
    if (faseTipo !== 'parado') return;
    const novos = ganhadores.filter((j) => !vistos.current!.has(chave(j.id)));
    if (novos.length) {
      novos.forEach((j) => vistos.current!.add(chave(j.id)));
      setGanhadoresNovos((g) => [...g, ...novos.map((j) => j.id)]);
      somVitoria();
    }
  }, [dados, faseTipo]);

  const comecarSorteio = useCallback(() => {
    prepararSons('globo');
    setAbertura(false);
    setRetomadoEm(Date.now() + offset.current);
  }, []);

  /** Muda o evento no servidor. Retorna a mensagem de erro, ou null. */
  const enviar = useCallback(
    async (url: string, metodo: 'PATCH' | 'POST', corpo: object) => {
      let erro: string | null = null;
      try {
        const r = await fetch(url, { method: metodo, body: JSON.stringify(corpo) });
        const resposta = await r.json().catch(() => ({}));
        if (r.status === 401) irParaEntrar();
        else if (!r.ok) erro = resposta.erro ?? 'Não deu certo. Tente de novo.';
        await recarregar();
      } catch {
        erro = 'Sem conexão com o servidor. Nada mudou.';
      }
      if (erro) setAviso({ texto: erro, erro: true });
      return erro;
    },
    [recarregar],
  );
  const acao = useCallback((nomeAcao: string) => enviar(`/api/eventos/${slug}/acao`, 'POST', { acao: nomeAcao }), [enviar, slug]);

  async function alternarAuto() {
    if (!evento || evento.encerrado) return;
    const ligar = !evento.autoAtivo;
    if (await enviar(`/api/eventos/${slug}`, 'PATCH', { autoAtivo: ligar })) return;
    const tecla = nomeDaTecla(evento.teclaAuto);
    setAviso({
      texto: ligar
        ? `Automático ligado: uma bola a cada ${evento.autoIntervaloS / 60} min. ${tecla} pausa.`
        : `Automático pausado. ${tecla} liga de novo.`,
      erro: false,
    });
  }

  const fecharBingo = useCallback(() => {
    setGanhadoresNovos([]);
    setRetomadoEm(Date.now() + offset.current);
    // Com cartelas impressas, a festa vem de dentro da conferência: volta direto para o sorteio.
    if (festaImpressa) void acao('retomar');
  }, [festaImpressa, acao]);

  const podeConferir = !!evento && !emRevisao && liberadas.length > 0 && fase.tipo === 'parado';

  // Atalhos de teclado (o manipulador mais novo fica numa ref; o ouvinte é registrado uma vez).
  const tecla = useRef<(e: KeyboardEvent) => void>(() => {});
  tecla.current = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || abertura || menu || temBingoNaTela || !evento) return;
    const alvo = e.target instanceof Element ? e.target : document.body;
    if (alvo.closest('input, select, textarea')) return;
    if (e.code === 'KeyR') {
      if (emRevisao) void acao('retomar');
      else if (podeConferir) void acao('revisao');
      return;
    }
    // Espaço e Enter num botão com foco acionam o botão, não o sorteio.
    if ((e.code === 'Space' || e.code === 'Enter') && alvo.closest('button, a')) return;
    if (e.code === evento.teclaAuto) {
      e.preventDefault();
      void alternarAuto();
    } else if (e.code === evento.teclaSortear || e.code === 'PageDown') {
      // Page Down é o "avançar" dos passadores de slides: sempre sorteia também.
      e.preventDefault();
      void sortear();
    }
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
    const eventos = ['pointermove', 'pointerdown'] as const;
    eventos.forEach((n) => window.addEventListener(n, acordar));
    return () => {
      clearTimeout(t);
      eventos.forEach((n) => window.removeEventListener(n, acordar));
    };
  }, []);

  // Bolas ainda no globo. A que está sendo sorteada continua nele até o globo soltar.
  const noGlobo = useMemo(() => {
    const fora = new Set(bolas.map((b) => b.numero));
    if (fase.tipo === 'girando') fora.delete(fase.sorteio.numero);
    else if (fase.tipo !== 'parado') fora.add(fase.numero);
    return Array.from({ length: total }, (_, i) => i + 1).filter((n) => !fora.has(n));
  }, [bolas, fase, total]);

  const vencedores = useMemo(
    () => ganhadoresNovos.map((id) => dados?.jogadores.find((j) => j.id === id)).filter((j) => j !== undefined),
    [ganhadoresNovos, dados],
  );

  const limpo = ocioso && !menu;
  const escondido = `transition-opacity duration-500 ${limpo ? 'pointer-events-none opacity-0' : ''}`;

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
      className={`no-vermelho flex h-dvh flex-col overflow-hidden bg-azul text-white ${limpo ? 'cursor-none' : ''}`}
      onPointerDown={liberarAudio}
    >
      <Abertura quando="sempre" evento={nome} rotulo="Começar sorteio" aoComecar={comecarSorteio} />
      <div className="fita flex-none" />
      {semConexao && (
        <p role="status" className="bg-vermelho px-4 py-2 text-center font-bold">
          Sem conexão com o servidor. Tentando de novo…
        </p>
      )}

      <div className="relative min-h-0 flex-1 px-[2vw] pt-2">
        {dados && <PalcoGlobo numeros={noGlobo} total={total} fase={fase} destino={destino} aoGirar={somDoGlobo} />}

        {evento?.encerrado && fase.tipo === 'parado' && (
          <p className="absolute top-1/2 left-[4vw] max-w-[18vw] -translate-y-1/2 text-[clamp(1.4rem,2.6vw,3.2rem)] leading-tight font-black">
            Bingo encerrado
          </p>
        )}

        {evento && (
          <div className={`absolute top-4 right-5 z-20 ${escondido}`}>
            <MenuTelao
              evento={evento}
              aberto={menu}
              aoAbrir={setMenu}
              podeConferir={podeConferir}
              aoConferir={() => void acao('revisao')}
              aoAlternarAuto={() => void alternarAuto()}
              aoAcao={acao}
            />
          </div>
        )}

        <div className="absolute right-5 bottom-4 z-10 flex flex-col items-end gap-3">
          {aviso && (
            <p
              role={aviso.erro ? 'alert' : 'status'}
              className={`surgir max-w-md rounded-[14px] bg-white px-4 py-3 font-bold ${aviso.erro ? 'text-vermelho-escuro' : 'text-azul'}`}
            >
              {aviso.texto}
            </p>
          )}
          {sugerirRevisao ? (
            <AvisoRevisao
              quantos={atrasados.length}
              esperando={evento?.autoAtivo ?? false}
              aoRevisar={() => void acao('revisao')}
              aoSeguir={() => setDispensados(new Set(atrasados.map((a) => a.id)))}
            />
          ) : (
            evento &&
            !evento.encerrado && (
              <div className={`flex flex-col items-end gap-2 ${escondido}`}>
                {impressa && podeConferir && (
                  <button type="button" className="botao botao-vidro px-5 py-2.5" onClick={() => void acao('revisao')}>
                    Gritaram BINGO
                  </button>
                )}
                <button type="button" onClick={sortear} disabled={!podeSortear} className="botao botao-vermelho px-8 py-4 text-xl">
                  {acabou ? 'Todas as bolas saíram' : 'Sortear bola'}
                </button>
                {!acabou && <p className="text-sm font-semibold text-white/85">ou aperte {nomeDaTecla(evento.teclaSortear)}</p>}
              </div>
            )
          )}
        </div>
      </div>

      <section className="historico" aria-label="Bolas que já saíram, da mais nova para a mais antiga">
        <div className="historico-trilho">
          <div ref={destino} className="historico-vaga" aria-hidden />
          {liberadas.length === 0 && fase.tipo !== 'indo' ? (
            <p className="grid min-h-(--vaga) items-center text-[clamp(1rem,1.5vw,1.6rem)] font-semibold text-white/85">
              As bolas que saírem ficam aqui.
            </p>
          ) : (
            <ol
              className="historico-lista"
              data-abrindo={fase.tipo === 'indo'}
              style={{ '--ida': `${IDA_MS}ms` } as React.CSSProperties}
            >
              {[...liberadas]
                .reverse()
                .slice(0, 30)
                .map((b, i) => (
                  <li key={b.numero} data-ultima={i === 0 && fase.tipo !== 'indo'}>
                    <Bola numero={b.numero} total={total} tamanho="var(--vaga)" />
                  </li>
                ))}
            </ol>
          )}
        </div>
        <p className="flex-none text-right leading-tight">
          <span className="block text-[clamp(1.6rem,4.4vh,3.4rem)] font-black tabular-nums">
            {liberadas.length}
            <span className="text-[0.55em] font-bold text-white/80"> de {total}</span>
          </span>
          {evento?.autoAtivo && !evento.encerrado && (
            <span className="inline-flex items-center gap-1.5 text-[clamp(0.85rem,1.8vh,1.3rem)] font-bold tabular-nums">
              <Icone nome="relogio" className="size-[1.1em]" />
              {proximaAuto !== null ? relogio(Math.max(proximaAuto, esperarAte + offset.current) - agoraServidor) : 'esperando'}
            </span>
          )}
        </p>
      </section>

      {emRevisao && evento && !festaImpressa && (
        <Revisao
          impressa={impressa}
          bolas={liberadas}
          total={total}
          atrasados={atrasados.length}
          padroes={evento.padroes}
          aoContinuar={() => void acao('retomar')}
          aoBingo={() => {
            setFestaImpressa(true);
            somVitoria();
          }}
        />
      )}

      {temBingoNaTela && (
        <FestaBingo
          vencedores={vencedores}
          bolas={liberadas}
          total={total}
          aoVoltar={fecharBingo}
          aoNovaRodada={() => void acao('nova-rodada')}
        />
      )}
    </main>
  );
}
