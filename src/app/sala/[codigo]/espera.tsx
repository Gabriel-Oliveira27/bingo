'use client';

import { useEffect, useState } from 'react';
import { Icone } from '@/components/icones';
import { TituloJogo, useNomes } from '@/components/nomes-dos-jogos';
import { lerRegras, resumoDasRegras } from '@/domain/jogos/zas';
import type { ChaveReacao } from '@/domain/reacoes';
import { NOME_SITE, NOMES_PADRAO } from '@/domain/site';
import type { EstadoSala } from '@/server/salas';
import { CampoNick, useNick } from '../nick';
import { plural, pontos } from './frases';
import { Figura, useSegundos } from './lugares';
import { BalaoReacao, BotaoReagir } from './reacoes';

type Props = {
  sala: EstadoSala;
  endereco: string;
  qrSvg: string;
  nickSugerido: string;
  ocupado: boolean;
  entrar: (nick: string) => void;
  pedir: (pedido: { tipo: string; [campo: string]: unknown }) => void;
  reagir: (qual: ChaveReacao) => void;
};

/** Antes de começar: o convite de um lado e a mesa enchendo do outro. */
export function Espera({ sala, endereco, qrSvg, nickSugerido, ocupado, entrar, pedir, reagir }: Props) {
  const { lugares, opcoes, eu } = sala;
  const cuido = eu !== null && lugares[eu].anfitriao;
  const segundos = useSegundos(sala.restanteMs, sala.versao);
  const vagas = opcoes.vagas - lugares.length;
  return (
    <main className="conteudo sala-espera">
      <div className="sala-espera-topo">
        <TituloJogo jogo={sala.jogo} altura="clamp(1.750rem, 1.250rem + 1.600vw, 3rem)" />
        <p className="font-semibold text-white/90">
          {plural(opcoes.vagas, 'lugar', 'lugares')}
          {opcoes.duplas && ', em duplas'}, até {pontos(opcoes.ate)}
          {opcoes.turma && '. A turma põe as palavras'}
          {sala.jogo === 'zas' && `. ${resumoDasRegras(lerRegras(opcoes.regras)).join('. ')}`}
        </p>
      </div>

      {eu === null ? (
        <Entrada sala={sala} nickSugerido={nickSugerido} ocupado={ocupado} entrar={entrar} />
      ) : (
        <Convite codigo={sala.codigo} endereco={endereco} qrSvg={qrSvg} jogo={sala.jogo} />
      )}

      <section aria-labelledby="t-mesa" className="sala-espera-mesa">
        <div className="flex items-center justify-between gap-3">
          <h2 id="t-mesa" className="text-xl font-extrabold">
            Na mesa
          </h2>
          {eu !== null && <BotaoReagir reagir={reagir} />}
        </div>
        <ul className="mt-3 grid gap-2" aria-live="polite">
          {lugares.map((l, n) => (
            <li key={l.id} className="surgir flex items-center gap-3 rounded-[14px] bg-white/12 py-2 pr-2 pl-2.5">
              <span className="relative flex-none">
                <Figura lugar={l} n={n} />
                <BalaoReacao lugar={n} />
              </span>
              <span className="min-w-0 flex-1 truncate font-extrabold">
                {l.nome}
                {n === eu && <span className="font-semibold text-white/80"> (você)</span>}
              </span>
              {opcoes.duplas && <span className="rounded-[6px] bg-white/15 px-2 py-0.5 text-sm font-bold">Dupla {(n % 2) + 1}</span>}
              {l.anfitriao && <span className="rounded-[6px] bg-ouro px-2 py-0.5 text-sm font-extrabold text-tinta">Abriu a sala</span>}
              {cuido && n !== eu && (
                <button type="button" className="botao botao-vidro p-2" disabled={ocupado} aria-label={`Tirar ${l.nome} da sala`} title="Tirar da sala" onClick={() => pedir({ tipo: 'tirar', lugar: l.id })}>
                  <Icone nome="fechar" className="size-4" />
                </button>
              )}
            </li>
          ))}
          {Array.from({ length: vagas }, (_, i) => (
            <li key={i} className="rounded-[14px] border-2 border-dashed border-white/30 px-4 py-3 font-semibold text-white/75">
              Lugar vago
            </li>
          ))}
        </ul>

        <div className="mt-5" role="status">
          {segundos !== null ? (
            <p className="text-lg font-extrabold">Mesa cheia. Começa em {segundos}…</p>
          ) : eu === null ? null : cuido ? (
            <>
              <p className="text-white/90">Quando a mesa encher, o jogo começa sozinho. Se preferir, comece já:</p>
              <div className="mt-3 flex flex-wrap gap-2 *:flex-1 *:basis-44">
                <button type="button" className="botao botao-vermelho" disabled={ocupado} onClick={() => pedir({ tipo: 'comecar', completar: true })}>
                  Completar com o computador
                </button>
                {lugares.length > 1 && (
                  <button type="button" className="botao botao-vidro" disabled={ocupado} onClick={() => pedir({ tipo: 'comecar' })}>
                    Começar só com {lugares.length}
                  </button>
                )}
              </div>
            </>
          ) : (
            <p className="text-white/90">O jogo começa sozinho quando a mesa encher, ou quando {lugares.find((l) => l.anfitriao)?.nome} começar.</p>
          )}
        </div>
        {eu !== null && (
          <button type="button" className="mt-5 font-bold text-white/85 underline-offset-4 hover:underline" disabled={ocupado} onClick={() => pedir({ tipo: 'sair' })}>
            Sair da sala
          </button>
        )}
      </section>
    </main>
  );
}

