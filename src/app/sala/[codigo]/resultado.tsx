'use client';

import { useId } from 'react';
import { FrenteCarta } from '@/components/carta-baralho';
import { FrenteZas } from '@/components/carta-zas';
import { Dialogo } from '@/components/dialogo';
import { Confete } from '@/components/enfeites';
import { PlacaZenir } from '@/components/marca';
import { Pedra } from '@/components/pedra';
import { Titulo } from '@/components/titulo';
import { BATIDAS, ladosDe } from '@/domain/jogos/domino';
import { achou, ESCONDIDAS_PARA_DOBRAR } from '@/domain/jogos/forca';
import { cartaDe, type Ficha } from '@/domain/jogos/pife';
import type { ChaveReacao } from '@/domain/reacoes';
import type { EstadoSala } from '@/server/salas';
import { nomesDo, pontos, timeDe } from './frases';
import { Figura, useSegundos } from './lugares';
import { BalaoReacao, BotaoReagir } from './reacoes';

type Props = {
  sala: EstadoSala;
  ocupado: boolean;
  pedir: (pedido: { tipo: string }) => void;
  reagir: (qual: ChaveReacao) => void;
  aoFechar: () => void;
};

/** Fim da rodada ou da partida: quem levou, como, o que sobrou na mão de cada um e o placar. É a hora de reagir. */
export function Resultado({ sala, ocupado, pedir, reagir, aoFechar }: Props) {
  const id = useId();
  const segundos = useSegundos(sala.restanteMs, sala.versao);
  const fim = sala.partida?.fim;
  if (!fim) return null;
  const acabou = sala.fase === 'fim';
  const { eu } = sala;
  const forca = sala.jogo === 'forca' ? sala.partida! : null;
  const ganhei = eu !== null && fim.lugar !== null && timeDe(sala, fim.lugar).some((l) => l.n === eu);
  const quem = fim.lugar === null ? '' : nomesDo(sala, fim.lugar);
  const varios = fim.lugar !== null && timeDe(sala, fim.lugar).length > 1;
  const maiuscula = (t: string) => t.charAt(0).toLocaleUpperCase('pt-BR') + t.slice(1);
  const titulo = acabou
    ? `${maiuscula(quem)} ${varios ? 'ganharam' : 'ganhou'} a partida`
    : fim.lugar === null
      ? forca
        ? 'A forca ganhou'
        : sala.jogo === 'zas'
          ? 'O jogo travou'
          : 'O jogo fechou'
      : `${fim.lugar === eu ? 'Você' : sala.lugares[fim.lugar].nome} ${oQueFez(sala)}`;
  const pronto = eu !== null && sala.lugares[eu].pronto;

  return (
    <Dialogo titulo={id} aoFechar={aoFechar} escuro={!(acabou && ganhei)} className="max-w-xl" atras={acabou && ganhei && <Confete quantidade={110} />}>
      <h2 id={id} className="text-center text-[clamp(1.6rem,7vw,2.3rem)] leading-tight font-black text-balance text-vermelho">
        {acabou && ganhei && !varios ? <Titulo nome="ganhou" altura="3.200rem" className="mx-auto" /> : titulo}
      </h2>
      <p className="mt-1.5 text-center text-lg leading-snug font-semibold text-balance">{comoFoi(sala)}</p>

      {forca && (
        <p className="resultado-palavra">
          <span>{forca.dica || 'A palavra'}</span>
          <b>{forca.palavra}</b>
        </p>
      )}
      {'grupos' in fim && (
        <div className="resultado-grupos">
          {fim.grupos.map((g, i) => (
            <Cartas key={i} fichas={emFila(g)} />
          ))}
        </div>
      )}

      <ol className="mt-4 grid gap-1.5">
        {sala.lugares
          .map((l, n) => ({ l, n }))
          .sort((a, b) => sala.placar[b.n] - sala.placar[a.n])
          .map(({ l, n }) => (
            <li key={l.id} className="resultado-linha" data-ganhou={fim.lugar !== null && timeDe(sala, fim.lugar).some((x) => x.n === n)}>
              <span className="relative flex-none">
                <Figura lugar={l} n={n} />
                <BalaoReacao lugar={n} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate leading-tight font-extrabold">{n === eu ? 'Você' : l.nome}</span>
                {'somas' in fim ? (
                  fim.maos[n].length > 0 && (
                    <span className="resultado-sobras">
                      {fim.maos[n].map((p) => (
                        <Pedra key={p} cima={ladosDe(p)[0]} baixo={ladosDe(p)[1]} className="h-7 w-3.5" />
                      ))}
                      <span className="ml-1 text-sm font-bold">{fim.somas[n]}</span>
                    </span>
                  )
                ) : 'bateu' in fim ? (
                  fim.maos[n].length > 0 && (
                    <span className="resultado-sobras resultado-zas">
                      {fim.maos[n].slice(0, 12).map((f) => (
                        <span key={f} className="carta">
                          <FrenteZas ficha={f} />
                        </span>
                      ))}
                      <span className="ml-1.5 text-sm font-bold">{fim.maos[n].length}</span>
                    </span>
                  )
                ) : forca ? (
                  <span className="resultado-ditas">
                    {n === forca.autor && 'Pôs a palavra'}
                    {forca.ditas
                      .filter((d) => d.lugar === n)
                      .map((d) => (
                        <b key={d.letra} data-caneta={n % 10} data-errou={!achou(forca.casas, d.letra)}>
                          {d.letra}
                        </b>
                      ))}
                    {fim.lugar === n && 'como' in fim && fim.como === 'chute' && 'Chutou a palavra'}
                  </span>
                ) : (
                  <span className="block text-sm">{n === fim.lugar ? 'Fechou o jogo' : sala.lugares[n].pronto ? 'Pronto' : ' '}</span>
                )}
              </span>
              <span className="text-right text-2xl leading-none font-black tabular-nums">
                {sala.placar[n]}
                <span className="block text-xs font-bold">{sala.placar[n] === 1 ? 'ponto' : 'pontos'}</span>
              </span>
            </li>
          ))}
      </ol>

      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {eu === null ? null : acabou ? (
          <>
            <button type="button" className="botao botao-vermelho px-6" disabled={ocupado} onClick={() => pedir({ tipo: 'de-novo' })}>
              Jogar de novo
            </button>
            <button type="button" className="botao botao-claro" disabled={ocupado} onClick={() => pedir({ tipo: 'sair' })}>
              Sair da sala
            </button>
          </>
        ) : (
          <button type="button" className="botao botao-vermelho px-6" disabled={ocupado || pronto} onClick={() => pedir({ tipo: 'continuar' })}>
            {pronto ? 'Esperando os outros' : 'Próxima rodada'}
            {segundos !== null && ` (${segundos})`}
          </button>
        )}
        <button type="button" className="botao botao-claro" onClick={aoFechar}>
          Ver a mesa
        </button>
        {eu !== null && <BotaoReagir reagir={reagir} acima botao="botao-claro px-3.5" />}
      </div>
      <p className="mt-4 border-t-2 border-azul-claro pt-3 text-center">
        <PlacaZenir className="p-0! text-base" />
      </p>
    </Dialogo>
  );
}

