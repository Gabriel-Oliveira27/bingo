'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Abertura } from '@/components/abertura';
import { Bola } from '@/components/bola';
import { EscolhaDesempate, PalcoDesempate } from '@/components/desempate/tela-desempate';
import { Icone } from '@/components/icones';
import { NovaRodada } from '@/components/nova-rodada';
import { IDA_MS, PalcoGlobo, type FasePalco } from '@/components/palco-globo';
import { liberarAudio, narrar, prepararSons, somDoGlobo, somPortinhola, somPouso, somQueda, somRevelar, somVitoria } from '@/components/sons';
import { useConsulta } from '@/components/use-consulta';
import { useTelaAcesa } from '@/components/use-tela-acesa';
import { letraDo } from '@/domain/bingo';
import { COMO_GANHOU, type Jogo, reveladoDepoisDe } from '@/domain/desempate';
import { BATIDA_MS, nomeDaTecla, QUEDA_MS, type Velocidade } from '@/domain/jogo';
import { esperaDesempate, type Premio, PREMIOS } from '@/domain/premios';
import type { EstadoEvento } from '@/server/eventos';
import type { Encenacao } from '@/server/rodada';
import { AvisoRevisao, FestaBingo, Revisao } from './avisos-telao';
import { MenuTelao } from './menu-telao';

/**
 * A fase na tela, quando ela termina (performance.now()), quanto tempo a bola fica em destaque e se esta janela é a que
 * toca os sons dela.
 */
type Cena = { fase: FasePalco; ate: number; destaqueMs: number; comSom: boolean };
const PARADO: Cena = { fase: { tipo: 'parado' }, ate: 0, destaqueMs: 0, comSom: false };
/** O giro mais curto que ainda se lê como um sorteio, para quem pegou a bola já a caminho. */
const GIRO_MINIMO_MS = 1200;
const DESTAQUE_MINIMO_MS = 500;

/**
 * Um prêmio que acabou de sair: o id da cartela ou, com cartelas impressas, o nome digitado na conferência e, se houve
 * empate, com quem e em que brincadeira foi decidido.
 */
type Festa = { premio: Premio; id?: string; nome?: string; empatados?: string[]; jogo?: Jogo };

/** Um desempate em cena: o resultado que veio do servidor e quando começou, em performance.now(). */
type EmCena = { dados: Encenacao; inicio: number; comSom: boolean; acabou: boolean };
/** Até aqui, o desempate foi pedido por esta janela agora mesmo: começa do zero. Depois, entra no meio do que já corre. */
const RECEM_PEDIDO_MS = 1500;

/** Sem mexer no mouse por esse tempo, os botões do operador somem e o telão fica limpo. */
const OCIOSO_MS = 3000;

