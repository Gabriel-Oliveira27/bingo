'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { FrenteCarta, VersoCarta } from '@/components/carta-baralho';
import { FrenteZas } from '@/components/carta-zas';
import { Icone } from '@/components/icones';
import { useNomes } from '@/components/nomes-dos-jogos';
import { Pedra, VersoPedra } from '@/components/pedra';
import { ladosDe } from '@/domain/jogos/domino';
import { achou } from '@/domain/jogos/forca';
import { cartaDe } from '@/domain/jogos/pife';
import { anterior } from '@/domain/jogos/zas';
import type { EstadoSala } from '@/server/salas';
import type { Lance } from '../encenacao';
import { SeloDoBloqueio } from './efeitos-zas';
import { falas } from './frases';
import { Figura, useSegundos } from './lugares';
import { pertoDaVez } from './perto-da-vez';
import { BalaoReacao } from './reacoes';
import { maoDe, ondeEsta, voar } from './voar';

/** Onde senta cada um, no sentido do jogo: o próximo fica à esquerda, e em duplas o parceiro fica de frente. */
const POSICOES: Record<number, string[]> = {
  1: ['topo'],
  2: ['esquerda', 'direita'],
  3: ['esquerda', 'topo', 'direita'],
  4: ['esquerda', 'topo-esquerda', 'topo-direita', 'direita'],
  5: ['esquerda', 'topo-esquerda', 'topo', 'topo-direita', 'direita'],
};

type Props = { sala: EstadoSala; lance: Lance | null; versao: number };

/**
 * Os outros jogadores em volta da mesa, cada um com a mão virada para ele. Quem só assiste vê todo mundo. Passando de cinco,
 * ficam todos lá em cima, em fileira; no celular em pé, só os que estão perto da vez, e um botão mostra o resto.
 */
export function Assentos({ sala, lance, versao }: Props) {
  const { lugares, eu } = sala;
  const outros = lugares.map((_, i) => (i + (eu ?? -1) + 1) % lugares.length).filter((n) => n !== eu);
  const posicoes = POSICOES[outros.length];
  const balao = falas(sala);
  const [todos, setTodos] = useState(false);
  const perto = posicoes ? null : pertoDaVez(outros, sala.vez, eu);
  return (
    <ul
      className="assentos"
      data-fileira={!posicoes}
      data-todos={todos}
      style={{ '--outros': outros.length, '--colunas': Math.ceil((outros.length + 1) / 2) } as React.CSSProperties}
      aria-label="Quem está na mesa"
    >
      {outros.map((n, i) => (
        <li
          key={lugares[n].id}
          className="assento"
          data-pos={posicoes?.[i] ?? 'topo'}
          data-perto={perto?.includes(n) || undefined}
          data-time={sala.opcoes.duplas ? n % 2 : undefined}
          style={perto ? ({ '--perto': perto.indexOf(n) } as React.CSSProperties) : undefined}
          aria-current={sala.vez === n ? 'true' : undefined}
        >
          {sala.jogo === 'forca' ? (
            <>
              <Placa sala={sala} n={n} versao={versao} balao={balao[n]} />
              <Ditas sala={sala} n={n} />
            </>
          ) : sala.jogo === 'domino' ? (
            <>
              <Placa sala={sala} n={n} versao={versao} balao={balao[n]} />
              <Leque sala={sala} n={n} lance={lance} />
            </>
          ) : (
            // No Pife e no Zás as cartas ficam pequenas, no canto do desenho.
            <Placa sala={sala} n={n} versao={versao} balao={balao[n]}>
              <Leque sala={sala} n={n} lance={lance} />
              <SeloDoBloqueio lance={lance} n={n} />
            </Placa>
          )}
        </li>
      ))}
      {perto && (
        <li className="assentos-mais">
          <button type="button" aria-expanded={todos} onClick={() => setTodos((t) => !t)} aria-label={todos ? 'Mostrar só quem está perto da vez' : `Mostrar todos os ${lugares.length} da mesa`}>
            <b>{todos ? <Icone nome="fechar" className="size-[45%]" /> : `+${outros.length - perto.length}`}</b>
            <span>{lugares.length} na mesa</span>
          </button>
        </li>
      )}
    </ul>
  );
}

type PropsPlaca = { sala: EstadoSala; n: number; versao: number; balao?: string | null; children?: React.ReactNode };

/**
 * O desenho, o nome e os pontos de um lugar. Na vez dele, brilha e o anel em volta é o tempo que falta. O que vier dentro
 * (as cartas, no Pife e no Zás) fica no canto do desenho.
 */
