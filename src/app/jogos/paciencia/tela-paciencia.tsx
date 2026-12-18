'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SimboloNaipe } from '@/components/carta-baralho';
import { Icone } from '@/components/icones';
import { prepararSons, somCarta, somNaBase, somVenceuGrande } from '@/components/sons';
import { NAIPES, todas, type Carta } from '@/domain/jogos/baralho';
import {
  comprar,
  darCartas,
  dica as acharDica,
  ganhou,
  grupoDa,
  melhorDestino,
  mesaValida,
  mover,
  passoFinal,
  podeMover,
  podeTerminar,
  type Compra,
  type Destino,
  type Dica,
  type Mesa,
} from '@/domain/jogos/paciencia';
import { CartaDaMesa, MOVER_MS, useMedidas, useMesaDeCartas } from '../mesa-de-cartas';
import { Escolha, FimDeJogo, Moldura } from '../moldura';
import { guardar, ler, lerRecorde, registrarPartida, relogio, semMovimento, tentarRecorde, useAviso, useCronometro } from '../partida';
import { Cascata, type Saida } from './cascata';
import { areaDe, dispor, medir } from './disposicao';

const OPCOES = [
  { valor: '1', nome: 'Compra 1' },
  { valor: '3', nome: 'Compra 3' },
] as const;
const CARTAS = todas(52);
const DESTINOS: Destino[] = [...NAIPES.map((_, n) => ({ tipo: 'base' as const, n })), ...todas(7).map((n) => ({ tipo: 'coluna' as const, n }))];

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
  const [terminando, setTerminando] = useState(false);
  const [pista, setPista] = useState<Dica | null>(null);
  const [recorde, setRecorde] = useState<number | null>(null);
  const [vitoria, setVitoria] = useState<{ recorde: boolean; painel: boolean } | null>(null);
  const sugestao = useMemo(() => (mesa && !ganhou(mesa) ? acharDica(mesa) : null), [mesa]);
  const semSaida = !!mesa && !sugestao && !terminando && !ganhou(mesa) && !podeTerminar(mesa);
  const [travou, fecharTravou] = useAviso(semSaida, 900);
  const [segundos, setSegundos] = useCronometro(!!mesa && mesa.jogadas > 0 && !ganhou(mesa) && !travou);

  const [palco, medidas] = useMedidas(medir);
  const timerPista = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timerPista.current), []);

  const onde = useMemo(() => (mesa && medidas ? dispor(mesa, medidas) : null), [mesa, medidas]);

  const { cartas, foco, negar, aoApontar, aoClicar, aoTeclar, encenar, prepararParaDar } = useMesaDeCartas<Destino>({
    palco,
    onde,
    c: medidas?.c ?? 0,
    monte: { x: medidas?.x(0) ?? 0, y: 0 },
    ordem: () => new Map(mesa?.colunas.flatMap((col, n) => col.cartas.map((c, i) => [c, i * 7 + n] as const))),
    grupoDa: (carta) => (mesa ? grupoDa(mesa, carta) : []),
    areas: (carta) => (mesa && onde && medidas ? DESTINOS.filter((d) => podeMover(mesa, carta, d)).map((d) => areaDe(d, mesa, onde, medidas)) : []),
    levar: (carta, destino) => !!mesa && jogar(mover(mesa, carta, destino)),
    tocar,
    aoPegar: () => prepararSons('paciencia'),
    travada: terminando,
  });

  /* ── Partida guardada ── */

  const comecar = useCallback(
    (dada: Mesa) => {
      prepararParaDar();
      setMesa(dada);
      setInicio(dada);
      setSegundos(0);
      setTerminando(false);
      setVitoria(null);
      setPista(null);
      setRecorde(lerRecorde(chaveRecorde(dada.compra)));
      somCarta(3);
    },
    [setSegundos, prepararParaDar],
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

  /* ── Jogadas ── */

  const jogar: (nova: Mesa | null) => boolean = useCallback(
    (nova) => {
      if (!mesa || !nova) return false;
      setPassado((p) => [...p.slice(-400), { mesa, segundos: -1 }]);
      // Comprar de três sai uma a uma; o descarte volta folheando para o monte.
      if (nova.descarte.length > mesa.descarte.length) encenar(new Map(nova.descarte.slice(mesa.descarte.length).map((c, i) => [c, i * 80])));
      else if (nova.monte.length > mesa.monte.length) encenar(new Map(nova.monte.map((c, i) => [c, i * 9])));
      setMesa(nova);
      setPista(null);
      const subiu = nova.bases.findIndex((b, n) => b.length > mesa.bases[n].length);
      if (ganhou(nova)) {
        const bateu = tentarRecorde(chaveRecorde(nova.compra), tempo.current, 'menor');
        registrarPartida({ jogo: 'paciencia', modo: `compra-${nova.compra}`, venceu: true, segundos: tempo.current });
        if (bateu) setRecorde(tempo.current);
        setTerminando(false);
        setVitoria({ recorde: bateu, painel: semMovimento() });
        setTimeout(somVenceuGrande, MOVER_MS);
      } else if (subiu >= 0) somNaBase(nova.bases[subiu].length);
      else somCarta(Math.max(1, Math.min(3, nova.descarte.length - mesa.descarte.length)));
      return true;
    },
    [mesa, encenar],
  );

  function tocar(carta: Carta) {
    if (!mesa) return;
    prepararSons('paciencia');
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

  /* ── Teclado ── */

  /** 1 a 7 levam a carta para a coluna. */
  function teclaNaCarta(e: React.KeyboardEvent) {
    const carta = aoTeclar(e);
    if (carta === null || !mesa || terminando || !/^[1-7]$/.test(e.key)) return;
    if (!jogar(mover(mesa, carta, { tipo: 'coluna', n: Number(e.key) - 1 }))) negar(carta);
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
  const [fila, setFila] = useState<Saida[] | null>(null);
  const temVitoria = !!vitoria;
  useEffect(() => {
    if (!temVitoria || !medidas || semMovimento()) return setFila(null);
    const t = setTimeout(() => {
      const r = palco.current!.getBoundingClientRect();
      // Do rei ao ás, uma base de cada vez em cada valor.
      setFila(CARTAS.map((i) => ({ n: i % 4, valor: 12 - Math.floor(i / 4) })).map(({ n, valor }) => ({ peca: n * 13 + valor, carta: n * 13 + valor, x: r.left + medidas.x(3 + n), y: r.top })));
    }, MOVER_MS);
    return () => {
      clearTimeout(t);
      cartas.forEach((el) => (el.style.opacity = ''));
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
          onPointerDown={aoApontar}
          onKeyDown={teclaNaCarta}
          onClick={aoClicar}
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
                    peca={carta}
                    carta={carta}
                    aberta={l.aberta}
                    solta={solta}
                    noTeclado={carta === noTeclado}
                    pista={pistaCartas.includes(carta)}
                    guardar={cartas}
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
      {vitoria && fila && medidas && (
        <Cascata
          fila={fila}
          c={medidas.c}
          aoSair={(carta) => {
            const el = cartas.get(carta);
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
