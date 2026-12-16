'use client';

import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { FrenteCarta, SimboloNaipe, VersoCarta } from '@/components/carta-baralho';
import { Icone } from '@/components/icones';
import { prepararSons, somCarta, somNaBase, somVenceuGrande } from '@/components/sons';
import {
  comprar,
  darCartas,
  dica as acharDica,
  ganhou,
  grupoDa,
  melhorDestino,
  mesaValida,
  mover,
  NAIPES,
  nomeDaCarta,
  passoFinal,
  podeMover,
  podeTerminar,
  valorDe,
  type Carta,
  type Compra,
  type Destino,
  type Dica,
  type Mesa,
} from '@/domain/jogos/paciencia';
import { Escolha, FimDeJogo, Moldura } from '../moldura';
import { guardar, ler, lerRecorde, relogio, semMovimento, tentarRecorde, useAviso, useCronometro } from '../partida';
import { Cascata } from './cascata';
import { areaDe, dispor, medir, type Medidas } from './disposicao';

/** O mesmo tempo de .carta em jogos.css. */
const MOVER_MS = 260;
const OPCOES = [
  { valor: '1', nome: 'Compra 1' },
  { valor: '3', nome: 'Compra 3' },
] as const;
const CARTAS = Array.from({ length: 52 }, (_, i) => i);

/** `inicio`: a mesa como foi dada, para recomeçar com as mesmas cartas. Partidas guardadas antes disso não têm. */
type Partida = { mesa: Mesa; segundos: number; inicio?: Mesa };
const partidaValida = (x: unknown): x is Partida => {
  const p = x as Partida;
  return mesaValida(p?.mesa) && Number.isInteger(p.segundos) && (p.inicio === undefined || mesaValida(p.inicio));
};
const chaveRecorde = (compra: Compra) => `paciencia:compra-${compra}`;