function relogio(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

const CHAVE_SOM = 'bingo-som-da-bola';

/** Com o telão aberto em duas janelas do mesmo computador, só a primeira que mostra a bola toca e narra. */
function assumirSom(bola: string) {
  try {
    if (localStorage.getItem(CHAVE_SOM) === bola) return false;
    localStorage.setItem(CHAVE_SOM, bola);
  } catch {}
  return true;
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
  /** Comemorações na fila: uma bola pode dar mais de um prêmio, e cada um tem a sua vez. */
  const [festas, setFestas] = useState<Festa[]>([]);
  const [emCenaEmpate, setEmCenaEmpate] = useState<EmCena | null>(null);
  /** Com cartelas impressas, quem a conferência disse que empatou, esperando a escolha da brincadeira. */
  const [empateNoPapel, setEmpateNoPapel] = useState<{ premio: Premio; nomes: string[] } | null>(null);
  const [pedindoRodada, setPedindoRodada] = useState(false);
  const [autoDesde, setAutoDesde] = useState<number | null>(null);
  const [retomadoEm, setRetomadoEm] = useState(0);
  const [esperarAte, setEsperarAte] = useState(0);
  const [ocioso, setOcioso] = useState(false);
  /** Com o que estão segurando o sorteio (a tecla ou 'botao'), até ele começar: o globo pega embalo. */
  const [embalo, setEmbalo] = useState<string | null>(null);
  /** A última bola que já passou pela cena nesta janela. */
  const [mostrada, setMostrada] = useState<string | null>(null);
  const [visivel, setVisivel] = useState(true);
  const vistos = useRef<Set<string> | null>(null);
  const desempatesVistos = useRef(new Set<number>());
  const sorteando = useRef(false);
  const offset = useRef(0);
  const segurando = useRef<string | null>(null);
  const botaoSortear = useRef<HTMLButtonElement>(null);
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
  const rodada = evento?.rodada;
  const chaveDaBola = useCallback((numero: number) => `${slug}:${rodada}:${numero}`, [slug, rodada]);
  // O que já está no histórico. A bola que ainda está na cena só entra quando pousa.
  const liberadas = useMemo(
    () => bolas.filter((b) => b.numero !== emCena && (b.liberadaEm <= agoraServidor || chaveDaBola(b.numero) === mostrada)),
    [bolas, agoraServidor, emCena, chaveDaBola, mostrada],
  );
  const ultima = liberadas.at(-1) ?? null;
  const pendente = bolas.find((b) => b.liberadaEm > agoraServidor) ?? null;
  /** Já sorteada no servidor, mas ainda sem passar pela cena: continua dentro do globo. */
  const porMostrar = pendente && chaveDaBola(pendente.numero) !== mostrada ? pendente : null;
  const acabou = bolas.length >= total;
  const emRevisao = evento?.pausa === 'revisao';
  const temBingoNaTela = festas.length > 0 && fase.tipo === 'parado';
  /** Os prêmios que já saíram: apurados pelo servidor ou, com cartelas impressas, confirmados na conferência. */
  const saidos = useMemo(
    () =>
      impressa
        ? PREMIOS.filter((p) => dados?.noPapel.some((x) => x.premio === p))
        : (dados?.premios ?? []).filter((p) => p.bola !== null).map((p) => p.premio),
    [impressa, dados],
  );
  /** O empate que espera a escolha da brincadeira. O sorteio não anda enquanto ele não se resolve. */
  const empate = useMemo(() => {
    if (!dados || dados.evento.encerrado || dados.evento.modo === 'impressa') return empateNoPapel;
    const p = dados.premios.find(esperaDesempate);
    const nomeDe = new Map(dados.jogadores.map((j) => [j.id, j.nome]));
    return p ? { premio: p.premio, nomes: p.empatados.map((id) => nomeDe.get(id) ?? '') } : null;
  }, [dados, empateNoPapel]);
  const desempatando = empate !== null || emCenaEmpate !== null;
  const porSair = evento?.regras.premios.filter((p) => !saidos.includes(p)) ?? [];
  const rodadaDecidida = !!evento && porSair.length === 0;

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
      setFestas([]);
      setEmCenaEmpate(null);
      setEmpateNoPapel(null);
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

  /** O globo gira, solta a bola e ela fica em destaque. */
  const girarESoltar = useCallback(
    (numero: number, giroMs: number, destaqueMs: number, velocidade: Velocidade, comSom: boolean) => {
      const inicio = performance.now();
      setMostrada(chaveDaBola(numero));
      setCena({
        fase: { tipo: 'girando', sorteio: { numero, inicio, giroMs, velocidade } },
        ate: inicio + giroMs + QUEDA_MS,
        destaqueMs,
        comSom,
      });
    },
    [chaveDaBola],
  );

  // Uma bola que esta janela não pediu: sorteada em outro telão, ou a página foi recarregada no meio. O globo gira pelo
  // tempo que sobra, para terminar junto com o outro; bola nenhuma aparece sem giro. Se o giro já passou, só destaca.
  useEffect(() => {
    if (fase.tipo !== 'parado' || !porMostrar || sorteando.current || !evento) return;
    const { numero, liberadaEm } = porMostrar;
    const comSom = !abertura && assumirSom(chaveDaBola(numero));
    const falta = Math.max(0, liberadaEm - offset.current - Date.now());
    if (falta > evento.tempoHistoricoMs) {
      const giroMs = Math.max(GIRO_MINIMO_MS, falta - QUEDA_MS - evento.tempoHistoricoMs);
      girarESoltar(numero, giroMs, Math.max(DESTAQUE_MINIMO_MS, falta - QUEDA_MS - giroMs), evento.velocidadeGiro, comSom);
      return;
    }
    setMostrada(chaveDaBola(numero));
    setCena({
      fase: { tipo: 'destaque', numero, duranteMs: falta, doCopinho: false },
      ate: performance.now() + falta,
      destaqueMs: falta,
      comSom,
    });
  }, [porMostrar, fase.tipo, evento, abertura, chaveDaBola, girarESoltar]);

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
          if (cena.comSom) somRevelar('BINGO'.indexOf(letra));
          if (cena.comSom && narrarBolas) narrar(`${letra}... ${numero}`, 480);
          setCena({
            ...cena,
            fase: { tipo: 'destaque', numero, duranteMs: cena.destaqueMs, doCopinho: true },
            ate: cena.ate + cena.destaqueMs,
          });
        } else if (fase.tipo === 'destaque') {
          setCena({ ...cena, fase: { tipo: 'indo', numero: fase.numero }, ate: performance.now() + IDA_MS });
          void recarregar();
        } else {
          if (cena.comSom) somPouso();
          setCena(PARADO);
        }
      }, falta),
    ];
    if (fase.tipo === 'girando' && cena.comSom) {
      timers.push(setTimeout(somPortinhola, Math.max(0, falta - QUEDA_MS)));
      timers.push(setTimeout(somQueda, Math.max(0, falta - QUEDA_MS + BATIDA_MS)));
    }
    return () => timers.forEach(clearTimeout);
  }, [cena, fase, narrarBolas, total, recarregar]);

  const podeSortear =
    fase.tipo === 'parado' &&
    !acabou &&
    !emRevisao &&
    !!evento &&
    !evento.encerrado &&
    !pendente &&
    !temBingoNaTela &&
    !desempatando &&
    !pedindoRodada &&
    !abertura;

  const sortear = useCallback(async (automatico = false) => {
    if (sorteando.current || !podeSortear || !evento) return;
    sorteando.current = true;
    setAviso(null);
    try {
      const r = await fetch(`/api/eventos/${slug}/sortear`, { method: 'POST', body: JSON.stringify({ automatico }) });
      const corpo = await r.json().catch(() => ({}));
      if (r.status === 401) return irParaEntrar();
      if (!r.ok) {
        // O automático que chegou tarde (desligaram, ou outro telão sorteou antes) não tem o que avisar.
        if (!automatico || r.status !== 409)
          setAviso({ texto: corpo.erro ?? 'Não foi possível sortear. Tente de novo.', erro: true });
        // O automático espera antes de tentar de novo, em vez de insistir a cada instante.
        setEsperarAte(Date.now() + (r.status === 409 ? 3000 : 15000));
        void recarregar();
        return;
      }
      girarESoltar(corpo.numero, corpo.giroMs, corpo.historicoMs, evento.velocidadeGiro, assumirSom(chaveDaBola(corpo.numero)));
      void recarregar();
    } catch {
      setAviso({ texto: 'Sem conexão com o servidor. Confira a rede e tente de novo.', erro: true });
      setEsperarAte(Date.now() + 15000);
    } finally {
      sorteando.current = false;
      setEmbalo(null);
    }
  }, [podeSortear, evento, slug, recarregar, girarESoltar, chaveDaBola]);

  /*
   * Segurar a tecla (ou o botão) faz o globo girar cada vez mais rápido; soltar sorteia. Um toque rápido é o mesmo que
   * soltar logo. Enquanto o servidor não responde, o globo continua no embalo.
   */
  const segurar = (com: string) => {
    if (!podeSortear || sorteando.current || segurando.current) return;
    segurando.current = com;
    setEmbalo(com);
  };
  const soltar = () => {
    segurando.current = null;
    void sortear();
  };
  /** Desiste sem sortear: o globo volta ao giro lento. */
  const desistir = useCallback(() => {
    segurando.current = null;
    if (!sorteando.current) setEmbalo(null);
  }, []);
  // Algo entrou na frente (revisão, BINGO, menu, outro telão sorteou): soltar a tecla já não sorteia.
  useEffect(() => {
    if (embalo && (!podeSortear || menu)) desistir();
  }, [embalo, podeSortear, menu, desistir]);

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
    !desempatando &&
    !temBingoNaTela;

  // Sorteio automático: espera o intervalo a partir da chegada da última bola ao histórico (ou de quando voltou de uma
  // pausa). Fica parado durante a abertura, o BINGO na tela, o desempate, a revisão e a sugestão de revisão, a pergunta da
  // nova rodada, depois que todos os prêmios saíram, e também com o telão escondido: ninguém veria a bola sair, e escondido
  // ele não fica sabendo se desligaram o automático pela central.
  useEffect(() => {
    if (evento?.autoAtivo) setAutoDesde((d) => d ?? Date.now() + offset.current);
    else setAutoDesde(null);
  }, [evento?.autoAtivo]);
  const autoEsperando =
    !!evento?.autoAtivo &&
    visivel &&
    !embalo &&
    !emRevisao &&
    !sugerirRevisao &&
    !acabou &&
    !rodadaDecidida &&
    !evento.encerrado &&
    !pendente &&
    !abertura &&
    !temBingoNaTela &&
    !desempatando &&
    !pedindoRodada &&
    fase.tipo === 'parado';
  const proximaAuto = autoEsperando
    ? Math.max(ultima?.liberadaEm ?? 0, autoDesde ?? agoraServidor, retomadoEm) + (ultima ? evento.autoIntervaloS * 1000 : 5000)
    : null;
  useEffect(() => {
    if (proximaAuto !== null && Date.now() >= esperarAte && agoraServidor >= proximaAuto) void sortear(true);
  }, [proximaAuto, agoraServidor, esperarAte, sortear]);

  // Voltou a aparecer: conta o intervalo do zero, já com o que mudou enquanto estava escondido. Quem segurava a tecla
  // quando a janela perdeu o foco não tem como soltar nela.
  useEffect(() => {
    const aoMudar = () => {
      const aparece = document.visibilityState === 'visible';
      setVisivel(aparece);
      if (aparece) setRetomadoEm(Date.now() + offset.current);
      else desistir();
    };
    aoMudar();
    document.addEventListener('visibilitychange', aoMudar);
    window.addEventListener('blur', desistir);
    return () => {
      document.removeEventListener('visibilitychange', aoMudar);
      window.removeEventListener('blur', desistir);
    };
  }, [desistir]);

  /** Põe em cena um desempate já sorteado: do começo, se acabou de ser pedido, ou no meio, se outro telão começou antes. */
  const encenar = useCallback(
    (d: Encenacao) => {
      if (desempatesVistos.current.has(d.id)) return;
      desempatesVistos.current.add(d.id);
      const passou = Date.now() + offset.current - d.comecouEm;
      const inicio = performance.now() - (passou < RECEM_PEDIDO_MS ? 0 : passou);
      setEmCenaEmpate({ dados: d, inicio, comSom: !abertura && assumirSom(`${slug}:desempate:${d.id}`), acabou: false });
    },
    [abertura, slug],
  );
  const faseTipo = fase.tipo;
  // Um desempate que outro telão pediu, ou que já corria quando esta página foi recarregada.
  const rodando = dados?.desempate ?? null;
  useEffect(() => {
    if (rodando && faseTipo === 'parado' && !abertura) encenar(rodando);
  }, [rodando, faseTipo, abertura, encenar]);

  async function desempatar(jogo: Jogo): Promise<string | null> {
    if (!empate) return null;
    try {
      const r = await fetch(`/api/eventos/${slug}/desempate`, {
        method: 'POST',
        body: JSON.stringify({ premio: empate.premio, jogo, nomes: impressa ? empate.nomes : undefined }),
      });
      const corpo = await r.json().catch(() => ({}));
      if (r.status === 401) irParaEntrar();
      if (!r.ok) {
        void recarregar();
        return corpo.erro ?? 'Não deu certo. Tente de novo.';
      }
      encenar(corpo as Encenacao);
      return null;
    } catch {
      return 'Sem conexão com o servidor. Confira a rede e tente de novo.';
    }
  }

  /** A brincadeira acabou: com cartelas impressas a festa sai daqui; nas outras, do próximo estado do servidor. */
  const acabouDesempate = useCallback(() => {
    setEmCenaEmpate((e) => e && { ...e, acabou: true });
    void recarregar();
  }, [recarregar]);
  useEffect(() => {
    if (!emCenaEmpate?.acabou || !dados) return;
    const { premio, jogo, ganhador, participantes, comecouEm } = emCenaEmpate.dados;
    // O último quadro fica na tela até chegar um estado de depois da revelação, para o empate não reaparecer no meio.
    if (dados.agora < comecouEm + reveladoDepoisDe(jogo)) {
      const t = setTimeout(() => void recarregar(), 300);
      return () => clearTimeout(t);
    }
    setEmCenaEmpate(null);
    setEmpateNoPapel(null);
    if (dados.evento.modo !== 'impressa') return;
    setFestas([
      {
        premio,
        jogo,
        nome: participantes.find((p) => p.id === ganhador)?.nome,
        empatados: participantes.filter((p) => p.id !== ganhador).map((p) => p.nome),
      },
    ]);
    somVitoria();
  }, [emCenaEmpate, dados, recarregar]);

  // Prêmio novo: espera a bola pousar no histórico, ou o desempate acabar, e então faz a festa.
  const encenando = emCenaEmpate !== null && !emCenaEmpate.acabou;
  useEffect(() => {
    if (!dados) return;
    const chave = (premio: Premio, id: string) => `${dados.evento.rodada}:${premio}:${id}`;
    if (!vistos.current) {
      vistos.current = new Set(dados.premios.flatMap((p) => (p.ganhador ? [chave(p.premio, p.ganhador)] : [])));
      return;
    }
    if (faseTipo !== 'parado' || encenando) return;
    const novas = dados.premios.flatMap(({ premio, ganhador }): Festa[] => {
      if (!ganhador || vistos.current!.has(chave(premio, ganhador))) return [];
      vistos.current!.add(chave(premio, ganhador));
      return [{ premio, id: ganhador }];
    });
    if (novas.length) {
      setFestas((f) => [...f, ...novas]);
      somVitoria();
    }
  }, [dados, faseTipo, encenando]);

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
  const novaRodada = useCallback((atual: number) => enviar(`/api/eventos/${slug}/acao`, 'POST', { acao: 'nova-rodada', rodada: atual }), [enviar, slug]);
  const fecharPergunta = useCallback(() => {
    setPedindoRodada(false);
    setRetomadoEm(Date.now() + offset.current);
  }, []);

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

  const maisFestas = festas.length > 1;
  const fecharBingo = useCallback(() => {
    setFestas((f) => f.slice(1));
    if (maisFestas) return somVitoria();
    setRetomadoEm(Date.now() + offset.current);
    // Com cartelas impressas, a festa vem de dentro da conferência: volta direto para o sorteio.
    if (impressa) void acao('retomar');
  }, [maisFestas, impressa, acao]);

  const podeConferir = !!evento && !emRevisao && liberadas.length > 0 && fase.tipo === 'parado';

  // Atalhos de teclado (o manipulador mais novo fica numa ref; o ouvinte é registrado uma vez).
  const tecla = useRef<(e: KeyboardEvent) => void>(() => {});
  tecla.current = (e: KeyboardEvent) => {
    if (e.type === 'keyup' || e.code === segurando.current) {
      if (e.code !== segurando.current) return;
      e.preventDefault();
      if (e.type === 'keyup') soltar();
      return;
    }
    const alvo = e.target instanceof Element ? e.target : document.body;
    if (alvo.closest('input, select, textarea')) return;
    if (e.repeat) {
      // Quem segurava a tecla quando o BINGO abriu não pode fechar a festa sem querer, pelo botão que ganhou o foco.
      if (e.code === 'Space' || e.code === 'Enter') e.preventDefault();
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey || abertura || menu || temBingoNaTela || pedindoRodada || !evento) return;
    // No desempate, as teclas são da brincadeira. Na revisão dá para voltar ao sorteio, e ele reaparece.
    if (desempatando && !(emRevisao && !impressa && !emCenaEmpate)) return;
    if (e.code === 'KeyR') {
      if (emRevisao) void acao('retomar');
      else if (podeConferir) void acao('revisao');
      return;
    }
    // Espaço e Enter num botão com foco acionam o botão, não o sorteio. No próprio botão de sortear, dá no mesmo: a tecla
    // segue para poder segurar mesmo depois de um clique nele.
    const controle = alvo.closest('button, a');
    if ((e.code === 'Space' || e.code === 'Enter') && controle && controle !== botaoSortear.current) return;
    if (e.code === evento.teclaAuto) {
      e.preventDefault();
      void alternarAuto();
    } else if (e.code === evento.teclaSortear) {
      e.preventDefault();
      segurar(e.code);
    } else if (e.code === 'PageDown') {
      // É o "avançar" dos passadores de slides: sempre sorteia também, e na hora (nem todos avisam quando soltam).
      e.preventDefault();
      void sortear();
    }
  };
  useEffect(() => {
    const ouvir = (e: KeyboardEvent) => tecla.current(e);
    window.addEventListener('keydown', ouvir);
    window.addEventListener('keyup', ouvir);
    return () => {
      window.removeEventListener('keydown', ouvir);
      window.removeEventListener('keyup', ouvir);
    };
  }, []);

  // O botão segurado: soltar em cima dele sorteia, fora dele desiste. Ouve na janela porque o dedo pode sair do botão.
  const soltarBotao = useRef<(e: PointerEvent) => void>(() => {});
  soltarBotao.current = (e: PointerEvent) => {
    if (segurando.current !== 'botao') return;
    const emCima = e.type === 'pointerup' && botaoSortear.current?.contains(document.elementFromPoint(e.clientX, e.clientY));
    if (emCima) soltar();
    else desistir();
  };
  useEffect(() => {
    const ouvir = (e: PointerEvent) => soltarBotao.current(e);
    window.addEventListener('pointerup', ouvir);
    window.addEventListener('pointercancel', ouvir);
    return () => {
      window.removeEventListener('pointerup', ouvir);
      window.removeEventListener('pointercancel', ouvir);
    };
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
    if (porMostrar) fora.delete(porMostrar.numero);
    if (fase.tipo === 'girando') fora.delete(fase.sorteio.numero);
    else if (fase.tipo !== 'parado') fora.add(fase.numero);
    return Array.from({ length: total }, (_, i) => i + 1).filter((n) => !fora.has(n));
  }, [bolas, porMostrar, fase, total]);

  const festa = festas[0];
  const vencedor = dados?.jogadores.find((j) => j.id === festa?.id) ?? null;
  const nomesDe = (ids: string[] = []) => ids.flatMap((id) => dados?.jogadores.find((j) => j.id === id)?.nome ?? []);
  const apurado = vencedor ? dados?.premios.find((p) => p.premio === festa.premio) : null;
  const jogoDaFesta = apurado ? apurado.jogo : festa?.jogo;

  const limpo = ocioso && !menu && embalo !== 'botao';
  const escondido = `transition-opacity duration-500 ${limpo ? 'pointer-events-none opacity-0' : ''}`;

  if (status === 404) {
    return (
      <main className="no-vermelho grid min-h-dvh place-items-center bg-azul p-6 text-center text-white">
        <div>
          <p className="text-2xl font-extrabold">Este evento não existe mais.</p>
          <Link href="/bingo" className="botao botao-branco mt-6 px-6 py-3">
            Voltar aos eventos
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main
      className={`no-vermelho flex h-dvh flex-col overflow-clip bg-azul text-white ${limpo ? 'cursor-none' : ''}`}
      onPointerDown={liberarAudio}
    >
      <Abertura evento={nome} rotulo="Começar sorteio" aoComecar={comecarSorteio} />
      <div className="fita flex-none" />
      {semConexao && (
        <p role="status" className="bg-vermelho px-4 py-2 text-center font-bold">
          Sem conexão com o servidor. Tentando de novo…
        </p>
      )}

      <div className="relative min-h-0 flex-1 px-[2vw] pt-2">
        {dados && (
          <PalcoGlobo
            numeros={noGlobo}
            total={total}
            fase={fase}
            destino={destino}
            embalando={embalo !== null}
            aoGirar={fase.tipo === 'girando' && !cena.comSom ? undefined : somDoGlobo}
          />
        )}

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
              podeNovaRodada={bolas.length > 0 && fase.tipo === 'parado' && !encenando}
              aoNovaRodada={() => setPedindoRodada(true)}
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
                <button
                  ref={botaoSortear}
                  type="button"
                  onPointerDown={(e) => e.button === 0 && segurar('botao')}
                  onContextMenu={(e) => e.preventDefault()}
                  onClick={() => void sortear()}
                  disabled={!podeSortear}
                  className="botao botao-vermelho touch-none px-8 py-4 text-xl select-none"
                >
                  {acabou ? 'Todas as bolas saíram' : embalo ? 'Solte para sortear' : 'Sortear bola'}
                </button>
                {!acabou && (
                  <p className="text-right text-sm font-semibold text-white/85">
                    {rodadaDecidida ? (
                      'Todos os prêmios já saíram.'
                    ) : (
                      // Em tela baixa as linhas passariam por cima do globo: fica só a primeira, e no toque não há tecla.
                      <>
                        <span className="so-mouse">
                          ou aperte {nomeDaTecla(evento.teclaSortear)}.
                          <br className="[@media(max-height:34rem)]:hidden" />{' '}
                        </span>
                        <span className="[@media(max-height:34rem)]:hidden">Segure para girar mais rápido.</span>
                      </>
                    )}
                  </p>
                )}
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

      {emRevisao && evento && !temBingoNaTela && (
        <Revisao
          impressa={impressa}
          bolas={liberadas}
          total={total}
          pendentes={dados?.pendentes ?? 0}
          regras={evento.regras}
          saidos={saidos}
          aoContinuar={() => void acao('retomar')}
          aoMarcar={() => enviar(`/api/eventos/${slug}/marcar-pendentes`, 'POST', {})}
          aoBingo={async (premio, nomes) => {
            if (nomes.length > 1) {
              setEmpateNoPapel({ premio, nomes });
              return null;
            }
            const erro = await enviar(`/api/eventos/${slug}/premio`, 'POST', { premio, nome: nomes[0] });
            if (erro) return erro;
            setFestas([{ premio, nome: nomes[0] }]);
            somVitoria();
            return null;
          }}
        />
      )}

      {/* Na revisão, o empate das cartelas do celular espera: primeiro todo mundo confere. */}
      {empate && !emCenaEmpate && !temBingoNaTela && !abertura && fase.tipo === 'parado' && (impressa || !emRevisao) && evento && (
        <EscolhaDesempate
          key={empate.premio}
          premio={empate.premio}
          brinde={evento.regras.brindes[empate.premio]}
          nomes={empate.nomes}
          aoEscolher={desempatar}
          aoVoltar={impressa ? () => setEmpateNoPapel(null) : undefined}
        />
      )}
      {emCenaEmpate && !temBingoNaTela && evento && (
        <PalcoDesempate
          key={emCenaEmpate.dados.id}
          premio={emCenaEmpate.dados.premio}
          brinde={evento.regras.brindes[emCenaEmpate.dados.premio]}
          jogo={emCenaEmpate.dados.jogo}
          nomes={emCenaEmpate.dados.participantes.map((p) => p.nome)}
          ganhador={emCenaEmpate.dados.participantes.findIndex((p) => p.id === emCenaEmpate.dados.ganhador)}
          semente={emCenaEmpate.dados.semente}
          inicio={emCenaEmpate.inicio}
          comSom={emCenaEmpate.comSom}
          aoTerminar={acabouDesempate}
        />
      )}


      {temBingoNaTela && evento && (
        <FestaBingo
          key={festa.premio}
          premio={festa.premio}
          brinde={evento.regras.brindes[festa.premio]}
          vencedor={vencedor}
          empatados={apurado ? nomesDe(apurado.empatados) : (festa.empatados ?? [])}
          desempate={jogoDaFesta ? COMO_GANHOU[jogoDaFesta] : undefined}
          deFora={nomesDe(apurado?.deFora)}
          nome={festa.nome}
          bolas={liberadas}
          total={total}
          centro={evento.centro}
          restantes={porSair}
          temOutro={maisFestas}
          aoVoltar={fecharBingo}
          aoNovaRodada={() => setPedindoRodada(true)}
        />
      )}

      {pedindoRodada && dados && <NovaRodada dados={dados} aoConfirmar={novaRodada} aoFechar={fecharPergunta} />}
    </main>
  );
}
