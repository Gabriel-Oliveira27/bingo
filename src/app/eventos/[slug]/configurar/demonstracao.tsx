'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Bola } from '@/components/bola';
import { Icone } from '@/components/icones';
import { IDA_MS, PalcoGlobo, type FasePalco } from '@/components/palco-globo';
import { QUEDA_MS, type Velocidade } from '@/domain/jogo';

type Props = { velocidade: Velocidade; giroMs: number; destaqueMs: number; total: number };
type Cena = { fase: FasePalco; ate: number };
const PARADO: Cena = { fase: { tipo: 'parado' }, ate: 0 };
const NO_HISTORICO = 4;

const segundos = (ms: number) => `${(ms / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} s`;

/** O telão em miniatura: sorteia uma bola de mentira com o ritmo escolhido, toda vez que ele muda. */
export function Demonstracao({ velocidade, giroMs, destaqueMs, total }: Props) {
  const [cena, setCena] = useState<Cena>(PARADO);
  const [historico, setHistorico] = useState<number[]>([]);
  const [vez, setVez] = useState(0);
  const destino = useRef<HTMLDivElement>(null);
  const { fase } = cena;
  const fora = useRef<number[]>([]);
  fora.current = historico;

  const rodar = useCallback(() => {
    const livres = Array.from({ length: total }, (_, i) => i + 1).filter((n) => !fora.current.includes(n));
    const numero = livres[Math.floor(Math.random() * livres.length)];
    const inicio = performance.now();
    setVez((v) => v + 1);
    setCena({ fase: { tipo: 'girando', sorteio: { numero, inicio, giroMs, velocidade } }, ate: inicio + giroMs + QUEDA_MS });
  }, [velocidade, giroMs, total]);

  // Mudou o ritmo: para o que estava passando e mostra de novo, depois que a pessoa solta o controle.
  useEffect(() => {
    setCena(PARADO);
    setHistorico((h) => h.filter((n) => n <= total));
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setTimeout(rodar, 600);
    return () => clearTimeout(t);
  }, [rodar, destaqueMs, total]);

  useEffect(() => {
    if (fase.tipo === 'parado') return;
    const t = setTimeout(
      () => {
        if (fase.tipo === 'girando') {
          const { numero } = fase.sorteio;
          setCena({ fase: { tipo: 'destaque', numero, duranteMs: destaqueMs, doCopinho: true }, ate: cena.ate + destaqueMs });
        } else if (fase.tipo === 'destaque') {
          setCena({ fase: { tipo: 'indo', numero: fase.numero }, ate: performance.now() + IDA_MS });
        } else {
          setHistorico((h) => [fase.numero, ...h].slice(0, NO_HISTORICO));
          setCena(PARADO);
        }
      },
      Math.max(0, cena.ate - performance.now()),
    );
    return () => clearTimeout(t);
  }, [cena, fase, destaqueMs]);

  const numeros = useMemo(() => {
    const sairam = new Set(historico);
    if (fase.tipo === 'destaque' || fase.tipo === 'indo') sairam.add(fase.numero);
    return Array.from({ length: total }, (_, i) => i + 1).filter((n) => !sairam.has(n));
  }, [historico, fase, total]);

  const etapas = [
    { nome: 'Gira e solta a bola', ms: giroMs + QUEDA_MS, feita: fase.tipo === 'destaque' || fase.tipo === 'indo', agora: fase.tipo === 'girando' },
    { nome: 'Em destaque', ms: destaqueMs, feita: fase.tipo === 'indo', agora: fase.tipo === 'destaque' },
  ];

  return (
    <div className="no-vermelho overflow-hidden rounded-[24px] bg-azul text-white">
      <div className="aspect-[16/10] px-4 pt-4">
        <PalcoGlobo numeros={numeros} total={total} fase={fase} destino={destino} />
      </div>
      <div className="historico" style={{ '--vaga': '3rem', padding: '0.7rem 1.1rem' } as React.CSSProperties}>
        <div className="historico-trilho">
          <div ref={destino} className="historico-vaga" aria-hidden />
          <ol
            className="historico-lista"
            data-abrindo={fase.tipo === 'indo'}
            style={{ '--ida': `${IDA_MS}ms` } as React.CSSProperties}
            aria-label="Histórico de exemplo"
          >
            {historico.map((n, i) => (
              <li key={n} data-ultima={i === 0 && fase.tipo !== 'indo'}>
                <Bola numero={n} total={total} tamanho="var(--vaga)" />
              </li>
            ))}
          </ol>
        </div>
        <button type="button" className="botao botao-vidro flex-none px-4 py-2 text-sm" onClick={rodar} disabled={fase.tipo !== 'parado'}>
          <Icone nome="jogar" className="size-4" />
          Ver de novo
        </button>
      </div>
      {/* Quanto cada parte leva, na mesma escala. */}
      <div key={vez} className="flex gap-1.5 bg-tinta px-4.5 pb-4 text-sm font-bold">
        {etapas.map((e) => (
          <div key={e.nome} style={{ flexGrow: e.ms, flexBasis: 0 }} className="min-w-19">
            <div className="h-2 overflow-hidden rounded-full bg-white/20">
              <i
                className={`block h-full origin-left rounded-full bg-white ${e.agora ? 'ritmo-enche' : e.feita ? '' : 'scale-x-0'}`}
                style={{ animationDuration: `${e.ms}ms` }}
              />
            </div>
            <p className="mt-1.5 leading-tight">
              <span className="block text-white/85">{e.nome}</span>
              {segundos(e.ms)}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
