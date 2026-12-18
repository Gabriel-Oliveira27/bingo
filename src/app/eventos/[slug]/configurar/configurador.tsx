'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Avatar } from '@/components/avatar';
import { Cartela, DesenhoDoCentro } from '@/components/cartela';
import { FormaPremio } from '@/components/forma-premio';
import { Icone, type NomeIcone } from '@/components/icones';
import { Interruptor } from '@/components/interruptor';
import { NovaRodada } from '@/components/nova-rodada';
import { liberarAudio, narrar } from '@/components/sons';
import { AVATARES, NOME_AVATAR } from '@/domain/avatares';
import {
  AVATAR_DO_CENTRO,
  avatarDoCentro,
  type Centro,
  centroLivre,
  gerarCartela,
  INDICE_LIVRE,
  LETRAS,
  MAX_BOLAS,
  MIN_BOLAS,
  nomeDoCentro,
  porColuna,
} from '@/domain/bingo';
import { nomeDaTecla, NOME_VELOCIDADE, QUEDA_MS, VELOCIDADES } from '@/domain/jogo';
import {
  ALCANCES,
  DESENHOS,
  EXPLICA_PREMIO,
  EXPLICA_REPETIR,
  MAX_BRINDE,
  NOME_ALCANCE,
  NOME_PREMIO,
  NOME_REPETIR,
  nomesDosPremios,
  type Premio,
  PREMIOS,
  PREMIOS_ANTIGOS,
  problemaNasRegras,
  type Regras,
  REPETIR,
} from '@/domain/premios';
import type { ConfigJogo, EstadoEvento } from '@/server/eventos';
import { CampoTecla } from './campo-tecla';
import { Demonstracao } from './demonstracao';

const PASSOS: { titulo: string; campos: (keyof ConfigJogo)[] }[] = [
  { titulo: 'Cartelas e prêmios', campos: ['modo', 'totalBolas', 'centro', 'regras'] },
  { titulo: 'Globo', campos: ['velocidadeGiro', 'tempoGiroMs', 'tempoHistoricoMs'] },
  {
    titulo: 'Sorteio',
    campos: ['narrar', 'revisaoAtiva', 'limiteRevisao', 'autoAtivo', 'autoIntervaloS', 'teclaSortear', 'teclaAuto'],
  },
  { titulo: 'Revisão', campos: [] },
];

const segundos = (ms: number) => `${(ms / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} s`;
const falado = (ms: number) => `${(ms / 1000).toLocaleString('pt-BR')} segundos`;
const igual = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Cartela de exemplo, sempre a mesma para cada quantidade de bolas (o servidor e o navegador desenham igual). */
function cartelaDeExemplo(total: number, livre = true) {
  let semente = 20251224 + total;
  return gerarCartela(
    total,
    (limite) => {
      semente = (Math.imul(semente, 1103515245) + 12345) & 0x7fffffff;
      return (semente >> 8) % limite;
    },
    livre,
  );
}

const maiuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1);

type Props = {
  slug: string;
  inicial: ConfigJogo;
  cartelas: number;
  /** Bolas já sorteadas na rodada atual. */
  bolas: number;
  rodada: number;
  distribuindo: boolean;
  encerrado: boolean;
};

