'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Bola } from '@/components/bola';
import { Cartela } from '@/components/cartela';
import { Confete } from '@/components/enfeites';
import { FormaPremio } from '@/components/forma-premio';
import { Icone } from '@/components/icones';
import { Marca } from '@/components/marca';
import { PainelNumeros } from '@/components/painel-numeros';
import { SeloBingo } from '@/components/selo-bingo';
import { liberarAudio, somGanhou } from '@/components/sons';
import { useConsulta } from '@/components/use-consulta';
import { useTelaAcesa } from '@/components/use-tela-acesa';
import { letraDo } from '@/domain/bingo';
import { COMO_GANHOU } from '@/domain/desempate';
import { listar, NOME_PREMIO, nomesDosPremios, type Premio } from '@/domain/premios';
import type { EstadoJogador } from '@/server/jogador';
import { Instrucoes } from './instrucoes';
import { MenuAutomatico } from './menu-automatico';

type Bloqueio = { ate: number; motivo: 'toques' | 'erros' };

/** Toques seguidos no símbolo do centro que abrem a marcação automática, e o maior intervalo entre eles. */
const TOQUES_NO_CENTRO = { quantos: 5, intervaloMs: 2000 };
/** Da segunda revisão da rodada em diante, o aviso já oferece a marcação automática. */
const REVISAO_OFERECE = 2;

/** Se quem está com esta cartela já passou pelas instruções neste aparelho. */
function jaEntendeu(chave: string) {
  try {
    return localStorage.getItem(chave) !== null;
  } catch {
    return false;
  }
}