/** Quem chegou pelo convite: só o nick. */
export function Entrada({ sala, nickSugerido, ocupado, entrar }: Pick<Props, 'sala' | 'nickSugerido' | 'ocupado' | 'entrar'>) {
  const [nick, setNick, guardarNick] = useNick(nickSugerido);
  const dono = sala.lugares.find((l) => l.anfitriao && l.pessoa)?.nome;
  if (!sala.cabe)
    return (
      <section className="no-claro sala-cartao">
        <h2 className="text-xl font-extrabold text-azul">A mesa está cheia</h2>
        <p className="mt-1">Dá para assistir por aqui. Se alguém sair, aparece um lugar para você.</p>
      </section>
    );
  return (
    <form
      className="no-claro sala-cartao"
      onSubmit={(e) => {
        e.preventDefault();
        guardarNick();
        entrar(nick);
      }}
    >
      <h2 className="text-xl leading-tight font-extrabold text-balance text-azul">{dono ? `${dono} chamou você para jogar` : 'Tem lugar na mesa'}</h2>
      <p className="mt-1 mb-4">
        {sala.fase === 'espera' ? 'Ponha um nick e entre. Não precisa de cadastro.' : `O jogo já começou. Ponha um nick e assuma o lugar de um computador, com ${sala.jogo === 'forca' ? 'os pontos' : 'as cartas e os pontos'} dele.`}
      </p>
      <CampoNick nick={nick} aoMudar={setNick} autoFocus />
      <button type="submit" className="botao botao-vermelho mt-4 w-full text-lg" disabled={ocupado}>
        Entrar na mesa
      </button>
    </form>
  );
}

/** Como o jogo entra na frase do convite ("Vem jogar dominó!"). Com outro nome, vai o nome. */
const NO_CONVITE: Record<EstadoSala['jogo'], string> = { domino: 'dominó', pife: 'Pife', forca: 'forca', zas: 'Zás' };

function Convite({ codigo, endereco, qrSvg, jogo }: { codigo: string; endereco: string; qrSvg: string; jogo: EstadoSala['jogo'] }) {
  const nomeDe = useNomes();
  const noConvite = nomeDe(jogo) === NOMES_PADRAO[jogo] ? NO_CONVITE[jogo] : nomeDe(jogo);
  const [aviso, setAviso] = useState<string | null>(null);
  const [compartilha, setCompartilha] = useState(false);
  useEffect(() => setCompartilha(typeof navigator.share === 'function'), []);
  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 4000);
    return () => clearTimeout(t);
  }, [aviso]);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(endereco);
      setAviso('Link copiado. Mande para a turma.');
    } catch {
      setAviso('O navegador não deixou copiar. Selecione o endereço aqui embaixo.');
    }
  }
  return (
    <section aria-labelledby="t-convite" className="no-claro sala-cartao sala-convite">
      <div className="sala-convite-qr" dangerouslySetInnerHTML={{ __html: qrSvg }} />
      <div className="min-w-0">
        <h2 id="t-convite" className="text-xl leading-tight font-extrabold text-azul">
          Chame a turma
        </h2>
        <p className="mt-1 leading-snug">Quem abrir o link ou ler o QR code só precisa pôr um nick.</p>
        <p className="mt-3 text-sm font-bold text-azul">Código da sala</p>
        <p className="text-[clamp(1.75rem,9cqi,2.75rem)] leading-none font-black tracking-[0.12em] text-vermelho">{codigo}</p>
      </div>
      <div className="sala-convite-link">
        <div className="flex flex-wrap gap-2 *:flex-1 *:basis-36">
          <button type="button" className="botao botao-azul" onClick={copiar}>
            <Icone nome="copiar" />
            Copiar link
          </button>
          {compartilha && (
            <button
              type="button"
              className="botao botao-claro"
              onClick={() => void navigator.share({ title: NOME_SITE, text: `Vem jogar ${noConvite}! Sala ${codigo}`, url: endereco }).catch(() => {})}
            >
              <Icone nome="convidar" />
              Mandar convite
            </button>
          )}
        </div>
        <p className="mt-2 text-sm font-semibold break-all text-tinta/80 select-all" role={aviso ? 'status' : undefined}>
          {aviso && <span className="block font-bold text-azul select-none">{aviso}</span>}
          {endereco.replace(/^https?:\/\//, '')}
        </p>
      </div>
    </section>
  );
}
