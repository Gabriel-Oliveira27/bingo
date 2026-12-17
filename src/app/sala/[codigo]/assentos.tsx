'use client';

import { useLayoutEffect, useRef } from 'react';
import { FrenteCarta, VersoCarta } from '@/components/carta-baralho';
import { Pedra, VersoPedra } from '@/components/pedra';
import { ladosDe } from '@/domain/jogos/domino';
import { achou } from '@/domain/jogos/forca';
import { cartaDe } from '@/domain/jogos/pife';
import type { EstadoSala } from '@/server/salas';
import type { Lance } from '../encenacao';
import { falas } from './frases';
import { Figura, useSegundos } from './lugares';
import { ondeEsta, voar } from './voar';

/** Onde senta cada um, no sentido do jogo: o próximo fica à esquerda, e em duplas o parceiro fica de frente. */
const POSICOES: Record<number, string[]> = {
  1: ['topo'],
  2: ['esquerda', 'direita'],
  3: ['esquerda', 'topo', 'direita'],
  4: ['esquerda', 'topo-esquerda', 'topo-direita', 'direita'],
  5: ['esquerda', 'topo-esquerda', 'topo', 'topo-direita', 'direita'],
};

type Props = { sala: EstadoSala; lance: Lance | null; versao: number };

/** Os outros jogadores em volta da mesa, cada um com a mão virada para ele. Quem só assiste vê todo mundo. */
export function Assentos({ sala, lance, versao }: Props) {
  const { lugares, eu } = sala;
  const outros = lugares.map((_, i) => (i + (eu ?? -1) + 1) % lugares.length).filter((n) => n !== eu);
  const posicoes = POSICOES[outros.length];
  const balao = falas(sala);
  return (
    <ul className="assentos" data-fileira={!posicoes} style={{ '--outros': outros.length } as React.CSSProperties} aria-label="Quem está na mesa">
      {outros.map((n, i) => (
        <li key={lugares[n].id} className="assento" data-pos={posicoes?.[i] ?? 'topo'} data-time={sala.opcoes.duplas ? n % 2 : undefined} aria-current={sala.vez === n ? 'true' : undefined}>
          <Placa sala={sala} n={n} versao={versao} balao={balao[n]} />
          {sala.jogo === 'forca' ? <Ditas sala={sala} n={n} /> : <Leque sala={sala} n={n} lance={lance?.lugar === n ? lance : null} />}
        </li>
      ))}
    </ul>
  );
}

type PropsPlaca = { sala: EstadoSala; n: number; versao: number; balao?: string | null };

/** O desenho, o nome e os pontos de um lugar. Na vez dele, brilha e o anel em volta é o tempo que falta. */
export function Placa({ sala, n, versao, balao }: PropsPlaca) {
  const l = sala.lugares[n];
  const vez = sala.vez === n;
  const segundos = useSegundos(sala.fase === 'jogando' && vez ? sala.restanteMs : null, versao);
  const naMao = sala.jogo === 'forca' ? null : (sala.partida?.quantas[n] ?? 0);
  const coisa = sala.jogo === 'domino' ? ['pedra', 'pedras'] : ['carta', 'cartas'];
  const ultima = sala.jogo === 'domino' && naMao === 1 && !sala.partida?.fim;
  const fala = balao ?? (l.ausente ? 'Ausente' : ultima ? 'Última pedra!' : null);
  return (
    <div className="placa" data-lugar={n} data-vez={vez} data-ausente={l.ausente} data-time={sala.opcoes.duplas ? n % 2 : undefined}>
      <span className="placa-figura" data-pressa={segundos !== null && segundos <= 10} style={{ '--falta': segundos === null ? 1 : (segundos * 1000) / sala.vezMs } as React.CSSProperties}>
        <Figura lugar={l} n={n} />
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
            <b data-caneta={n % 6}>{d.letra}</b>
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
  /** A carta que ele pegou do lixo todo mundo viu: sai de lá de frente e vira no caminho. */
  const doLixo = lance && lance.tipo === 'comprou' && 'de' in lance && lance.de === 'lixo' ? lance.ficha : null;

  useLayoutEffect(() => {
    if (lance?.tipo !== 'comprou' || !caixa.current) return;
    const veio = ondeEsta(doLixo === null ? '[data-monte]' : '[data-lixo]');
    const novas = [...caixa.current.children].slice('quantas' in lance ? -lance.quantas : -1) as HTMLElement[];
    if (veio) novas.forEach((el, i) => voar(el, veio, { atraso: i * 130, duracao: 'quantas' in lance ? 460 : 600, arco: 0.35, vira: doLixo !== null }));
    // Uma vez por lance.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lance?.n]);

  return (
    <div ref={caixa} key={sala.rodada} className="leque" data-jogo={sala.jogo} data-mao={n} data-aberto={!!reveladas} style={{ '--passo': Math.min(0.86, 4.2 / Math.max(1, quantas)) } as React.CSSProperties} aria-hidden>
      {Array.from({ length: quantas }, (_, i) => {
        const x = reveladas?.[i] ?? (i === quantas - 1 ? doLixo : null);
        return (
          <span key={i} className="leque-item" style={{ '--i': i } as React.CSSProperties}>
            {/* De costas é o lado certo do leque: a frente só existe quando dá para saber qual é. */}
            <span className="vira" data-virada={!!reveladas}>
              <span className="vira-frente">{domino ? <VersoPedra /> : <VersoCarta />}</span>
              {x !== null && <span className="vira-costas">{domino ? <Pedra cima={ladosDe(x)[0]} baixo={ladosDe(x)[1]} /> : <FrenteCarta carta={cartaDe(x)} />}</span>}
            </span>
          </span>
        );
      })}
    </div>
  );
}