export function TelaJogador({ slug }: { slug: string }) {
  const { dados, status, semConexao, recarregar } = useConsulta<EstadoJogador>(`/api/jogar/${slug}`, 2000);
  const [marcados, setMarcados] = useState<Set<number> | null>(null);
  const [aguardando, setAguardando] = useState<Set<number>>(new Set());
  const [tremendo, setTremendo] = useState<number | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [bloqueio, setBloqueio] = useState<Bloqueio | null>(null);
  const [agora, setAgora] = useState(() => Date.now());
  /** Os prêmios que esta cartela acabou de levar (uma bola pode dar mais de um). Vazio: nada na tela. */
  const [comemorando, setComemorando] = useState<Premio[]>([]);
  /** Prêmios que acabaram de sair para outra pessoa, até tocar em "Ok". */
  const [saiuParaOutro, setSaiuParaOutro] = useState<Premio[]>([]);
  const [rodadaNova, setRodadaNova] = useState<number | null>(null);
  /** Abertas ou fechadas por quem joga. Nulo: aparecem se este aparelho ainda não passou por elas. */
  const [instrucoes, setInstrucoes] = useState<boolean | null>(null);
  const [menuAutomatico, setMenuAutomatico] = useState(false);
  const [mudandoAutomatico, setMudandoAutomatico] = useState(false);
  const [erroAutomatico, setErroAutomatico] = useState<string | null>(null);
  const toquesNoCentro = useRef({ quantos: 0, ultimo: 0 });
  const enviando = useRef(0);
  const versaoVista = useRef(-1);
  const ultimaVista = useRef<number | null | undefined>(undefined);
  const rodadaVista = useRef<number | null>(null);
  const festejadas = useRef(new Set<string>());
  const premiosVistos = useRef<Set<string> | null>(null);
  const timerAviso = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const repetir = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  const evento = dados?.evento;
  const cartela = dados?.cartela ?? null;
  const total = evento?.totalBolas ?? 50;
  const bolas = useMemo(() => dados?.bolas ?? [], [dados]);
  const saiu = useMemo(() => new Set(bolas), [bolas]);
  const ultima = bolas.at(-1) ?? null;

  useTelaAcesa(!!cartela);

  // O servidor manda nas marcações. Cada resposta traz uma versão; só vale a mais nova, para uma consulta que saiu
  // antes de um toque não desfazer a marcação que acabou de ser feita.
  useEffect(() => {
    if (!cartela) {
      versaoVista.current = -1;
      return;
    }
    if (enviando.current === 0 && cartela.versao >= versaoVista.current) {
      versaoVista.current = cartela.versao;
      setMarcados(new Set(cartela.marcados));
    }
    if (cartela.bloqueio) setBloqueio({ ate: Date.now() + cartela.bloqueio.bloqueadoPorMs, motivo: cartela.bloqueio.motivo });
  }, [cartela]);

  useEffect(() => {
    if (!bloqueio) return;
    const t = setInterval(() => {
      setAgora(Date.now());
      if (Date.now() >= bloqueio.ate) setBloqueio(null);
    }, 250);
    return () => clearInterval(t);
  }, [bloqueio]);

  // Bola nova: vibra.
  useEffect(() => {
    if (ultimaVista.current !== undefined && ultima !== null && ultima !== ultimaVista.current) navigator.vibrate?.(120);
    ultimaVista.current = ultima;
  }, [ultima]);

  // Rodada nova: fecha a festa da anterior, limpa o que estava a caminho e avisa.
  useEffect(() => {
    if (!evento) return;
    if (rodadaVista.current !== null && evento.rodada !== rodadaVista.current) {
      setComemorando([]);
      setSaiuParaOutro([]);
      setAguardando(new Set());
      repetir.current.forEach(clearTimeout);
      repetir.current.clear();
      setRodadaNova(evento.rodada);
    }
    rodadaVista.current = evento.rodada;
  }, [evento]);

  // BINGO: festa e fanfarra uma vez por prêmio e rodada (guardado também em memória, caso o navegador recuse o
  // sessionStorage).
  useEffect(() => {
    if (!cartela || !evento) return;
    const novos = cartela.vitorias.filter((premio) => {
      const chave = `bingo:festa:${slug}:${evento.rodada}:${premio}`;
      if (festejadas.current.has(chave)) return false;
      festejadas.current.add(chave);
      try {
        if (sessionStorage.getItem(chave)) return false;
        sessionStorage.setItem(chave, '1');
      } catch {}
      return true;
    });
    if (!novos.length) return;
    setComemorando(novos);
    somGanhou();
    navigator.vibrate?.([200, 100, 200, 100, 400]);
  }, [cartela, evento, slug]);

  // Um prêmio saiu para outra pessoa: avisa quem está jogando. O que já tinha saído quando a tela abriu fica só na lista.
  // Um empate só conta depois que o telão mostra quem levou.
  useEffect(() => {
    if (!dados?.cartela) return;
    const { premios, cartela: minha, evento: e } = dados;
    const chave = (p: Premio) => `${e.rodada}:${p}`;
    const saidos = premios.filter((p) => p.bola !== null && !p.decidindo).map((p) => p.premio);
    const vistos = premiosVistos.current;
    premiosVistos.current = new Set([...(vistos ?? []), ...saidos.map(chave)]);
    const novos = vistos ? saidos.filter((p) => !vistos.has(chave(p)) && !minha.vitorias.includes(p)) : [];
    if (novos.length) setSaiuParaOutro(novos);
  }, [dados]);

  useEffect(() => {
    if (!comemorando.length) return;
    const fechar = (e: KeyboardEvent) => e.key === 'Escape' && setComemorando([]);
    window.addEventListener('keydown', fechar);
    return () => window.removeEventListener('keydown', fechar);
  }, [comemorando]);

  useEffect(() => {
    const timers = repetir.current;
    return () => timers.forEach(clearTimeout);
  }, []);

  function mostrarAviso(texto: string, ms = 2600) {
    setAviso(texto);
    clearTimeout(timerAviso.current);
    timerAviso.current = setTimeout(() => setAviso(null), ms);
  }

  function aplicar(corpo: { marcados: number[]; versao: number }) {
    if (corpo.versao < versaoVista.current) return;
    versaoVista.current = corpo.versao;
    setMarcados(new Set(corpo.marcados));
  }

  function tirarDeAguardando(n: number) {
    setAguardando((a) => {
      if (!a.has(n)) return a;
      const novo = new Set(a);
      novo.delete(n);
      return novo;
    });
  }

  async function enviar(n: number, marcar: boolean) {
    enviando.current++;
    try {
      const r = await fetch(`/api/jogar/${slug}/marcar`, { method: 'POST', body: JSON.stringify({ numero: n, marcar }) });
      const corpo = await r.json().catch(() => ({}));
      if (r.ok) {
        tirarDeAguardando(n);
        aplicar(corpo);
        return;
      }
      // Voltou atrás: desfaz o que foi mostrado antes da resposta.
      setMarcados((m) => {
        if (!m) return m;
        const novo = new Set(m);
        if (marcar) novo.delete(n);
        else novo.add(n);
        return novo;
      });
      if (r.status === 409 && typeof corpo.aguardeMs === 'number') {
        // Acabou de aparecer no telão: fica tracejado e marca sozinho quando chegar ao histórico.
        setAguardando((a) => new Set(a).add(n));
        clearTimeout(repetir.current.get(n));
        repetir.current.set(
          n,
          setTimeout(() => {
            repetir.current.delete(n);
            void enviar(n, true);
          }, corpo.aguardeMs + 250),
        );
        return;
      }
      tirarDeAguardando(n);
      if (typeof corpo.bloqueadoPorMs === 'number' && corpo.bloqueadoPorMs > 0)
        setBloqueio({ ate: Date.now() + corpo.bloqueadoPorMs, motivo: corpo.motivo === 'toques' ? 'toques' : 'erros' });
      if (r.status === 422) {
        setTremendo(null);
        requestAnimationFrame(() => setTremendo(n));
        mostrarAviso(
          corpo.errosAntesDaPausa === 1
            ? `O ${letraDo(n, total)}-${n} ainda não saiu. Mais um engano e a marcação pausa por 10 s.`
            : `O ${letraDo(n, total)}-${n} ainda não saiu.`,
          corpo.errosAntesDaPausa === 1 ? 4000 : 2600,
        );
      } else if (r.status !== 429) {
        mostrarAviso(corpo.erro ?? 'Não deu para marcar agora. Tente de novo.');
        void recarregar();
      }
    } catch {
      tirarDeAguardando(n);
      setMarcados((m) => {
        if (!m) return m;
        const novo = new Set(m);
        if (marcar) novo.delete(n);
        else novo.add(n);
        return novo;
      });
      mostrarAviso('Sem conexão. Toque de novo quando o Wi-Fi voltar.');
    } finally {
      enviando.current--;
    }
  }

  async function mudarAutomatico(ligar: boolean) {
    setMudandoAutomatico(true);
    setErroAutomatico(null);
    try {
      const r = await fetch(`/api/jogar/${slug}/automarcacao`, { method: 'POST', body: JSON.stringify({ ligar }) });
      const corpo = await r.json().catch(() => ({}));
      if (!r.ok) setErroAutomatico(corpo.erro ?? 'Não deu certo. Tente de novo.');
      await recarregar();
    } catch {
      setErroAutomatico('Sem conexão. Tente de novo quando o Wi-Fi voltar.');
    } finally {
      setMudandoAutomatico(false);
    }
  }

  function tocarCentro() {
    const t = toquesNoCentro.current;
    const agora = Date.now();
    t.quantos = agora - t.ultimo < TOQUES_NO_CENTRO.intervaloMs ? t.quantos + 1 : 1;
    t.ultimo = agora;
    if (t.quantos < TOQUES_NO_CENTRO.quantos) return;
    t.quantos = 0;
    setErroAutomatico(null);
    setMenuAutomatico(true);
  }

  function tocar(n: number) {
    if (!marcados || bloqueio) return;
    if (dados?.cartela?.automarcacao) {
      mostrarAviso('A marcação automática está ligada: seus números se marcam sozinhos.');
      return;
    }
    if (aguardando.has(n)) {
      // Desistiu de marcar o que estava a caminho.
      clearTimeout(repetir.current.get(n));
      repetir.current.delete(n);
      tirarDeAguardando(n);
      return;
    }
    const marcar = !marcados.has(n);
    // Mostra na hora e deixa o servidor decidir (ele sabe se a bola já saiu, mesmo que esta tela esteja atrasada).
    const novo = new Set(marcados);
    if (marcar) novo.add(n);
    else novo.delete(n);
    setMarcados(novo);
    void enviar(n, marcar);
  }

  if (status === 404) {
    return (
      <Palco>
        <p className="mt-8 rounded-[24px] bg-white p-5 text-center font-semibold text-azul">
          Este bingo não existe mais. Confira o QR code com o sorteador.
        </p>
      </Palco>
    );
  }

  if (!dados || !evento) {
    return (
      <Palco>
        <p className="mt-8 text-center font-bold text-white" role="status">
          {semConexao ? 'Sem conexão com o bingo. Confira o Wi-Fi.' : 'Abrindo o bingo…'}
        </p>
      </Palco>
    );
  }

  if (!cartela) return <PegarCartela slug={slug} evento={evento} aoPegar={recarregar} />;

  // A festa passa na frente: quem ganhou lendo as instruções fica sabendo na hora.
  const chaveInstrucoes = `bingo:entendi:${slug}:${cartela.codigo}`;
  if ((instrucoes ?? !jaEntendeu(chaveInstrucoes)) && !comemorando.length) {
    return (
      <Instrucoes
        regras={evento.regras}
        aoEntender={() => {
          setInstrucoes(false);
          try {
            localStorage.setItem(chaveInstrucoes, '1');
          } catch {}
          window.scrollTo({ top: 0 });
        }}
      />
    );
  }

  const { automarcacao } = cartela;
  const marcadosCertos = marcados ? [...marcados].filter((n) => saiu.has(n)).length : 0;
  const saiuNaCartela = cartela.numeros.filter((n) => n && saiu.has(n)).length;
  const faltaMarcar = saiuNaCartela - marcadosCertos;
  const segundosBloqueio = bloqueio ? Math.max(1, Math.ceil((bloqueio.ate - agora) / 1000)) : 0;
  const revisao = evento.pausa === 'revisao';
  const { regras } = evento;
  const { premios } = dados;
  const restantes = premios.filter((p) => p.bola === null).map((p) => p.premio);
  const decidindo = premios.filter((p) => p.decidindo);
  const aindaVale = restantes.length > 0 && `Ainda ${restantes.length === 1 ? 'vale' : 'valem'} ${nomesDosPremios(restantes)}.`;

  return (
    <main className="min-h-dvh pb-10" onPointerDown={liberarAudio}>
      <div className="no-vermelho bg-azul text-white">
        <div className="fita" />
        <header className="mx-auto flex max-w-md items-center justify-between gap-3 px-4 pt-2.5">
          <Marca altura={20} link={false} />
          <div className="min-w-0 text-right">
            <p className="truncate text-sm font-extrabold">{cartela.nome}</p>
            <p className="truncate text-xs text-white/80">
              {evento.nome}, rodada {evento.rodada}
            </p>
          </div>
        </header>
        <section className="mx-auto flex max-w-md items-center gap-4 px-4 pt-3 pb-4" aria-live="polite">
          <div key={ultima ?? 0} className="sair-bola">
            <Bola numero={ultima} total={total} tamanho="4.4rem" />
          </div>
          <div className="min-w-0 flex-1">
            {ultima ? (
              <>
                <p className="text-sm text-white">Saiu</p>
                <p className="text-4xl leading-none font-black tabular-nums">
                  {letraDo(ultima, total)}-{ultima}
                </p>
              </>
            ) : (
              <p className="font-bold">Esperando a primeira bola</p>
            )}
            {bolas.length > 1 && (
              <p className="mt-1 truncate text-sm text-white">Antes: {[...bolas].reverse().slice(1, 7).join(', ')}</p>
            )}
          </div>
        </section>
      </div>

      {semConexao && (
        <p role="status" className="bg-vermelho px-4 py-2 text-center text-sm font-bold text-white">
          Sem conexão. Suas marcações voltam a valer quando o Wi-Fi voltar.
        </p>
      )}

      <div className="mx-auto mt-3 grid max-w-md gap-3 px-3">
        {rodadaNova !== null && (
          <p role="status" className="superficie surgir flex items-center justify-between gap-3 px-4 py-3 text-sm font-bold text-azul">
            Começou a rodada {rodadaNova}. A cartela é a mesma; as marcações recomeçam.
            <button type="button" className="botao botao-azul px-3 py-1.5 text-sm" onClick={() => setRodadaNova(null)}>
              Ok
            </button>
          </p>
        )}
        {decidindo.map(({ premio, empatei }) => (
          <div key={premio} role="status" className="surgir rounded-[24px] bg-ouro px-4 py-3 text-tinta">
            <p className="text-lg leading-tight font-extrabold">{empatei ? 'Empate, e você está nele!' : 'Empate!'}</p>
            <p className="mt-0.5 text-sm font-semibold">
              Mais de uma pessoa fechou {nomesDosPremios([premio])} na mesma bola. Olhe para o telão: {empatei ? 'é lá que sai quem leva.' : 'vai sair quem leva.'}
            </p>
          </div>
        ))}
        {saiuParaOutro.length > 0 && (
          <div role="status" className="no-vermelho surgir flex items-center justify-between gap-3 rounded-[24px] bg-vermelho px-4 py-3 text-sm font-bold text-white">
            <div>
              {saiuParaOutro.map((p) => {
                const { ganhador, empatei, jaTinhaGanhado, jogo } = premios.find((x) => x.premio === p) ?? {};
                return (
                  <p key={p}>
                    {ganhador ? `${ganhador} ganhou com` : 'Saiu'} {nomesDosPremios([p])}!
                    {regras.brindes[p] && ` Prêmio: ${regras.brindes[p]}.`}
                    {empatei && ` Você fechou na mesma bola, mas o desempate${jogo ? ` ${COMO_GANHOU[jogo]}` : ', por sorteio,'} não saiu para você.`}
                    {jaTinhaGanhado && ' Você também fechou, mas já tinha ganhado um prêmio.'}
                  </p>
                );
              })}
              {aindaVale && <p className="mt-0.5 font-semibold">{aindaVale}</p>}
            </div>
            <button type="button" className="botao botao-branco px-3 py-1.5 text-sm" onClick={() => setSaiuParaOutro([])}>
              Ok
            </button>
          </div>
        )}
        {revisao && (
          <div role="status" className="no-vermelho surgir rounded-[24px] bg-azul px-4 py-3 text-sm font-bold text-white">
            <p>
              Pausa para revisão.{' '}
              {automarcacao || (marcados && faltaMarcar <= 0)
                ? 'Seus números que saíram já estão marcados.'
                : 'Confira se marcou todos os números que já saíram.'}
            </p>
            {!automarcacao && evento.revisoes >= REVISAO_OFERECE && (
              <>
                <p className="mt-2 font-semibold">Se preferir, a cartela marca sozinha daqui em diante.</p>
                <button type="button" className="botao botao-branco mt-2.5 w-full py-2.5" disabled={mudandoAutomatico} onClick={() => void mudarAutomatico(true)}>
                  Ligar a marcação automática
                </button>
                {erroAutomatico && <p className="mt-2">{erroAutomatico}</p>}
              </>
            )}
          </div>
        )}

        <section className="relative">
          {marcados ? (
            <Cartela
              numeros={cartela.numeros}
              centro={evento.centro}
              marcados={marcados}
              aguardando={aguardando}
              tremendo={tremendo}
              bloqueada={!!bloqueio}
              aoTocar={tocar}
              aoTocarCentro={tocarCentro}
            />
          ) : (
            <div className="ladrilho aspect-[560/787] animate-pulse" />
          )}
          {bloqueio && (
            <div
              role="alert"
              className="absolute inset-x-4 top-1/2 -translate-y-1/2 rounded-[24px] bg-white p-5 text-center shadow-xl"
            >
              <p className="text-xl font-extrabold text-azul">Volte a marcar em {segundosBloqueio} s</p>
              <p className="mt-1 text-sm text-tinta/80">
                {bloqueio.motivo === 'toques'
                  ? 'Foram muitos toques seguidos. Toque só nos números que saírem.'
                  : 'Você tentou marcar números que ainda não saíram. Confira no telão antes de tocar.'}
              </p>
            </div>
          )}
        </section>

        <p role="status" className="min-h-[2.75rem] px-2 text-center text-sm text-tinta/80">
          {aviso ? (
            <b className="text-vermelho-escuro">{aviso}</b>
          ) : aguardando.size > 0 ? (
            <b className="text-azul">
              {aguardando.size === 1 ? 'Esse número acabou de sair.' : 'Esses números acabaram de sair.'} Marca sozinho
              quando for para o histórico.
            </b>
          ) : decidindo.length > 0 ? (
            'O sorteio espera o desempate no telão.'
          ) : cartela.fora ? (
            <>
              <b className="text-azul">Você já ganhou.</b> Neste bingo, cada pessoa leva um prêmio só{regras.alcance === 'rodada' && ' por rodada'}.
            </>
          ) : cartela.acabou ? (
            cartela.vitorias.length > 0 ? (
              <b className="text-vermelho-escuro">Prêmio liberado! Avise o sorteador.</b>
            ) : (
              'Todos os prêmios desta rodada já saíram.'
            )
          ) : faltaMarcar > 0 ? (
            <>
              <b>{faltaMarcar}</b> {faltaMarcar === 1 ? 'número seu já saiu' : 'números seus já saíram'} e falta marcar.
            </>
          ) : cartela.faltam > 0 && cartela.faltam <= 3 && bolas.length > 0 ? (
            <b className="text-azul">
              {cartela.faltam === 1 ? 'Falta só 1' : `Faltam só ${cartela.faltam}`} para {nomesDosPremios([cartela.alvo])}!
            </b>
          ) : automarcacao ? (
            'Seus números se marcam sozinhos quando saem.'
          ) : (
            'Toque no número quando ele sair.'
          )}
        </p>
        {automarcacao && (
          <button
            type="button"
            className="botao botao-claro justify-self-center px-4 py-2 text-sm"
            onClick={() => {
              setErroAutomatico(null);
              setMenuAutomatico(true);
            }}
          >
            <Icone nome="check" className="size-4" />
            Marcação automática ligada
          </button>
        )}

        {(premios.length > 1 || Object.keys(regras.brindes).length > 0) && (
          <section className="superficie px-4 py-3.5" aria-labelledby="t-premios">
            <h2 id="t-premios" className="font-bold text-azul">
              Prêmios
            </h2>
            <ul className="mt-2.5 grid gap-2.5">
              {premios.map(({ premio, bola, ganhador, decidindo: empatado }) => {
                const meu = cartela.vitorias.includes(premio);
                return (
                  <li key={premio} className="flex items-center gap-3 text-sm">
                    <FormaPremio premio={premio} casa="size-1.5 rounded-[1.5px]" cheia={bola === null ? 'bg-vermelho' : 'bg-azul-borda'} />
                    <span className="min-w-0 flex-1">
                      <b className="text-azul">{NOME_PREMIO[premio]}</b>
                      {regras.brindes[premio] && <span className="block leading-tight break-words">{regras.brindes[premio]}</span>}
                    </span>
                    <span className={`max-w-[45%] text-right leading-tight ${meu ? 'font-extrabold text-vermelho-escuro' : 'font-semibold'}`}>
                      {meu ? 'É seu!' : bola === null ? 'Valendo' : empatado ? 'Empate' : `Saiu para ${ganhador}`}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {bolas.length > 0 && (
          <details className="superficie px-4 py-3" open={revisao || undefined}>
            <summary className="cursor-pointer font-bold text-azul">Ver todas as bolas ({bolas.length})</summary>
            <div className="mt-3">
              <PainelNumeros sorteados={saiu} total={total} ultimo={ultima} />
            </div>
          </details>
        )}

        <button type="button" className="justify-self-center px-3 py-2 text-sm font-bold text-azul underline-offset-4 hover:underline" onClick={() => setInstrucoes(true)}>
          Ver as instruções de novo
        </button>
      </div>

      {menuAutomatico && (
        <MenuAutomatico
          ligado={automarcacao}
          enviando={mudandoAutomatico}
          erro={erroAutomatico}
          aoMudar={(ligar) => void mudarAutomatico(ligar)}
          aoFechar={() => setMenuAutomatico(false)}
        />
      )}

      {comemorando.length > 0 && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Prêmio liberado"
          className="no-vermelho fixed inset-0 z-50 grid place-items-center bg-vermelho p-6 text-white"
          onClick={() => setComemorando([])}
        >
          <Confete atrasDeTexto />
          <div className="bingo-pulo relative text-center">
            <p className="text-[clamp(2.8rem,14vw,4.2rem)] leading-[0.9] font-black">
              Prêmio
              <br />
              Liberado!
            </p>
            <p className="mt-5 text-xl font-bold">Parabéns, {cartela.nome}.</p>
            <p className="mt-1 text-xl font-bold">
              Você ganhou com {nomesDosPremios(comemorando)}!
              {comemorando.some((p) => regras.brindes[p]) && ` Prêmio: ${listar(comemorando.flatMap((p) => regras.brindes[p] ?? []))}.`}
            </p>
            <p className="mt-1 text-white">Seu nome já está no telão. Mostre o celular para o sorteador conferir.</p>
            {aindaVale && !cartela.fora && <p className="mt-3 font-bold">Continue marcando. {aindaVale}</p>}
            <button type="button" autoFocus className="botao botao-branco mt-8 px-6 py-3">
              {cartela.acabou ? 'Ver minha cartela' : 'Voltar para a cartela'}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}

/** Fundo azul das telas de entrada do jogador (carregando, pegar cartela, evento inexistente). */
function Palco({ children }: { children: React.ReactNode }) {
  return (
    <main className="no-vermelho min-h-dvh bg-azul text-white">
      <div className="fita" />
      <div className="mx-auto max-w-md px-4 py-5">
        <Marca altura={24} link={false} />
        <SeloBingo largura="100%" className="mt-6" />
        {children}
      </div>
    </main>
  );
}

/** Código aleatório guardado no aparelho: repetir o pedido (resposta perdida no Wi-Fi) devolve a mesma cartela. */
function pedidoDoAparelho(slug: string) {
  const chave = `bingo:pedido:${slug}`;
  try {
    const guardado = localStorage.getItem(chave);
    if (guardado && /^[0-9a-f]{32}$/.test(guardado)) return guardado;
    // crypto.randomUUID só existe em HTTPS; getRandomValues funciona no http:// da rede local.
    const novo = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
    localStorage.setItem(chave, novo);
    return novo;
  } catch {
    return undefined;
  }
}

function PegarCartela({ slug, evento, aoPegar }: { slug: string; evento: EstadoJogador['evento']; aoPegar: () => void }) {
  const [nome, setNome] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const fechado = evento.encerrado || !evento.inscricoesAbertas;

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setErro(null);
    try {
      const r = await fetch(`/api/jogar/${slug}`, {
        method: 'POST',
        body: JSON.stringify({ nome, pedido: pedidoDoAparelho(slug) }),
      });
      const corpo = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(corpo.erro || 'Não deu para pegar a cartela. Tente de novo.');
      aoPegar();
    } catch (err) {
      setErro(err instanceof TypeError ? 'Sem conexão. Tente de novo.' : (err as Error).message);
      setEnviando(false);
    }
  }

  return (
    <Palco>
      <p className="mt-4 text-center text-lg font-bold text-white">{evento.nome}</p>
      {fechado ? (
        <p className="mt-6 rounded-[24px] bg-white p-5 text-center font-semibold text-azul">
          {evento.encerrado
            ? 'Este bingo já terminou.'
            : evento.modo === 'impressa'
              ? 'Este bingo usa cartelas impressas. Acompanhe o sorteio no telão.'
              : 'A distribuição de cartelas está fechada agora. Peça para o sorteador abrir.'}
        </p>
      ) : (
        <form onSubmit={enviar} className="no-claro mt-6 grid gap-3 rounded-[24px] bg-white p-5 text-tinta">
          <label className="grid gap-1 text-sm font-bold text-azul">
            Seu nome
            <span className="font-medium text-tinta/75">Como você vai aparecer no telão</span>
            <input
              className="campo mt-1 text-lg"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              maxLength={40}
              autoComplete="name"
              required
            />
          </label>
          {erro && (
            <p role="alert" className="text-sm font-semibold text-vermelho-escuro">
              {erro}
            </p>
          )}
          <button type="submit" disabled={enviando || nome.trim().length < 2} className="botao botao-vermelho py-4 text-lg">
            {enviando ? 'Pegando sua cartela…' : 'Pegar minha cartela'}
          </button>
          <p className="text-center text-sm text-tinta/75">
            Os números da sua cartela são gerados na hora e ninguém tem uma igual. Ela fica guardada neste celular.
          </p>
        </form>
      )}
    </Palco>
  );
}