export function Configurador({ slug, inicial, cartelas, bolas, rodada, distribuindo, encerrado }: Props) {
  const router = useRouter();
  const busca = useSearchParams();
  const passo = Math.min(PASSOS.length, Math.max(1, Number(busca.get('passo')) || 1));
  const [c, setC] = useState(inicial);
  const [salvo, setSalvo] = useState(inicial);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const titulo = useRef<HTMLHeadingElement>(null);
  const primeira = useRef(true);
  const impressa = c.modo === 'impressa';
  // O estado da rodada, para a pergunta da rodada nova. Só é buscado quando ela é pedida.
  const [rodadaAtual, setRodadaAtual] = useState<EstadoEvento | null>(null);

  async function pedirRodadaNova() {
    setErro(null);
    try {
      const r = await fetch(`/api/eventos/${slug}`);
      if (!r.ok) throw new Error();
      setRodadaAtual(await r.json());
    } catch {
      setErro('Sem conexão com o servidor. Tente de novo.');
    }
  }

  async function comecarRodada(atual: number): Promise<string | null> {
    try {
      const r = await fetch(`/api/eventos/${slug}/acao`, { method: 'POST', body: JSON.stringify({ acao: 'nova-rodada', rodada: atual }) });
      const corpo = await r.json().catch(() => ({}));
      if (!r.ok) return corpo.erro ?? 'Não deu para começar a rodada. Tente de novo.';
      // Com a rodada nova sem bolas, os prêmios voltam a poder mudar.
      router.refresh();
      return null;
    } catch {
      return 'Sem conexão com o servidor. Tente de novo.';
    }
  }

  function mudar(m: Partial<ConfigJogo>) {
    setErro(null);
    setC((x) => ({ ...x, ...m }));
  }

  // Cada passo novo começa no topo, com o foco no título.
  useEffect(() => {
    if (primeira.current) {
      primeira.current = false;
      return;
    }
    window.scrollTo({ top: 0 });
    titulo.current?.focus({ preventScroll: true });
  }, [passo]);

  /** Salva só o que mudou. Retorna se deu certo. */
  async function salvar() {
    const mudanca = Object.fromEntries(Object.entries(c).filter(([k, v]) => !igual(v, salvo[k as keyof ConfigJogo])));
    if (!Object.keys(mudanca).length) return true;
    try {
      const r = await fetch(`/api/eventos/${slug}`, { method: 'PATCH', body: JSON.stringify(mudanca) });
      const corpo = await r.json().catch(() => ({}));
      if (r.status === 401) {
        location.href = `/entrar?volta=${encodeURIComponent(location.pathname + location.search)}`;
        return false;
      }
      if (!r.ok) {
        setErro(corpo.erro ?? 'Não deu para salvar. Tente de novo.');
        return false;
      }
      setSalvo(c);
      return true;
    } catch {
      setErro('Sem conexão com o servidor. Suas escolhas continuam aqui; tente de novo.');
      return false;
    }
  }

  async function irPara(n: number) {
    if (enviando || n === passo) return;
    const problema = problemaNasRegras(c.regras);
    if (problema) return setErro(problema);
    setEnviando(true);
    setErro(null);
    const ok = await salvar();
    setEnviando(false);
    // Fica no histórico: o "voltar" do navegador volta um passo.
    if (ok) window.history.pushState(null, '', `?passo=${n}`);
  }

  async function concluir() {
    if (enviando) return;
    setEnviando(true);
    setErro(null);
    if (!(await salvar())) return setEnviando(false);
    if (impressa) return router.push(`/eventos/${slug}/sorteio`);
    if (!distribuindo && cartelas === 0) {
      try {
        const r = await fetch(`/api/eventos/${slug}/acao`, { method: 'POST', body: JSON.stringify({ acao: 'abrir-inscricoes' }) });
        const corpo = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(corpo.erro);
      } catch (e) {
        setErro(e instanceof Error && e.message && !(e instanceof TypeError) ? e.message : 'Sem conexão com o servidor. Tente de novo.');
        return setEnviando(false);
      }
    }
    router.push(`/eventos/${slug}/cartelas`);
  }

  const final: { texto: string; icone: NomeIcone; ajuda: string } = impressa
    ? { texto: 'Ir para o sorteio', icone: 'globo', ajuda: 'Com as cartelas de papel entregues, é só abrir o telão.' }
    : distribuindo || cartelas > 0
      ? { texto: 'Ver as cartelas', icone: 'cartela', ajuda: distribuindo ? 'A distribuição já está aberta.' : 'Já há cartelas entregues neste evento.' }
      : { texto: 'Iniciar distribuição de cartelas', icone: 'cartela', ajuda: 'Abre o QR code para todo mundo pegar a cartela no celular.' };

  return (
    <main className="conteudo respiro">
      <ol className="mb-8 grid grid-cols-4 gap-2" aria-label="Passos da configuração">
        {PASSOS.map((p, i) => {
          const n = i + 1;
          return (
            <li key={p.titulo}>
              <button
                type="button"
                aria-current={n === passo ? 'step' : undefined}
                onClick={() => irPara(n)}
                className="group block w-full text-left"
              >
                <span className={`block h-1.5 rounded-full ${n <= passo ? 'bg-vermelho' : 'bg-azul-claro group-hover:bg-azul-borda'}`} />
                <span className={`mt-2 block text-sm font-bold max-sm:sr-only ${n === passo ? 'text-azul' : 'text-tinta/75'}`}>
                  {n}. {p.titulo}
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      {encerrado && (
        <p className="mb-6 rounded-[14px] bg-rosa px-4 py-3 font-semibold text-vermelho-escuro">
          Este evento foi encerrado. Para jogar de novo, reabra no menu do telão.
        </p>
      )}

      {passo === 1 && <PassoCartelas {...{ c, mudar, titulo, cartelas, bolas, rodada }} aoRodadaNova={encerrado ? undefined : () => void pedirRodadaNova()} />}
      {rodadaAtual && <NovaRodada dados={rodadaAtual} aoConfirmar={comecarRodada} aoFechar={() => setRodadaAtual(null)} />}
      {passo === 2 && <PassoGlobo {...{ c, mudar, titulo }} />}
      {passo === 3 && <PassoSorteio {...{ c, mudar, titulo }} />}
      {passo === 4 && <PassoRevisao {...{ c, titulo, irPara }} />}

      <div className="fixed inset-x-0 bottom-0 z-20 border-t-2 border-azul-claro bg-white">
        <div className="conteudo flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
          {passo > 1 && (
            <button type="button" className="botao botao-claro" onClick={() => irPara(passo - 1)} disabled={enviando}>
              <Icone nome="esquerda" />
              Voltar
            </button>
          )}
          <p role={erro ? 'alert' : undefined} className={`min-w-0 flex-1 text-sm font-semibold ${erro ? 'text-vermelho-escuro' : 'text-tinta/80'}`}>
            {erro ?? (passo === PASSOS.length ? final.ajuda : '')}
          </p>
          {passo < PASSOS.length ? (
            <button type="button" className="botao botao-vermelho ml-auto px-8" onClick={() => irPara(passo + 1)} disabled={enviando}>
              {enviando ? 'Salvando…' : 'Continuar'}
              <Icone nome="direita" />
            </button>
          ) : (
            <button type="button" className="botao botao-vermelho ml-auto px-7" onClick={concluir} disabled={enviando || encerrado}>
              <Icone nome={final.icone} />
              {final.texto}
            </button>
          )}
        </div>
      </div>
    </main>
  );
}

type Passo = { c: ConfigJogo; mudar: (m: Partial<ConfigJogo>) => void; titulo: React.RefObject<HTMLHeadingElement | null> };

function Titulo({ ref, children }: { ref: Passo['titulo']; children: React.ReactNode }) {
  return (
    <h1 ref={ref} tabIndex={-1} className="text-3xl font-extrabold text-azul">
      {children}
    </h1>
  );
}

/* ───────────────────────── 1. Cartelas, bolas e prêmios ───────────────────────── */

const MODOS_NA_TELA: { modo: ConfigJogo['modo']; icone: NomeIcone; titulo: string; texto: string }[] = [
  { modo: 'celular', icone: 'celular', titulo: 'No celular', texto: 'Cada pessoa pega a sua pelo QR code. O sistema acompanha e avisa quem ganhou.' },
  { modo: 'impressa', icone: 'papel', titulo: 'Impressas', texto: 'Cartelas de papel. O sistema só sorteia; a conferência é feita no olho, pela lista de bolas.' },
];

type TipoDeCentro = 'simbolo' | 'avatar' | 'branco' | 'numero';
const tipoDoCentro = (c: Centro): TipoDeCentro => (avatarDoCentro(c) ? 'avatar' : (c as TipoDeCentro));
const CENTROS_NA_TELA: { tipo: TipoDeCentro; titulo: string; texto: string }[] = [
  { tipo: 'simbolo', titulo: 'Símbolo da Zenir', texto: 'Casa livre, já marcada.' },
  { tipo: 'avatar', titulo: 'Avatar', texto: 'Casa livre, com um desenho à escolha.' },
  { tipo: 'branco', titulo: 'Em branco', texto: 'Casa livre, sem desenho.' },
  { tipo: 'numero', titulo: 'Número', texto: 'Mais um número, que precisa sair no globo.' },
];

const SUGESTAO: Record<Premio, string> = {
  linha: 'Caixa de bombom',
  coluna: 'Panela',
  cantos: 'Panetone',
  diagonal: 'Panetone',
  'linha-coluna': 'Pix de R$ 50',
  x: 'Air fryer',
  z: 'Chocotone',
  cheia: 'Fogão',
};

type PropsCartelas = Passo & {
  cartelas: number;
  bolas: number;
  rodada: number;
  /** Abre a pergunta da rodada nova. Sem ela (evento encerrado), não há botão. */
  aoRodadaNova?: () => void;
};

function PassoCartelas({ c, mudar, titulo, cartelas, bolas, rodada, aoRodadaNova }: PropsCartelas) {
  const travado = cartelas > 0 || bolas > 0;
  const porLetra = porColuna(c.totalBolas);
  const exemplo = cartelaDeExemplo(c.totalBolas, centroLivre(c.centro));
  // Voltando para "avatar", reaparece o último escolhido.
  const [ultimoAvatar, setUltimoAvatar] = useState(avatarDoCentro(c.centro) ?? AVATAR_DO_CENTRO);
  const avatar = avatarDoCentro(c.centro);
  const tipo = tipoDoCentro(c.centro);
  function escolherCentro(t: TipoDeCentro) {
    mudar({ centro: t === 'avatar' ? `avatar:${ultimoAvatar}` : t });
  }

  const { premios, brindes, repetir, alcance } = c.regras;
  const [opcoes] = useState(() => PREMIOS.filter((p) => premios.includes(p) || !PREMIOS_ANTIGOS.includes(p)));

  // O exemplo mostra um prêmio por vez, em rodízio.
  const [vez, setVez] = useState(0);
  useEffect(() => {
    if (premios.length < 2) return;
    const t = setInterval(() => setVez((v) => v + 1), 2200);
    return () => clearInterval(t);
  }, [premios.length]);
  const mostrado = premios.length ? premios[vez % premios.length] : null;
  const casas = mostrado ? DESENHOS[mostrado][0] : [];

  const mudarRegras = (m: Partial<Regras>) => mudar({ regras: { ...c.regras, ...m } });
  function alternarPremio(p: Premio) {
    setVez(0);
    mudarRegras({ premios: PREMIOS.filter((x) => premios.includes(x) !== (x === p)) });
  }

  return (
    <div className="grid items-start gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(16rem,24rem)]">
      <div className="grid gap-9">
        <Titulo ref={titulo}>Cartelas e prêmios</Titulo>
        {travado && (
          <p className="-mt-5 max-w-2xl rounded-[14px] bg-azul-claro px-4 py-3 text-sm font-semibold">
            {cartelas > 0
              ? `${cartelas === 1 ? 'Já há 1 cartela entregue' : `Já há ${cartelas} cartelas entregues`}, então o tipo de cartela, a quantidade de bolas e o número no centro ficam como estão.`
              : 'O sorteio desta rodada já começou, então estas escolhas ficam como estão.'}
          </p>
        )}

        <fieldset disabled={travado}>
          <legend className="text-lg font-extrabold text-azul">Como são as cartelas?</legend>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {MODOS_NA_TELA.map((m) => (
              <label key={m.modo} className="escolha flex gap-4 p-4">
                <input type="radio" name="modo" className="sr-only" checked={c.modo === m.modo} onChange={() => mudar({ modo: m.modo })} />
                <Icone nome={m.icone} className="size-9" />
                <span>
                  <span className="block text-lg leading-tight font-extrabold">{m.titulo}</span>
                  <span className="mt-1 block text-sm">{m.texto}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset disabled={travado}>
          <legend className="text-lg font-extrabold text-azul">Quantas bolas no globo?</legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {Array.from({ length: (MAX_BOLAS - MIN_BOLAS) / 5 + 1 }, (_, i) => MIN_BOLAS + i * 5).map((n) => (
              <label key={n} className="escolha grid size-14 place-items-center rounded-full text-lg font-black tabular-nums">
                <input type="radio" name="bolas" className="sr-only" checked={c.totalBolas === n} onChange={() => mudar({ totalBolas: n })} />
                {n}
              </label>
            ))}
          </div>
          <p className="mt-3 text-sm text-tinta/80">
            {LETRAS.map((l, i) => `${l} de ${i * porLetra + 1} a ${(i + 1) * porLetra}`).join(', ')}.
            {impressa(c) && ' Confira se é a mesma divisão das cartelas de papel.'}
          </p>
        </fieldset>

        {/* Com cartelas de papel o centro é o que estiver impresso. */}
        {!impressa(c) && (
          <fieldset>
            <legend className="text-lg font-extrabold text-azul">O que vai no centro da cartela?</legend>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {CENTROS_NA_TELA.map((t) => (
                <label key={t.tipo} className="escolha flex flex-col items-center gap-2.5 p-4">
                  <input
                    type="radio"
                    name="centro"
                    className="sr-only"
                    checked={tipo === t.tipo}
                    // Com cartelas entregues, número no centro mudaria as próprias cartelas; o desenho pode mudar.
                    disabled={travado && (t.tipo === 'numero') !== (tipo === 'numero')}
                    onChange={() => escolherCentro(t.tipo)}
                  />
                  <span className="cartela-livre grid size-12 place-items-center rounded-[10px] bg-rosa text-xl font-black text-azul tabular-nums" aria-hidden>
                    {t.tipo === 'numero' ? cartelaDeExemplo(c.totalBolas, false)[INDICE_LIVRE] : <DesenhoDoCentro centro={t.tipo === 'avatar' ? `avatar:${ultimoAvatar}` : t.tipo} />}
                  </span>
                  <span className="text-center leading-tight">
                    <span className="block text-sm font-extrabold">{t.titulo}</span>
                    <span className="mt-1 block text-xs font-medium">{t.texto}</span>
                  </span>
                </label>
              ))}
            </div>
            {avatar && (
              <div role="radiogroup" aria-label="Avatar do centro" className="mt-4 flex max-w-2xl flex-wrap gap-2">
                {AVATARES.map((a) => (
                  <label key={a} className="escolha grid size-14 place-items-center rounded-full" title={NOME_AVATAR[a]}>
                    <input
                      type="radio"
                      name="avatar-centro"
                      className="sr-only"
                      aria-label={NOME_AVATAR[a]}
                      checked={avatar === a}
                      onChange={() => {
                        setUltimoAvatar(a);
                        mudar({ centro: `avatar:${a}` });
                      }}
                    />
                    <Avatar avatar={a} nome="" tamanho={44} />
                  </label>
                ))}
              </div>
            )}
          </fieldset>
        )}

        {/* Fora do bloco travado, para o botão funcionar. O servidor também recusa: mudar no meio reescreveria quem ganhou. */}
        {bolas > 0 && (
          <div role="note" className="-mb-5 flex max-w-2xl flex-wrap items-center gap-x-4 gap-y-2 rounded-[14px] bg-azul-claro px-4 py-3">
            <p className="min-w-0 flex-1 text-sm font-semibold">
              A rodada {rodada} já começou, então o que dá prêmio só muda numa rodada nova.
            </p>
            {aoRodadaNova && (
              <button type="button" className="botao botao-azul px-4 py-2 text-sm" onClick={aoRodadaNova}>
                Começar a rodada {rodada + 1}
              </button>
            )}
          </div>
        )}

        <fieldset disabled={bolas > 0}>
          <legend className="text-lg font-extrabold text-azul">O que dá prêmio?</legend>
          <p className="mt-1 max-w-2xl text-sm text-tinta/80">
            Marque um ou mais. Cada um é de uma pessoa só, a primeira que completar, e o sorteio continua, com as mesmas cartelas, até o próximo.
            {impressa(c) ? ' Se duas fecharem juntas, o desempate é feito no telão.' : ' Se duas pessoas fecharem na mesma bola, o telão faz o desempate.'}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {opcoes.map((p) => (
              <label key={p} className="escolha flex flex-col items-center gap-3 p-4">
                <input type="checkbox" className="sr-only" checked={premios.includes(p)} onChange={() => alternarPremio(p)} />
                <FormaPremio premio={p} />
                <span className="text-center leading-tight">
                  <span className="block text-sm font-extrabold">{NOME_PREMIO[p]}</span>
                  <span className="mt-1 block text-xs font-medium">{EXPLICA_PREMIO[p]}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        {/* Com cartelas de papel o sistema não sabe de quem é cada uma, então não tem como aplicar. */}
        {!impressa(c) && (
          <fieldset disabled={bolas > 0}>
            <legend className="text-lg font-extrabold text-azul">Quem já ganhou pode ganhar de novo?</legend>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              {REPETIR.map((r) => (
                <label key={r} className="escolha p-4">
                  <input type="radio" name="repetir" className="sr-only" checked={repetir === r} onChange={() => mudarRegras({ repetir: r })} />
                  <span className="block leading-tight font-extrabold">{NOME_REPETIR[r]}</span>
                  <span className="mt-1.5 block text-sm leading-snug font-medium">{EXPLICA_REPETIR[r]}</span>
                </label>
              ))}
            </div>
            {repetir !== 'pode' && (
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2" role="group" aria-labelledby="t-alcance">
                <span id="t-alcance" className="font-bold text-azul">
                  Onde vale o “já ganhou”?
                </span>
                {ALCANCES.map((a) => (
                  <label key={a} className="escolha px-4 py-2 text-sm font-extrabold">
                    <input type="radio" name="alcance" className="sr-only" checked={alcance === a} onChange={() => mudarRegras({ alcance: a })} />
                    {NOME_ALCANCE[a]}
                  </label>
                ))}
              </div>
            )}
          </fieldset>
        )}

        {/* Fora do bloco de cima: o nome do que se ganha pode mudar mesmo com a rodada em andamento. */}
        {premios.length > 0 && (
          <fieldset>
            <legend className="text-lg font-extrabold text-azul">O que se ganha? (opcional)</legend>
            <p className="mt-1 text-sm text-tinta/80">
              {impressa(c) ? 'Aparece no telão quando alguém bater.' : 'Aparece no telão e nos celulares quando alguém bater, com o nome de quem ganhou.'}
            </p>
            <div className="mt-3 grid max-w-2xl gap-2.5">
              {premios.map((p) => (
                <label key={p} className="grid items-center gap-x-4 gap-y-1 font-bold text-azul sm:grid-cols-[10.5rem_minmax(0,1fr)]">
                  {NOME_PREMIO[p]}
                  <input
                    className="campo py-2"
                    value={brindes[p] ?? ''}
                    onChange={(e) => mudarRegras({ brindes: { ...brindes, [p]: e.target.value } })}
                    placeholder={`Ex.: ${SUGESTAO[p]}`}
                    maxLength={MAX_BRINDE}
                  />
                </label>
              ))}
            </div>
          </fieldset>
        )}
      </div>

      <figure className="mx-auto w-full max-w-80 max-lg:order-last lg:sticky lg:top-6">
        <Cartela
          numeros={exemplo}
          centro={c.centro}
          marcados={new Set(casas.filter((i) => exemplo[i] !== 0).map((i) => exemplo[i]))}
          destaque={new Set(casas)}
        />
        <figcaption className="mt-4 text-center text-sm font-semibold">
          {mostrado ? `Exemplo: ${NOME_PREMIO[mostrado]}` : 'Escolha o que dá prêmio'}
        </figcaption>
      </figure>
    </div>
  );
}

const impressa = (c: ConfigJogo) => c.modo === 'impressa';

/* ───────────────────────── 2. Globo ───────────────────────── */

function PassoGlobo({ c, mudar, titulo }: Passo) {
  return (
    <div className="grid items-start gap-x-14 gap-y-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      <div className="grid gap-9">
        <Titulo ref={titulo}>Ritmo do globo</Titulo>
        <fieldset>
          <legend className="text-lg font-extrabold text-azul">Velocidade do giro</legend>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {VELOCIDADES.map((v) => (
              <label key={v} className="escolha px-3 py-3.5 text-center font-extrabold">
                <input type="radio" name="velocidade" className="sr-only" checked={c.velocidadeGiro === v} onChange={() => mudar({ velocidadeGiro: v })} />
                {NOME_VELOCIDADE[v]}
              </label>
            ))}
          </div>
        </fieldset>
        <Deslizante
          id="giro"
          rotulo="Duração do giro"
          ajuda="Quanto tempo o globo gira antes de soltar a bola."
          min={2000}
          valor={c.tempoGiroMs}
          aoMudar={(tempoGiroMs) => mudar({ tempoGiroMs })}
        />
        <Deslizante
          id="destaque"
          rotulo="Tempo da bola em destaque"
          ajuda={
            impressa(c)
              ? 'Quanto tempo ela fica grande ao lado do globo antes de ir para o histórico.'
              : 'Quanto tempo ela fica grande ao lado do globo. Só depois disso vai para o histórico e pode ser marcada no celular.'
          }
          min={500}
          valor={c.tempoHistoricoMs}
          aoMudar={(tempoHistoricoMs) => mudar({ tempoHistoricoMs })}
        />
      </div>
      <div>
        <Demonstracao velocidade={c.velocidadeGiro} giroMs={c.tempoGiroMs} destaqueMs={c.tempoHistoricoMs} total={c.totalBolas} />
        <p className="mt-3 text-sm text-tinta/80">
          Assim sai cada bola no telão. Neste ritmo, dá para sortear uma a cada {segundos(c.tempoGiroMs + QUEDA_MS + c.tempoHistoricoMs)}.
        </p>
      </div>
    </div>
  );
}

type PropsDeslizante = { id: string; rotulo: string; ajuda: string; min: number; valor: number; aoMudar: (v: number) => void };

function Deslizante({ id, rotulo, ajuda, min, valor, aoMudar }: PropsDeslizante) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="text-lg font-extrabold text-azul">
          {rotulo}
        </label>
        <output htmlFor={id} className="text-2xl font-black text-vermelho-escuro tabular-nums">
          {segundos(valor)}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={10000}
        step={500}
        value={valor}
        onChange={(e) => aoMudar(Number(e.target.value))}
        className="mt-3 w-full accent-vermelho"
        aria-valuetext={falado(valor)}
        aria-describedby={`${id}-ajuda`}
      />
      <p id={`${id}-ajuda`} className="mt-1 text-sm text-tinta/80">
        {ajuda}
      </p>
    </div>
  );
}

/* ───────────────────────── 3. Sorteio ───────────────────────── */

type PropsAjuste = { icone: NomeIcone; titulo: string; ajuda: string; ligado: boolean; aoMudar: (v: boolean) => void; children?: React.ReactNode };

function Ajuste({ icone, titulo, ajuda, ligado, aoMudar, children }: PropsAjuste) {
  const id = `ajuste-${icone}`;
  return (
    <section className="rounded-[24px] border-2 border-azul-claro p-5 sm:p-6">
      <div className="flex items-start gap-4">
        <span className={`grid size-12 flex-none place-items-center rounded-[14px] transition-colors ${ligado ? 'bg-azul text-white' : 'bg-azul-claro text-azul'}`}>
          <Icone nome={icone} className="size-6" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg leading-tight font-extrabold text-azul">{titulo}</h2>
          <p id={id} className="mt-1 text-sm text-tinta/80">
            {ajuda}
          </p>
        </div>
        <Interruptor ligado={ligado} aoMudar={aoMudar} rotulo={titulo} descritoPor={id} />
      </div>
      {children && <div className="mt-5 border-t-2 border-azul-claro pt-5">{children}</div>}
    </section>
  );
}

function PassoSorteio({ c, mudar, titulo }: Passo) {
  const opcoes = (nome: string, rotulo: string, lista: { valor: number; texto: string }[], atual: number, aoMudar: (v: number) => void) => (
    <fieldset className="flex flex-wrap items-center justify-between gap-3">
      <legend className="contents">
        <span className="font-bold text-azul">{rotulo}</span>
      </legend>
      <div className="flex gap-2">
        {lista.map((o) => (
          <label key={o.valor} className="escolha px-4 py-2 text-sm font-extrabold">
            <input type="radio" name={nome} className="sr-only" checked={atual === o.valor} onChange={() => aoMudar(o.valor)} />
            {o.texto}
          </label>
        ))}
      </div>
    </fieldset>
  );

  return (
    <div>
      <Titulo ref={titulo}>Durante o sorteio</Titulo>
      <div className="mt-7 grid items-start gap-5 xl:grid-cols-2">
        <div className="grid gap-5">
          <Ajuste
            icone="som"
            titulo="Narração"
            ajuda="Uma voz fala a letra e o número de cada bola."
            ligado={c.narrar}
            aoMudar={(narrarBolas) => {
              mudar({ narrar: narrarBolas });
              liberarAudio();
              // Ligou: já mostra como fica.
              if (narrarBolas) narrar('B... 7');
            }}
          >
            {c.narrar && (
              <button
                type="button"
                className="botao botao-claro px-4 py-2 text-sm"
                onClick={() => {
                  liberarAudio();
                  narrar('G... 33');
                }}
              >
                <Icone nome="jogar" className="size-4" />
                Ouvir um exemplo
              </button>
            )}
          </Ajuste>
          {!impressa(c) && (
            <Ajuste
              icone="pessoas"
              titulo="Sugestão de revisão"
              ajuda="Quando algumas pessoas deixam de marcar números que já saíram, o telão avisa no canto e sugere uma pausa."
              ligado={c.revisaoAtiva}
              aoMudar={(revisaoAtiva) => mudar({ revisaoAtiva })}
            >
              {c.revisaoAtiva &&
                opcoes(
                  'limite',
                  'Avisar a partir de',
                  [
                    { valor: 2, texto: '2 pessoas' },
                    { valor: 3, texto: '3 pessoas' },
                  ],
                  c.limiteRevisao,
                  (limiteRevisao) => mudar({ limiteRevisao }),
                )}
            </Ajuste>
          )}
        </div>
        <Ajuste
          icone="relogio"
          titulo="Sorteio automático"
          ajuda={
            c.autoAtivo
              ? 'O telão sorteia sozinho desde o começo.'
              : 'Começa desligado. Você sorteia cada bola e pode ligar o automático no meio do jogo pela tecla.'
          }
          ligado={c.autoAtivo}
          aoMudar={(autoAtivo) => mudar({ autoAtivo })}
        >
          <div className="grid gap-4">
            {opcoes(
              'intervalo',
              'Uma bola a cada',
              [
                { valor: 60, texto: '1 minuto' },
                { valor: 120, texto: '2 minutos' },
              ],
              c.autoIntervaloS,
              (autoIntervaloS) => mudar({ autoIntervaloS }),
            )}
            <CampoTecla rotulo="Tecla para pausar e ligar o automático" valor={c.teclaAuto} ocupada={c.teclaSortear} aoMudar={(teclaAuto) => mudar({ teclaAuto })} />
            <CampoTecla rotulo="Tecla para sortear uma bola" valor={c.teclaSortear} ocupada={c.teclaAuto} aoMudar={(teclaSortear) => mudar({ teclaSortear })} />
            <p className="text-sm text-tinta/80">Clique na tecla e aperte a nova. O botão de avançar de um passador de slides também sorteia.</p>
          </div>
        </Ajuste>
      </div>
    </div>
  );
}

/* ───────────────────────── 4. Revisão ───────────────────────── */

function PassoRevisao({ c, titulo, irPara }: { c: ConfigJogo; titulo: Passo['titulo']; irPara: (n: number) => void }) {
  const blocos: { passo: number; itens: [string, string][] }[] = [
    {
      passo: 1,
      itens: [
        ['Cartelas', impressa(c) ? 'Impressas em papel' : 'No celular, por QR code'],
        ['Bolas no globo', String(c.totalBolas)],
        ...(impressa(c) ? [] : ([['Centro da cartela', maiuscula(nomeDoCentro(c.centro))]] as [string, string][])),
        ['Dá prêmio', nomesDosPremios(c.regras.premios)],
        ...c.regras.premios.flatMap((p): [string, string][] => (c.regras.brindes[p]?.trim() ? [[`Prêmio: ${NOME_PREMIO[p]}`, c.regras.brindes[p]]] : [])),
        ...(impressa(c)
          ? []
          : ([
              ['Quem já ganhou', NOME_REPETIR[c.regras.repetir]],
              ...(c.regras.repetir === 'pode' ? [] : [['O “já ganhou” vale', NOME_ALCANCE[c.regras.alcance]]]),
            ] as [string, string][])),
      ],
    },
    {
      passo: 2,
      itens: [
        ['Velocidade do giro', NOME_VELOCIDADE[c.velocidadeGiro]],
        ['Duração do giro', segundos(c.tempoGiroMs)],
        ['Bola em destaque', segundos(c.tempoHistoricoMs)],
      ],
    },
    {
      passo: 3,
      itens: [
        ['Narração', c.narrar ? 'Ligada' : 'Desligada'],
        ...(impressa(c)
          ? []
          : ([['Sugestão de revisão', c.revisaoAtiva ? `A partir de ${c.limiteRevisao} pessoas` : 'Desligada']] as [string, string][])),
        [
          'Sorteio automático',
          c.autoAtivo ? `Ligado, uma bola a cada ${c.autoIntervaloS / 60} min` : 'Começa desligado',
        ],
        ['Teclas', `${nomeDaTecla(c.teclaSortear)} sorteia, ${nomeDaTecla(c.teclaAuto)} liga e pausa o automático`],
      ],
    },
  ];
  return (
    <div>
      <Titulo ref={titulo}>Tudo certo?</Titulo>
      <div className="mt-7 grid items-start gap-5 lg:grid-cols-3">
        {blocos.map((b) => (
          <section key={b.passo} className="superficie p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-extrabold text-azul">{PASSOS[b.passo - 1].titulo}</h2>
              <button type="button" className="botao bg-white px-3 py-1.5 text-sm text-azul hover:bg-rosa" onClick={() => irPara(b.passo)}>
                <Icone nome="lapis" className="size-4" />
                Mudar
              </button>
            </div>
            <dl className="mt-4 grid gap-3.5">
              {b.itens.map(([nome, valor]) => (
                <div key={nome}>
                  <dt className="text-sm text-tinta/80">{nome}</dt>
                  <dd className="font-extrabold text-azul first-letter:uppercase">{valor}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </div>
  );
}