export function Placa({ sala, n, versao, balao, children }: PropsPlaca) {
  const l = sala.lugares[n];
  const vez = sala.vez === n;
  const nomeDe = useNomes();
  const segundos = useSegundos(sala.fase === 'jogando' && vez ? sala.restanteMs : null, versao);
  const naMao = sala.jogo === 'forca' ? null : (sala.partida?.quantas[n] ?? 0);
  const coisa = sala.jogo === 'domino' ? ['pedra', 'pedras'] : ['carta', 'cartas'];
  // No dominó e no Zás, todo mundo fica sabendo quando alguém está a uma peça de bater. No Zás, a mesa grita o nome do jogo.
  const ultima = (sala.jogo === 'domino' || sala.jogo === 'zas') && naMao === 1 && !sala.partida?.fim;
  const fala = balao ?? (l.ausente ? 'Ausente' : ultima ? (sala.jogo === 'domino' ? 'Última pedra!' : `${nomeDe(sala.jogo)}!`) : null);
  return (
    <div className="placa" data-lugar={n} data-vez={vez} data-ausente={l.ausente} data-time={sala.opcoes.duplas ? n % 2 : undefined}>
      <span className="placa-figura" data-pressa={segundos !== null && segundos <= 10} style={{ '--falta': segundos === null ? 1 : (segundos * 1000) / sala.vezMs } as React.CSSProperties}>
        <Figura lugar={l} n={n} />
        {children}
        <BalaoReacao lugar={n} />
        {segundos !== null && (
          <span className="placa-segundos" aria-label={`Faltam ${segundos} segundos`}>
            {segundos}
          </span>
        )}
        {naMao !== null && (
          <span className="placa-mao" title={`${naMao} ${naMao === 1 ? coisa[0] : coisa[1]} na mão`}>
            <i data-jogo={sala.jogo} aria-hidden />
            {naMao}
            <span className="sr-only"> {naMao === 1 ? coisa[0] : coisa[1]} na mão</span>
          </span>
        )}
      </span>
      <span className="placa-texto">
        <b>{n === sala.eu ? 'Você' : l.nome}</b>
        <span>{sala.placar[n] ?? 0} pts</span>
      </span>
      {fala && (
        <span key={fala} className="placa-fala" data-alerta={ultima && !balao}>
          {fala}
        </span>
      )}
    </div>
  );
}

/** As letras que ele já disse nesta rodada, em papeizinhos na cor da caneta dele. Riscadas, as que não tinham. */
function Ditas({ sala, n }: { sala: Extract<EstadoSala, { jogo: 'forca' }>; n: number }) {
  const { ditas, casas } = sala.partida!;
  return (
    <div key={sala.rodada} className="ditas" data-mao={n} aria-hidden>
      {ditas
        .filter((d) => d.lugar === n)
        .map((d) => (
          <span key={d.letra} data-errou={!achou(casas, d.letra)}>
            <b data-caneta={n % 10}>{d.letra}</b>
          </span>
        ))}
    </div>
  );
}

/** A mão de alguém, de costas, aberta em leque. O que ele compra voa até aqui; no fim da rodada, as peças viram. */
function Leque({ sala, n, lance }: { sala: Exclude<EstadoSala, { jogo: 'forca' }>; n: number; lance: Lance | null }) {
  const caixa = useRef<HTMLDivElement>(null);
  const p = sala.partida;
  const domino = sala.jogo === 'domino';
  const reveladas = p?.fim ? p.fim.maos[n] : null;
  const quantas = reveladas?.length ?? p?.quantas[n] ?? 0;
  const deste = lance?.lugar === n ? lance : null;
  /** A carta que ele pegou do lixo todo mundo viu: sai de lá de frente e vira no caminho. */
  const doLixo = deste && deste.tipo === 'comprou' && 'de' in deste && deste.de === 'lixo' ? deste.ficha : null;
  /** No Zás, a mão que o 7 ou o 0 deu a ele: o lugar de quem ela era. */
  const trouxe =
    sala.jogo === 'zas' && lance?.tipo === 'baixou' && p
      ? lance.rodou
        ? anterior({ sentido: (p as { sentido?: 1 | -1 }).sentido, maos: p.quantas }, n)
        : lance.lugar === n
          ? lance.trocou
          : lance.trocou === n
            ? lance.lugar
            : undefined
      : undefined;

  useLayoutEffect(() => {
    if (!caixa.current) return;
    if (trouxe !== undefined) {
      // Depois que o 7 ou o 0 pousa, a mão inteira chega de quem era: da minha, sai de onde ela está.
      const veio = trouxe === sala.eu ? ondeEsta('.sala-mao .pife-mao') : maoDe(trouxe);
      if (veio) [...caixa.current.children].forEach((el, i) => voar(el as HTMLElement, veio, { atraso: 520 + i * 40, duracao: 540, arco: 0.35 }));
      return;
    }
    if (deste?.tipo !== 'comprou') return;
    const veio = ondeEsta(doLixo === null ? '[data-monte]' : '[data-lixo]');
    const novas = [...caixa.current.children].slice('quantas' in deste ? -deste.quantas : -1) as HTMLElement[];
    if (veio) novas.forEach((el, i) => voar(el, veio, { atraso: i * 130, duracao: 'quantas' in deste ? 460 : 600, arco: 0.35, vira: doLixo !== null }));
    // Uma vez por lance.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lance?.n]);

  return (
    <div ref={caixa} key={sala.rodada} className="leque" data-jogo={sala.jogo} data-mao={n} data-aberto={!!reveladas} style={{ '--passo': Math.min(0.86, 4.2 / Math.max(1, quantas)), '--quantas': Math.max(1, quantas) } as React.CSSProperties} aria-hidden>
      {Array.from({ length: quantas }, (_, i) => {
        const x = reveladas?.[i] ?? (i === quantas - 1 ? doLixo : null);
        return (
          <span key={i} className="leque-item" style={{ '--i': i } as React.CSSProperties}>
            {/* De costas é o lado certo do leque: a frente só existe quando dá para saber qual é. */}
            <span className="vira" data-virada={!!reveladas}>
              <span className="vira-frente">{domino ? <VersoPedra /> : <VersoCarta />}</span>
              {x !== null && (
                <span className="vira-costas">
                  {domino ? <Pedra cima={ladosDe(x)[0]} baixo={ladosDe(x)[1]} /> : sala.jogo === 'zas' ? <FrenteZas ficha={x} /> : <FrenteCarta carta={cartaDe(x)} />}
                </span>
              )}
            </span>
          </span>
        );
      })}
    </div>
  );
}
