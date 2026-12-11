'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Bola } from '@/components/bola';
import { Cartela } from '@/components/cartela';
import { Confete } from '@/components/enfeites';
import { Marca } from '@/components/marca';
import { PainelNumeros } from '@/components/painel-numeros';
import { SeloBingo } from '@/components/selo-bingo';
import { liberarAudio, somVitoria } from '@/components/sons';
import { useConsulta } from '@/components/use-consulta';
import { letraDo, NOME_PADRAO } from '@/domain/bingo';
import type { EstadoJogador } from '@/server/jogador';

type Bloqueio = { ate: number; motivo: 'toques' | 'erros' };

/** Mantém a tela acesa enquanto a cartela está aberta (onde o navegador deixa). */
function useTelaAcesa(ligada: boolean) {
  useEffect(() => {
    if (!ligada || !('wakeLock' in navigator)) return;
    let trava: WakeLockSentinel | null = null;
    let ativo = true;
    const pedir = () => {
      if (document.visibilityState !== 'visible') return;
      navigator.wakeLock
        .request('screen')
        .then((t) => {
          if (ativo) trava = t;
          else void t.release();
        })
        .catch(() => {});
    };
    pedir();
    document.addEventListener('visibilitychange', pedir);
    return () => {
      ativo = false;
      document.removeEventListener('visibilitychange', pedir);
      void trava?.release();
    };
  }, [ligada]);
}

export function TelaJogador({ slug }: { slug: string }) {
  const { dados, status, semConexao, recarregar } = useConsulta<EstadoJogador>(`/api/jogar/${slug}`, 2000);
  const [marcados, setMarcados] = useState<Set<number> | null>(null);
  const [aguardando, setAguardando] = useState<Set<number>>(new Set());
  const [tremendo, setTremendo] = useState<number | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [bloqueio, setBloqueio] = useState<Bloqueio | null>(null);
  const [agora, setAgora] = useState(() => Date.now());
  const [comemorando, setComemorando] = useState(false);
  const [rodadaNova, setRodadaNova] = useState<number | null>(null);
  const enviando = useRef(0);
  const versaoVista = useRef(-1);
  const ultimaVista = useRef<number | null | undefined>(undefined);
  const rodadaVista = useRef<number | null>(null);
  const festejadas = useRef(new Set<string>());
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
      setComemorando(false);
      setAguardando(new Set());
      repetir.current.forEach(clearTimeout);
      repetir.current.clear();
      setRodadaNova(evento.rodada);
    }
    rodadaVista.current = evento.rodada;
  }, [evento]);

  // BINGO: festa e fanfarra uma vez por rodada (guardado também em memória, caso o navegador recuse o sessionStorage).
  useEffect(() => {
    if (!cartela?.ganhou || !evento) return;
    const chave = `bingo:festa:${slug}:${evento.rodada}`;
    if (festejadas.current.has(chave)) return;
    festejadas.current.add(chave);
    try {
      if (sessionStorage.getItem(chave)) return;
      sessionStorage.setItem(chave, '1');
    } catch {}
    setComemorando(true);
    somVitoria();
    navigator.vibrate?.([200, 100, 200, 100, 400]);
  }, [cartela?.ganhou, evento, slug]);

  useEffect(() => {
    if (!comemorando) return;
    const fechar = (e: KeyboardEvent) => e.key === 'Escape' && setComemorando(false);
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

  function tocar(n: number) {
    if (!marcados || bloqueio) return;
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

  const marcadosCertos = marcados ? [...marcados].filter((n) => saiu.has(n)).length : 0;
  const saiuNaCartela = cartela.numeros.filter((n) => n && saiu.has(n)).length;
  const faltaMarcar = saiuNaCartela - marcadosCertos;
  const segundosBloqueio = bloqueio ? Math.max(1, Math.ceil((bloqueio.ate - agora) / 1000)) : 0;
  const revisao = evento.pausa === 'revisao';

  return (
    <main className="min-h-dvh pb-10" onPointerDown={liberarAudio}>
      <div className="no-vermelho bg-azul text-white">
        <div className="fita" />
        <header className="mx-auto flex max-w-md items-center justify-between gap-3 px-4 pt-2.5">
          <Marca altura={20} link={false} selo />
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
        {revisao && (
          <p role="status" className="surgir rounded-[24px] bg-azul px-4 py-3 text-sm font-bold text-white">
            Pausa para revisão. Confira se marcou todos os números que já saíram.
          </p>
        )}

        <section className="relative">
          {marcados ? (
            <Cartela
              numeros={cartela.numeros}
              marcados={marcados}
              aguardando={aguardando}
              tremendo={tremendo}
              bloqueada={!!bloqueio}
              aoTocar={tocar}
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
          ) : cartela.ganhou ? (
            <b className="text-vermelho-escuro">Você fez BINGO! Avise o sorteador.</b>
          ) : faltaMarcar > 0 ? (
            <>
              <b>{faltaMarcar}</b> {faltaMarcar === 1 ? 'número seu já saiu' : 'números seus já saíram'} e falta marcar.
            </>
          ) : cartela.faltam <= 3 && bolas.length > 0 ? (
            <b className="text-azul">{cartela.faltam === 1 ? 'Falta só 1!' : `Faltam só ${cartela.faltam}!`}</b>
          ) : (
            `Toque no número quando ele sair. Vale: ${evento.padroes.map((p) => NOME_PADRAO[p].toLowerCase()).join(', ')}.`
          )}
        </p>

        {bolas.length > 0 && (
          <details className="superficie px-4 py-3" open={revisao || undefined}>
            <summary className="cursor-pointer font-bold text-azul">Ver todas as bolas ({bolas.length})</summary>
            <div className="mt-3">
              <PainelNumeros sorteados={saiu} total={total} ultimo={ultima} />
            </div>
          </details>
        )}
      </div>

      {comemorando && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Você fez BINGO"
          className="no-vermelho fixed inset-0 z-50 grid place-items-center bg-vermelho p-6 text-white"
          onClick={() => setComemorando(false)}
        >
          <Confete />
          <div className="bingo-pulo relative text-center">
            <p className="text-[clamp(4rem,22vw,6rem)] leading-[0.85] font-black">BINGO!</p>
            <p className="mt-5 text-xl font-bold">Parabéns, {cartela.nome}.</p>
            <p className="mt-1 text-white">Seu nome já está no telão. Mostre o celular para o sorteador conferir.</p>
            <button type="button" autoFocus className="botao botao-branco mt-8 px-6 py-3">
              Ver minha cartela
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
        <Marca altura={24} link={false} selo />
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
          {evento.encerrado ? 'Este bingo já terminou.' : 'A distribuição de cartelas está fechada agora. Peça para o sorteador abrir.'}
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