export function TelaPaciencia() {
  const [mesa, setMesa] = useState<Mesa | null>(null);
  const [inicio, setInicio] = useState<Mesa | undefined>(undefined);
  /** Para desfazer. Um jogo novo também entra aqui: se foi sem querer, dá para voltar. */
  const [passado, setPassado] = useState<Partida[]>([]);
  const [medidas, setMedidas] = useState<Medidas | null>(null);
  const [terminando, setTerminando] = useState(false);
  const [pista, setPista] = useState<Dica | null>(null);
  const [recorde, setRecorde] = useState<number | null>(null);
  const [vitoria, setVitoria] = useState<{ recorde: boolean; painel: boolean } | null>(null);
  const [foco, setFoco] = useState<Carta | null>(null);
  const sugestao = useMemo(() => (mesa && !ganhou(mesa) ? acharDica(mesa) : null), [mesa]);
  const semSaida = !!mesa && !sugestao && !terminando && !ganhou(mesa) && !podeTerminar(mesa);
  const [travou, fecharTravou] = useAviso(semSaida, 900);
  const [segundos, setSegundos] = useCronometro(!!mesa && mesa.jogadas > 0 && !ganhou(mesa) && !travou);

  const palco = useRef<HTMLDivElement>(null);
  const cartas = useRef(new Map<Carta, HTMLElement>());
  const arrastou = useRef(false);
  const soltarArrasto = useRef<(() => void) | null>(null);
  const timerZ = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const timerPista = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  /** Faz a próxima arrumação parecer que as cartas estão sendo dadas. */
  const dando = useRef(false);

  const onde = useMemo(() => (mesa && medidas ? dispor(mesa, medidas) : null), [mesa, medidas]);

  /* ── Tamanho da mesa e partida guardada ── */

  useLayoutEffect(() => {
    const el = palco.current!;
    const ver = () => setMedidas(medir(el.clientWidth, el.clientHeight));
    ver();
    const olho = new ResizeObserver(ver);
    olho.observe(el);
    return () => olho.disconnect();
  }, []);

  const comecar = useCallback(
    (dada: Mesa) => {
      soltarArrasto.current?.();
      dando.current = true;
      setMesa(dada);
      setInicio(dada);
      setSegundos(0);
      setTerminando(false);
      setVitoria(null);
      setPista(null);
      setFoco(null);
      setRecorde(lerRecorde(chaveRecorde(dada.compra)));
      somCarta(3);
    },
    [setSegundos],
  );

  const abriu = useRef(false);
  useEffect(() => {
    if (abriu.current) return;
    abriu.current = true;
    const guardada = ler('paciencia:partida', partidaValida);
    if (guardada && !ganhou(guardada.mesa)) {
      setMesa(guardada.mesa);
      setInicio(guardada.inicio);
      setSegundos(guardada.segundos);
      setRecorde(lerRecorde(chaveRecorde(guardada.mesa.compra)));
    } else comecar(darCartas(1));
  }, [comecar, setSegundos]);

  // Guarda a cada jogada, com o tempo daquele momento.
  const tempo = useRef(0);
  useEffect(() => {
    tempo.current = segundos;
  }, [segundos]);
  useEffect(() => {
    if (mesa) guardar('paciencia:partida', ganhou(mesa) ? null : { mesa, segundos: tempo.current, inicio });
  }, [mesa, inicio]);

  /* ── Cartas no lugar ── */

  /** Leva cada carta para o lugar dela. As que se mexem passam por cima das outras até chegar. */
  const assentar = useCallback(() => {
    if (!onde || !mesa || !medidas) return;
    const dar = dando.current && !semMovimento();
    dando.current = false;
    if (dar) {
      for (const el of cartas.current.values()) {
        el.style.transition = 'none';
        el.style.transform = `translate3d(${medidas.x(0)}px, 0, 0)`;
      }
      // Aplica a posição de saída antes de animar.
      void palco.current?.offsetHeight;
    }
    const ordem = new Map(mesa.colunas.flatMap((col, n) => col.cartas.map((c, i) => [c, i * 7 + n] as const)));
    let demora = 0;
    for (const [carta, l] of onde) {
      const el = cartas.current.get(carta);
      if (!el) continue;
      const atraso = dar ? (ordem.get(carta) ?? 0) * 13 : 0;
      const para = `translate3d(${l.x}px, ${l.y}px, 0)`;
      const mexe = el.style.transform !== para;
      el.style.transition = '';
      el.style.transitionDelay = `${atraso}ms`;
      el.style.transform = para;
      el.style.zIndex = String(mexe ? 200 + l.z : l.z);
      if (mexe) demora = Math.max(demora, atraso + MOVER_MS);
    }
    clearTimeout(timerZ.current);
    timerZ.current = setTimeout(() => {
      for (const [carta, l] of onde) {
        const el = cartas.current.get(carta);
        if (!el) continue;
        el.style.zIndex = String(l.z);
        el.style.transitionDelay = '';
      }
    }, demora + 20);
  }, [onde, mesa, medidas]);

  useLayoutEffect(assentar, [assentar]);
  useEffect(
    () => () => {
      clearTimeout(timerZ.current);
      clearTimeout(timerPista.current);
      soltarArrasto.current?.();
    },
    [],
  );

  /* ── Jogadas ── */

  const jogar = useCallback(
    (nova: Mesa | null) => {
      if (!mesa || !nova) return false;
      setPassado((p) => [...p.slice(-400), { mesa, segundos: -1 }]);
      setMesa(nova);
      setPista(null);
      const subiu = nova.bases.findIndex((b, n) => b.length > mesa.bases[n].length);
      if (ganhou(nova)) {
        const bateu = tentarRecorde(chaveRecorde(nova.compra), tempo.current, 'menor');
        if (bateu) setRecorde(tempo.current);
        setTerminando(false);
        setVitoria({ recorde: bateu, painel: semMovimento() });
        setTimeout(somVenceuGrande, MOVER_MS);
      } else if (subiu >= 0) somNaBase(nova.bases[subiu].length);
      else somCarta(Math.max(1, Math.min(3, nova.descarte.length - mesa.descarte.length)));
      return true;
    },
    [mesa],
  );

  /** Sem lugar para ir: a carta balança. */
  function negar(carta: Carta) {
    const el = cartas.current.get(carta)?.firstElementChild;
    el?.animate?.([{ translate: '0' }, { translate: '-5% 0' }, { translate: '5% 0' }, { translate: '0' }], { duration: semMovimento() ? 0 : 220 });
  }

  function tocar(carta: Carta) {
    if (!mesa || terminando || !grupoDa(mesa, carta).length) return;
    prepararSons('paciencia');
    setFoco(carta);
    const destino = melhorDestino(mesa, carta);
    if (!destino || !jogar(mover(mesa, carta, destino))) negar(carta);
  }

  function comprarDoMonte() {
    if (!mesa || terminando || travou) return;
    prepararSons('paciencia');
    jogar(comprar(mesa));
  }

  function desfazer() {
    const antes = passado.at(-1);
    if (!antes || terminando) return;
    setPassado(passado.slice(0, -1));
    setMesa(antes.mesa);
    setPista(null);
    setVitoria(null);
    // Voltou para a partida que tinha sido trocada por um jogo novo.
    if (antes.segundos >= 0) {
      setInicio(antes.inicio);
      setSegundos(antes.segundos);
      setRecorde(lerRecorde(chaveRecorde(antes.mesa.compra)));
    }
    somCarta();
  }

  function trocarPor(dada: Mesa) {
    prepararSons('paciencia');
    const vale = mesa && mesa.jogadas > 0 && !ganhou(mesa);
    setPassado(vale ? [{ mesa, segundos, inicio }] : []);
    comecar(dada);
  }
  const jogoNovo = (compra: Compra) => trocarPor(darCartas(compra));

  function pedirDica() {
    if (!mesa || terminando) return;
    setPista(sugestao);
    clearTimeout(timerPista.current);
    timerPista.current = setTimeout(() => setPista(null), 2400);
  }

  useEffect(() => {
    if (!terminando || !mesa) return;
    const t = setTimeout(() => jogar(passoFinal(mesa)), 75);
    return () => clearTimeout(t);
  }, [terminando, mesa, jogar]);

  /* ── Arrastar ── */

  function pegar(e: React.PointerEvent) {
    arrastou.current = false;
    const alvo = (e.target as HTMLElement).closest<HTMLElement>('[data-carta]');
    if (!alvo || e.button !== 0 || !mesa || !onde || !medidas || terminando || soltarArrasto.current) return;
    const carta = Number(alvo.dataset.carta);
    const grupo = grupoDa(mesa, carta);
    if (!grupo.length) return;
    const [x0, y0] = [e.clientX, e.clientY];
    const dedo = e.pointerId;
    const daqui = onde.get(carta)!;

    const mexer = (m: PointerEvent) => {
      if (m.pointerId !== dedo) return;
      const [dx, dy] = [m.clientX - x0, m.clientY - y0];
      if (!arrastou.current && Math.hypot(dx, dy) < 6) return;
      arrastou.current = true;
      clearTimeout(timerZ.current);
      grupo.forEach((c, i) => {
        const el = cartas.current.get(c)!;
        const l = onde.get(c)!;
        el.dataset.arrastando = 'true';
        el.style.transition = 'none';
        el.style.transform = `translate3d(${l.x + dx}px, ${l.y + dy}px, 0)`;
        el.style.zIndex = String(500 + i);
      });
    };
    const limpar = () => {
      window.removeEventListener('pointermove', mexer);
      window.removeEventListener('pointerup', largar);
      window.removeEventListener('pointercancel', cancelar);
      for (const c of grupo) delete cartas.current.get(c)?.dataset.arrastando;
      soltarArrasto.current = null;
    };
    const cancelar = (m?: PointerEvent) => {
      if (m && m.pointerId !== dedo) return;
      limpar();
      if (arrastou.current) assentar();
    };
    const largar = (m: PointerEvent) => {
      if (m.pointerId !== dedo) return;
      limpar();
      if (!arrastou.current) return;
      const x = daqui.x + m.clientX - x0;
      const y = daqui.y + m.clientY - y0;
      // Vale o destino permitido que a carta mais cobre.
      let melhor: { destino: Destino; area: number } | null = null;
      const destinos: Destino[] = [...NAIPES.map((_, n) => ({ tipo: 'base' as const, n })), ...mesa.colunas.map((_, n) => ({ tipo: 'coluna' as const, n }))];
      for (const destino of destinos) {
        if (!podeMover(mesa, carta, destino)) continue;
        const a = areaDe(destino, mesa, onde, medidas);
        const largura = Math.min(x + medidas.c, a.x + a.largura) - Math.max(x, a.x);
        const altura = Math.min(y + medidas.c * 1.4, a.y + a.altura) - Math.max(y, a.y);
        const area = largura > 0 && altura > 0 ? largura * altura : 0;
        if (area > (melhor?.area ?? 0)) melhor = { destino, area };
      }
      if (!melhor || !jogar(mover(mesa, carta, melhor.destino))) assentar();
    };
    window.addEventListener('pointermove', mexer);
    window.addEventListener('pointerup', largar);
    window.addEventListener('pointercancel', cancelar);
    soltarArrasto.current = () => cancelar();
    prepararSons('paciencia');
  }

  /* ── Teclado ── */

  /** Setas andam até a carta mais próxima naquele lado; 1 a 7 levam a carta para a coluna. */
  function teclaNaCarta(e: React.KeyboardEvent) {
    const carta = Number((e.target as HTMLElement).closest<HTMLElement>('[data-carta]')?.dataset.carta ?? NaN);
    if (Number.isNaN(carta) || !mesa || !onde || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^[1-7]$/.test(e.key) && !terminando) {
      if (!jogar(mover(mesa, carta, { tipo: 'coluna', n: Number(e.key) - 1 }))) negar(carta);
      return;
    }
    const lado = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!lado) return;
    e.preventDefault();
    const aqui = onde.get(carta)!;
    let perto: { carta: Carta; longe: number } | null = null;
    for (const [c, l] of onde) {
      if (c === carta || !grupoDa(mesa, c).length) continue;
      const [dx, dy] = [l.x - aqui.x, l.y - aqui.y];
      const adiante = dx * lado[0] + dy * lado[1];
      if (adiante <= 1) continue;
      const longe = adiante + 2.5 * Math.abs(dx * lado[1] + dy * lado[0]);
      if (!perto || longe < perto.longe) perto = { carta: c, longe };
    }
    if (!perto) return;
    setFoco(perto.carta);
    cartas.current.get(perto.carta)?.focus();
  }

  const atalhos = useRef<Record<string, () => void>>({});
  useEffect(() => {
    atalhos.current = { z: desfazer, h: pedirDica, c: comprarDoMonte };
  });
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      const letra = e.key.toLowerCase();
      if (e.altKey || ((e.ctrlKey || e.metaKey) && letra !== 'z')) return;
      if (!atalhos.current[letra]) return;
      e.preventDefault();
      atalhos.current[letra]();
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, []);

  /* ── Vitória ── */

  // A cascata tem uns segundos só dela; depois o resultado aparece por cima.
  const comCascata = !!vitoria && !vitoria.painel;
  useEffect(() => {
    if (!comCascata) return;
    const t = setTimeout(() => setVitoria((v) => v && { ...v, painel: true }), 4200);
    return () => clearTimeout(t);
  }, [comCascata]);
  const [origemCascata, setOrigemCascata] = useState<{ x: number; y: number }[] | null>(null);
  const temVitoria = !!vitoria;
  useEffect(() => {
    if (!temVitoria || !medidas || semMovimento()) return setOrigemCascata(null);
    const t = setTimeout(() => {
      const r = palco.current!.getBoundingClientRect();
      setOrigemCascata(NAIPES.map((_, n) => ({ x: r.left + medidas.x(3 + n), y: r.top })));
    }, MOVER_MS);
    const doBaralho = cartas.current;
    return () => {
      clearTimeout(t);
      doBaralho.forEach((el) => (el.style.opacity = ''));
    };
    // Só quando ganha ou sai da vitória: mudar o tamanho da janela não recomeça a cascata.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [temVitoria]);

  /* ── Tela ── */

  const marcaRecorde = { rotulo: 'Recorde', valor: recorde === null ? '–' : relogio(recorde) };
  const pontaDe = (d: Destino) => (d.tipo === 'base' ? mesa?.bases[d.n].at(-1) : mesa?.colunas[d.n].cartas.at(-1));
  const pistaCartas = pista?.tipo === 'mover' && mesa ? [...grupoDa(mesa, pista.carta), pontaDe(pista.destino)] : [];
  const pistaVazia = pista?.tipo === 'mover' && pontaDe(pista.destino) === undefined ? `${pista.destino.tipo}-${pista.destino.n}` : null;
  const noTeclado = foco !== null && mesa && grupoDa(mesa, foco).length ? foco : (mesa?.colunas.find((c) => c.cartas.length)?.cartas.at(-1) ?? null);
  const vaga = (n: number, naColuna: boolean) =>
    medidas ? { transform: `translate3d(${medidas.x(n)}px, ${naColuna ? medidas.yColunas : 0}px, 0)` } : undefined;

  return (
    <>
      <Moldura
        jogo="paciencia"
        placar={[
          { rotulo: 'Tempo', valor: relogio(segundos) },
          { rotulo: 'Jogadas', valor: String(mesa?.jogadas ?? 0) },
          marcaRecorde,
        ]}
        novo={{ rotulo: ['Novo', 'jogo'], aoClicar: () => jogoNovo(mesa?.compra ?? 1) }}
        acoes={
          <>
            <Escolha rotulo="Quantas cartas comprar" opcoes={OPCOES} valor={mesa?.compra === 3 ? '3' : '1'} aoMudar={(v) => jogoNovo(v === '3' ? 3 : 1)} />
            <button type="button" className="botao botao-vidro px-3.5 py-2.5" onClick={desfazer} disabled={!passado.length || terminando || !!vitoria}>
              <Icone nome="desfazer" className="size-4.5" />
              <span className="max-sm:sr-only">Desfazer</span>
            </button>
            <button type="button" className="botao botao-vidro px-3.5 py-2.5" onClick={pedirDica} disabled={!sugestao || terminando}>
              <Icone nome="dica" className="size-4.5" />
              <span className="max-sm:sr-only">Dica</span>
            </button>
          </>
        }
        rodape={
          mesa && podeTerminar(mesa) && !terminando ? (
            <button
              type="button"
              className="botao botao-branco"
              onClick={() => {
                prepararSons('paciencia');
                setTerminando(true);
              }}
            >
              Todas as cartas abertas: terminar sozinho
            </button>
          ) : semSaida ? (
            <p role="status" className="text-base font-bold text-white">
              Não há mais jogada que ajude. Desfaça algumas ou comece um jogo novo.
            </p>
          ) : (
            <>
              <p className="so-mouse">Clique na carta e ela vai para o melhor lugar, ou arraste. C compra, Z desfaz e H mostra uma dica.</p>
              <p className="so-toque">Toque na carta e ela vai para o melhor lugar, ou arraste.</p>
            </>
          )
        }
      >
        <div
          ref={palco}
          className="mesa"
          style={{ '--c': `${medidas?.c ?? 0}px` } as React.CSSProperties}
          onPointerDown={pegar}
          onKeyDown={teclaNaCarta}
          onClick={(e) => {
            const alvo = (e.target as HTMLElement).closest<HTMLElement>('[data-carta]');
            if (alvo && !arrastou.current) tocar(Number(alvo.dataset.carta));
            arrastou.current = false;
          }}
        >
          {medidas && mesa && (
            <>
              {NAIPES.map((naipe, n) => (
                <div key={naipe} className="vaga" style={vaga(3 + n, false)} data-pista={pistaVazia === `base-${n}`}>
                  <SimboloNaipe naipe={naipe} className="vaga-naipe" />
                </div>
              ))}
              {mesa.colunas.map((_, n) => (
                <div key={n} className="vaga" style={vaga(n, true)} data-pista={pistaVazia === `coluna-${n}`} />
              ))}
              <div className="vaga" style={vaga(0, false)}>
                {mesa.descarte.length > 0 && <Icone nome="novaRodada" className="vaga-voltar" />}
              </div>
              {CARTAS.map((carta) => {
                const l = onde!.get(carta)!;
                const solta = l.aberta && grupoDa(mesa, carta).length > 0;
                return (
                  <CartaDaMesa
                    key={carta}
                    carta={carta}
                    aberta={l.aberta}
                    solta={solta}
                    noTeclado={carta === noTeclado}
                    pista={pistaCartas.includes(carta)}
                    guardar={cartas.current}
                  />
                );
              })}
              <button
                type="button"
                className="monte"
                style={vaga(0, false)}
                data-pista={pista?.tipo === 'comprar'}
                disabled={!mesa.monte.length && !mesa.descarte.length}
                aria-label={mesa.monte.length ? `Comprar do monte, ${mesa.monte.length} ${mesa.monte.length === 1 ? 'carta' : 'cartas'}` : 'Virar o descarte de volta para o monte'}
                onClick={comprarDoMonte}
              />
            </>
          )}
        </div>
      </Moldura>
      {vitoria && origemCascata && medidas && (
        <Cascata
          bases={origemCascata}
          c={medidas.c}
          aoSair={(carta) => {
            const el = cartas.current.get(carta);
            if (el) el.style.opacity = '0';
          }}
        />
      )}
      {vitoria?.painel && mesa && (
        <FimDeJogo
          confete={false}
          numeros={[{ rotulo: 'Tempo', valor: relogio(segundos) }, { rotulo: 'Jogadas', valor: String(mesa.jogadas) }, marcaRecorde]}
          recorde={vitoria.recorde}
          fechar="Ver a mesa"
          aoFechar={() => setVitoria(null)}
          acoes={
            <button type="button" className="botao botao-vermelho px-6 py-3" onClick={() => jogoNovo(mesa.compra)}>
              <Icone nome="novaRodada" className="size-4.5" />
              Jogar de novo
            </button>
          }
        >
          As 52 cartas estão no lugar.
        </FimDeJogo>
      )}
      {travou && mesa && (
        <FimDeJogo
          titulo="Você perdeu"
          numeros={[
            { rotulo: 'Cartas no lugar', valor: `${mesa.bases.reduce((s, b) => s + b.length, 0)} de 52` },
            { rotulo: 'Tempo', valor: relogio(segundos) },
            { rotulo: 'Jogadas', valor: String(mesa.jogadas) },
            marcaRecorde,
          ]}
          recorde={false}
          fechar="Voltar para a mesa"
          aoFechar={fecharTravou}
          acoes={
            <>
              <button type="button" className="botao botao-vermelho px-6 py-3" onClick={() => jogoNovo(mesa.compra)}>
                <Icone nome="novaRodada" className="size-4.5" />
                Jogar de novo
              </button>
              {inicio && (
                <button type="button" className="botao botao-claro px-5 py-3" onClick={() => trocarPor(inicio)}>
                  Repetir estas cartas
                </button>
              )}
            </>
          }
        >
          Não há mais jogada que ajude. Se quiser insistir, volte para a mesa e desfaça algumas.
        </FimDeJogo>
      )}
    </>
  );
}

type PropsCarta = {
  carta: Carta;
  aberta: boolean;
  /** Pode sair do lugar. */
  solta: boolean;
  noTeclado: boolean;
  pista: boolean;
  guardar: Map<Carta, HTMLElement>;
};

/** Uma carta. O lugar dela na mesa é posto por `assentar`, fora do React, para o arrasto não desenhar tudo de novo. */
const CartaDaMesa = memo(function CartaDaMesa({ carta, aberta, solta, noTeclado, pista, guardar }: PropsCarta) {
  return (
    <button
      ref={(el) => {
        if (el) guardar.set(carta, el);
        else guardar.delete(carta);
      }}
      type="button"
      className="carta"
      data-carta={carta}
      data-aberta={aberta}
      data-solta={solta}
      data-pista={pista}
      data-figura={valorDe(carta) > 10}
      tabIndex={noTeclado ? 0 : -1}
      aria-hidden={!aberta}
      aria-label={aberta ? nomeDaCarta(carta) : undefined}
    >
      <span className="carta-giro">
        <FrenteCarta carta={carta} />
        <VersoCarta />
      </span>
    </button>
  );
});