/** O que quem levou a rodada fez, depois do nome. */
function oQueFez(sala: EstadoSala) {
  const fim = sala.partida!.fim!;
  if ('como' in fim) return fim.como === 'letra' ? 'completou a palavra!' : fim.como === 'chute' ? 'matou a palavra!' : 'levou a rodada';
  if ('bateu' in fim) return fim.bateu ? 'bateu!' : 'levou a rodada';
  return 'grupos' in fim || fim.batida ? 'bateu!' : 'levou a rodada';
}

function comoFoi(sala: EstadoSala) {
  const fim = sala.partida!.fim!;
  if ('como' in fim) {
    if (fim.como === 'enforcou') return fim.lugar === null ? 'O boneco ficou pronto e ninguém leva.' : `Ninguém adivinhou, e o ponto é de quem pôs a palavra.`;
    if (fim.como === 'letra') return `Achou a última letra: ${pontos(fim.pontos)}.`;
    return fim.pontos > 1 ? `Chutou com ${ESCONDIDAS_PARA_DOBRAR} letras ou mais escondidas: ${pontos(fim.pontos)}.` : `Chutou certo: ${pontos(fim.pontos)}.`;
  }
  if ('bateu' in fim) {
    if (fim.bateu) return `Ficou sem cartas: ${pontos(fim.pontos)}.`;
    const travou = 'Acabaram as cartas para comprar e ninguém tinha o que jogar';
    return fim.lugar === null ? `${travou}. As menores mãos empataram: ninguém leva.` : `${travou}. Quem tinha menos cartas leva ${pontos(fim.pontos)}.`;
  }
  if ('grupos' in fim) {
    const como = fim.sobra === null ? 'Com as dez cartas' : fim.foraDaVez ? 'Com a carta do lixo, fora da vez' : 'Com as nove cartas em jogo';
    return `${como}: ${pontos(fim.pontos)}.`;
  }
  if (fim.batida) return `${BATIDAS[fim.batida].nome}: ${pontos(fim.pontos)}.`;
  return fim.lugar === null ? 'Ninguém tinha o que jogar e as menores mãos empataram: ninguém leva.' : `O jogo fechou e ${nomesDo(sala, fim.lugar)} tinha a menor mão: ${pontos(fim.pontos)}.`;
}

/** Trinca na ordem dos naipes, sequência na ordem dos números. O ás em cima vai para o fim. */
function emFila(grupo: Ficha[]) {
  const valor = (f: Ficha) => cartaDe(f) % 13;
  const alto = grupo.some((f) => valor(f) === 12) && grupo.some((f) => valor(f) === 0);
  const peso = (f: Ficha) => (alto && valor(f) === 0 ? 13 : valor(f));
  return [...grupo].sort((a, b) => peso(a) - peso(b) || cartaDe(a) - cartaDe(b));
}

function Cartas({ fichas }: { fichas: Ficha[] }) {
  return (
    <span className="resultado-cartas">
      {fichas.map((f) => (
        <span key={f} className="carta">
          <FrenteCarta carta={cartaDe(f)} />
        </span>
      ))}
    </span>
  );
}
