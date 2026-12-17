'use client';

import { useEffect, useState } from 'react';
import { Produto } from '@/components/desenhos';
import type { EstadoSala } from '@/server/salas';
import { falas, plural } from './frases';

type LugarVisto = EstadoSala['lugares'][number];

/** O desenho de cada um: o produto, quando é o computador, ou a inicial do nick. */
export function Figura({ lugar, n }: { lugar: LugarVisto; n: number }) {
  return (
    <span className="lugar-figura" data-cor={n % 6} aria-hidden>
      {lugar.figura !== null ? <Produto nivel={lugar.figura} /> : [...lugar.nome][0].toLocaleUpperCase('pt-BR')}
    </span>
  );
}

/** Os segundos que faltam, contando entre uma consulta e outra. */
export function useSegundos(restanteMs: number | null, versao: number) {
  const [fim, setFim] = useState<number | null>(null);
  const [agora, setAgora] = useState(0);
  // O prazo só muda quando a sala muda: acertar a cada consulta faria o relógio pular.
  useEffect(() => {
    setAgora(performance.now());
    setFim(restanteMs === null ? null : performance.now() + restanteMs);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [versao, restanteMs === null]);
  useEffect(() => {
    if (fim === null) return;
    const t = setInterval(() => setAgora(performance.now()), 250);
    return () => clearInterval(t);
  }, [fim]);
  return fim === null ? null : Math.max(0, Math.ceil((fim - agora) / 1000));
}

/** Quem está à mesa, a partir de quem joga depois de mim, com pontos, cartas na mão, a vez e o relógio. */
export function Lugares({ sala }: { sala: EstadoSala }) {
  const { lugares, eu, vez, placar, partida, opcoes } = sala;
  const segundos = useSegundos(sala.fase === 'jogando' ? sala.restanteMs : null, sala.versao);
  const balao = falas(sala);
  const ordem = lugares.map((_, i) => (i + (eu ?? -1) + 1) % lugares.length);
  return (
    <ul className="lugares" style={{ '--lugares': lugares.length } as React.CSSProperties} aria-label="Quem está na mesa">
      {ordem.map((n) => {
        const l = lugares[n];
        const naMao = partida?.quantas[n] ?? 0;
        return (
          <li key={l.id} className="lugar" data-vez={vez === n} data-ausente={l.ausente} data-time={opcoes.duplas ? n % 2 : undefined} aria-current={vez === n ? 'true' : undefined}>
            <Figura lugar={l} n={n} />
            <span className="min-w-0">
              <b className="lugar-nome">{n === eu ? 'Você' : l.nome}</b>
              <span className="lugar-numeros">
                {placar[n] ?? 0} pts
                {n !== eu && sala.fase === 'jogando' && (
                  <span title={sala.jogo === 'domino' ? 'Pedras na mão' : 'Cartas na mão'}>
                    <i className="lugar-ponto not-italic"> · </i>
                    {plural(naMao, sala.jogo === 'domino' ? 'pedra' : 'carta', sala.jogo === 'domino' ? 'pedras' : 'cartas')}
                  </span>
                )}
              </span>
            </span>
            {vez === n && segundos !== null && (
              <span className="lugar-relogio" data-pressa={segundos <= 10} aria-label={`Faltam ${segundos} segundos`}>
                {segundos}
              </span>
            )}
            {(balao[n] ?? (l.ausente ? 'Ausente' : null)) && <span className="lugar-fala">{balao[n] ?? 'Ausente'}</span>}
          </li>
        );
      })}
    </ul>
  );
}
