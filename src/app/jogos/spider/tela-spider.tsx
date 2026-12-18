'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Grito, Impacto } from '@/components/efeitos';
import { Icone } from '@/components/icones';
import { prepararSons, somCarta, somNaBase, somVenceuGrande } from '@/components/sons';
import { todas } from '@/domain/jogos/baralho';
import {
  cartaDe,
  COLUNAS,
  darSpider,
  dica as acharDica,
  distribuir,
  faltaEncher,
  FICHAS,
  ganhou,
  grupoDa,
  melhorDestino,
  mesaValida,
  mover,
  podeMover,
  SEQUENCIAS,
  type DicaSpider,
  type MesaSpider,
  type Naipes,
} from '@/domain/jogos/spider';
import { CartaDaMesa, MOVER_MS, useMedidas, useMesaDeCartas } from '../mesa-de-cartas';
import { Escolha, FimDeJogo, Moldura } from '../moldura';
import { Cascata, type Saida } from '../paciencia/cascata';
import { guardar, ler, lerRecorde, registrarPartida, relogio, semMovimento, tentarRecorde, useAviso, useCronometro } from '../partida';
import { areaDa, dispor, medir } from './disposicao';

const OPCOES = [
  { valor: '1', nome: '1 naipe' },
  { valor: '2', nome: '2 naipes' },
  { valor: '4', nome: '4 naipes' },
] as const;
/** O monte sai uma carta de cada vez, da primeira coluna à última. */
const ENTRE_AS_DO_MONTE_MS = 75;
/** A sequência que fechou: a última carta chega, o brilho passa por ela e só então as treze saem, do ás ao rei. */
const CHEGAR_MS = 430;
const BRILHO_MS = 560;
const ENTRE_AS_TREZE_MS = 60;

const PECAS = todas(FICHAS);
const VAGAS = todas(COLUNAS);

/** `inicio`: a mesa como foi dada, para recomeçar com as mesmas cartas. */
type Partida = { mesa: MesaSpider; segundos: number; inicio: MesaSpider };
const partidaValida = (x: unknown): x is Partida => {
  const p = x as Partida;
  return mesaValida(p?.mesa) && mesaValida(p.inicio) && Number.isInteger(p.segundos);
};
const chaveRecorde = (naipes: Naipes) => `spider:${naipes}`;

export function TelaSpider() {
  const [mesa, setMesa] = useState<MesaSpider | null>(null);
  const [inicio, setInicio] = useState<MesaSpider | null>(null);
  /** Para desfazer. Um jogo novo também entra aqui, com o tempo dele: se foi sem querer, dá para voltar. */
  /** A mesa por um instante com a sequência inteira na coluna, antes de ela sair. Enquanto isso ninguém joga. */
  const [passagem, setPassagem] = useState<{ mesa: MesaSpider; fecharam: number[][]; brilho: boolean } | null>(null);
  /** A pancada no lugar em que a sequência pousou, e quantas já são. */
  const [pousou, setPousou] = useState<number | null>(null);
  const [passado, setPassado] = useState<(Partida | { mesa: MesaSpider })[]>([]);
  const [pista, setPista] = useState<DicaSpider | null>(null);
  const [recorde, setRecorde] = useState<number | null>(null);
  const [vitoria, setVitoria] = useState<{ recorde: boolean; painel: boolean } | null>(null);
  const sugestao = useMemo(() => (mesa && !ganhou(mesa) ? acharDica(mesa) : null), [mesa]);
  const semSaida = !!mesa && !sugestao && !ganhou(mesa);
  const [travou, fecharTravou] = useAviso(semSaida, 900);
  const [segundos, setSegundos] = useCronometro(!!mesa && mesa.jogadas > 0 && !ganhou(mesa) && !travou);

  const [palco, medidas] = useMedidas(medir);
  const timerPista = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const timersDaCena = useRef<ReturnType<typeof setTimeout>[]>([]);
  const pararCena = useCallback(() => {
    timersDaCena.current.forEach(clearTimeout);
    timersDaCena.current = [];
    setPassagem(null);
    setPousou(null);
  }, []);
  useEffect(
    () => () => {
      clearTimeout(timerPista.current);
      timersDaCena.current.forEach(clearTimeout);
    },
    [],
  );
  const naTela = passagem?.mesa ?? mesa;
  const onde = useMemo(() => (naTela && medidas ? dispor(naTela, medidas) : null), [naTela, medidas]);

  const { cartas, foco, negar, aoApontar, aoClicar, aoTeclar, encenar, prepararParaDar } = useMesaDeCartas<number>({
    palco,
    onde,
    c: medidas?.c ?? 0,
    monte: { x: medidas?.x(COLUNAS - 1) ?? 0, y: 0 },
    ordem: () => new Map(mesa?.colunas.flatMap((col, n) => col.cartas.map((f, i) => [f, i * COLUNAS + n] as const))),
    grupoDa: (f) => (mesa ? grupoDa(mesa, f) : []),
    areas: (f) => (mesa && onde && medidas ? VAGAS.filter((n) => podeMover(mesa, f, n)).map((n) => areaDa(n, mesa, onde, medidas)) : []),
    levar: (f, coluna) => !!mesa && jogar((recolhe) => mover(mesa, f, coluna, recolhe)),
    tocar,
    aoPegar: () => prepararSons('paciencia'),
    travada: !!passagem,
  });

  const comecar = useCallback(
    (dada: MesaSpider) => {
      prepararParaDar();
      pararCena();
      setMesa(dada);
      setInicio(dada);
      setSegundos(0);
      setVitoria(null);
      setPista(null);
      setRecorde(lerRecorde(chaveRecorde(dada.naipes)));
      somCarta(3);
    },
    [setSegundos, prepararParaDar, pararCena],
  );

  const abriu = useRef(false);
  useEffect(() => {
    if (abriu.current) return;
    abriu.current = true;
    const guardada = ler('spider:partida', partidaValida);
    if (guardada && !ganhou(guardada.mesa)) {
      setMesa(guardada.mesa);
      setInicio(guardada.inicio);
      setSegundos(guardada.segundos);
      setRecorde(lerRecorde(chaveRecorde(guardada.mesa.naipes)));
    } else comecar(darSpider(1));
  }, [comecar, setSegundos]);

  // Guarda a cada jogada, com o tempo daquele momento.
  const tempo = useRef(0);
  useEffect(() => {
    tempo.current = segundos;
  }, [segundos]);
  useEffect(() => {
    if (mesa) guardar('spider:partida', ganhou(mesa) ? null : { mesa, segundos: tempo.current, inicio });
  }, [mesa, inicio]);

  /* ── Jogadas ── */

  /** `lance` dá a mesa depois da jogada; com falso, ainda com a sequência que fechou na coluna. */
  function jogar(lance: (recolhe: boolean) => MesaSpider | null) {
    if (passagem) return false;
    const nova = lance(true);
    if (!mesa || !nova) return false;
    setPassado((p) => [...p.slice(-400), { mesa }]);
    setMesa(nova);
    setPista(null);
    setPousou(null);

    const doMonte = nova.monte.length < mesa.monte.length;
    if (doMonte) encenar(new Map([...mesa.monte.slice(-COLUNAS)].reverse().map((f, n) => [f, n * ENTRE_AS_DO_MONTE_MS])));
    somCarta(doMonte ? COLUNAS : 1);

    const fecharam = nova.prontas.slice(mesa.prontas.length);
    if (!fecharam.length) return true;
    const acabou = () => {
      if (!ganhou(nova)) return;
      const bateu = tentarRecorde(chaveRecorde(nova.naipes), tempo.current, 'menor');
      registrarPartida({ jogo: 'spider', modo: String(nova.naipes), venceu: true, segundos: tempo.current });
      if (bateu) setRecorde(tempo.current);
      setVitoria({ recorde: bateu, painel: semMovimento() });
      somVenceuGrande();
    };
    if (semMovimento()) {
      somNaBase(5 + nova.prontas.length);
      acabou();
      return true;
    }
    const depois = (ms: number, f: () => void) => timersDaCena.current.push(setTimeout(f, ms));
    const chegou = CHEGAR_MS + (doMonte ? COLUNAS * ENTRE_AS_DO_MONTE_MS : 0);
    const recolhe = chegou + BRILHO_MS;
    const fim = recolhe + fecharam.length * 13 * ENTRE_AS_TREZE_MS + MOVER_MS;
    const antes = lance(false)!;
    setPassagem({ mesa: antes, fecharam, brilho: false });
    depois(chegou, () => setPassagem({ mesa: antes, fecharam, brilho: true }));
    depois(recolhe, () => {
      // Do ás ao rei, uma por cima da outra, cada uma com a sua nota.
      const fila = fecharam.flatMap((s) => [...s].reverse());
      encenar(new Map(fila.map((f, i) => [f, i * ENTRE_AS_TREZE_MS])));
      fila.forEach((_, i) => depois(i * ENTRE_AS_TREZE_MS, () => somNaBase((i % 13) + 1)));
      setPassagem(null);
    });
    depois(fim, () => {
      setPousou(nova.prontas.length);
      acabou();
    });
    return true;
  }

  function tocar(f: number) {
    if (!mesa) return;
    prepararSons('paciencia');
    const destino = melhorDestino(mesa, f);
    if (destino === null || !jogar((recolhe) => mover(mesa, f, destino, recolhe))) negar(f);
  }

  function usarMonte() {
    if (!mesa || travou) return;
    prepararSons('paciencia');
    jogar((recolhe) => distribuir(mesa, recolhe));
  }

  function desfazer() {
    const antes = passado.at(-1);
    if (!antes) return;
    // No meio da cena de uma sequência, desfazer vale na hora.
    pararCena();
    setPassado(passado.slice(0, -1));
    setMesa(antes.mesa);
    setPista(null);
    setVitoria(null);
    // Voltou para a partida que tinha sido trocada por um jogo novo.
    if ('segundos' in antes) {
      setInicio(antes.inicio);
      setSegundos(antes.segundos);
      setRecorde(lerRecorde(chaveRecorde(antes.mesa.naipes)));
    }
    somCarta();
  }

  function trocarPor(dada: MesaSpider) {
    prepararSons('paciencia');
    setPassado(mesa && inicio && mesa.jogadas > 0 && !ganhou(mesa) ? [{ mesa, segundos, inicio }] : []);
    comecar(dada);
  }
  const jogoNovo = (naipes: Naipes) => trocarPor(darSpider(naipes));

  function pedirDica() {
    setPista(sugestao);
    clearTimeout(timerPista.current);
    timerPista.current = setTimeout(() => setPista(null), 2400);
  }

  /* ── Teclado ── */

  /** 1 a 9 e 0 levam a carta para a coluna. */
  function teclaNaCarta(e: React.KeyboardEvent) {
    const f = aoTeclar(e);
    if (f === null || !mesa || !/^\d$/.test(e.key)) return;
    if (!jogar((recolhe) => mover(mesa, f, (Number(e.key) + 9) % 10, recolhe))) negar(f);
  }
  const atalhos = useRef<Record<string, () => void>>({});
  useEffect(() => {
    atalhos.current = { z: desfazer, h: pedirDica, c: usarMonte };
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

  /* ── Vitória: a cascata tem uns segundos só dela; depois o resultado aparece por cima ── */

  const comCascata = !!vitoria && !vitoria.painel;
  useEffect(() => {
    if (!comCascata) return;
    const t = setTimeout(() => setVitoria((v) => v && { ...v, painel: true }), 4600);
    return () => clearTimeout(t);
  }, [comCascata]);
  const [fila, setFila] = useState<Saida[] | null>(null);
  const temVitoria = !!vitoria;
  useEffect(() => {
    if (!temVitoria || !mesa || !onde || semMovimento()) return setFila(null);
    const t = setTimeout(() => {
      const r = palco.current!.getBoundingClientRect();
      // Uma carta de cada sequência por vez, do rei ao ás.
      setFila(
        Array.from({ length: FICHAS }, (_, i) => mesa.prontas[i % SEQUENCIAS][Math.floor(i / SEQUENCIAS)]).map((peca) => ({
          peca,
          carta: cartaDe(peca, mesa.naipes),
          x: r.left + onde.get(peca)!.x,
          y: r.top,
        })),
      );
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
  const paraOnde = pista?.tipo === 'mover' ? pista.para : null;
  const pontaDaPista = paraOnde !== null ? mesa?.colunas[paraOnde].cartas.at(-1) : undefined;
  const pistaCartas = pista?.tipo === 'mover' && mesa ? [...grupoDa(mesa, pista.carta), pontaDaPista] : [];
  const noTeclado = foco !== null && mesa && grupoDa(mesa, foco).length ? foco : (mesa?.colunas.find((c) => c.cartas.length)?.cartas.at(-1) ?? null);
  const vaga = (n: number, y: number) => (medidas ? { transform: `translate3d(${medidas.x(n)}px, ${y}px, 0)` } : undefined);
  const distribuicoes = mesa ? Math.ceil(mesa.monte.length / COLUNAS) : 0;
  const parado = !!mesa && faltaEncher(mesa);
  const brilham = new Map(passagem?.brilho ? passagem.fecharam.flatMap((s) => s.map((f, i) => [f, i] as const)) : []);

  return (
    <>
      <Moldura
        jogo="spider"
        placar={[
          { rotulo: 'Sequências', valor: `${mesa?.prontas.length ?? 0} de ${SEQUENCIAS}` },
          { rotulo: 'Tempo', valor: relogio(segundos) },
          { rotulo: 'Jogadas', valor: String(mesa?.jogadas ?? 0) },
          marcaRecorde,
        ]}
        novo={{ rotulo: ['Novo', 'jogo'], aoClicar: () => jogoNovo(mesa?.naipes ?? 1) }}
        acoes={
          <>
            <Escolha rotulo="Dificuldade" opcoes={OPCOES} valor={String(mesa?.naipes ?? 1) as '1' | '2' | '4'} aoMudar={(v) => jogoNovo(Number(v) as Naipes)} />
            <button type="button" className="botao botao-vidro px-3.5 py-2.5" onClick={desfazer} disabled={!passado.length || !!vitoria}>
              <Icone nome="desfazer" className="size-4.5" />
              <span className="max-sm:sr-only">Desfazer</span>
            </button>
            <button type="button" className="botao botao-vidro px-3.5 py-2.5" onClick={pedirDica} disabled={!sugestao}>
              <Icone nome="dica" className="size-4.5" />
              <span className="max-sm:sr-only">Dica</span>
            </button>
          </>
        }
        rodape={
          semSaida ? (
            <p role="status" className="text-base font-bold text-white">
              Não há mais nenhuma jogada. Desfaça algumas ou comece um jogo novo.
            </p>
          ) : parado ? (
            <p role="status">Para usar o monte, ponha antes uma carta em cada coluna vazia.</p>
          ) : (
            <>
              <p className="so-mouse">Monte do rei ao ás, no mesmo naipe, e a sequência sai da mesa. Clique ou arraste. C usa o monte, Z desfaz e H mostra uma dica.</p>
              <p className="so-toque">Monte do rei ao ás, no mesmo naipe. Toque na carta ou arraste.</p>
            </>
          )
        }
      >
        <div
          ref={palco}
          className="mesa"
          data-mini={!!medidas && medidas.c < 46}
          style={{ '--c': `${medidas?.c ?? 0}px` } as React.CSSProperties}
          onPointerDown={aoApontar}
          onKeyDown={teclaNaCarta}
          onClick={aoClicar}
        >
          {medidas && mesa && (
            <>
              {VAGAS.map((n) => (
                <div key={n} className="vaga" style={vaga(n, medidas.yColunas)} data-pista={paraOnde === n && pontaDaPista === undefined} />
              ))}
              <div className="vaga" style={vaga(0, 0)} />
              <div className="vaga" style={vaga(COLUNAS - 1, 0)} />
              {PECAS.map((f) => {
                const l = onde!.get(f)!;
                return (
                  <CartaDaMesa
                    key={f}
                    peca={f}
                    carta={cartaDe(f, mesa.naipes)}
                    aberta={l.aberta}
                    solta={!passagem && l.aberta && grupoDa(mesa, f).length > 0}
                    noTeclado={f === noTeclado}
                    pista={pistaCartas.includes(f)}
                    brilha={brilham.get(f)}
                    guardar={cartas}
                  />
                );
              })}
              <button
                type="button"
                className="monte"
                style={vaga(COLUNAS - 1, 0)}
                data-pista={pista?.tipo === 'distribuir'}
                disabled={!mesa.monte.length || parado || !!passagem}
                aria-label={`Distribuir uma carta para cada coluna. ${distribuicoes === 1 ? 'Falta 1 vez' : `Faltam ${distribuicoes} vezes`}.`}
                onClick={usarMonte}
              />
              {pousou !== null && (
                <div key={pousou} className="spider-pousou" style={{ transform: `translate3d(${onde!.get(mesa.prontas[pousou - 1]?.[0])?.x ?? 0}px, 0, 0)` }}>
                  <Impacto forte />
                </div>
              )}
            </>
          )}
        </div>
        {pousou !== null && pousou < SEQUENCIAS && <Grito key={pousou}>{pousou === SEQUENCIAS - 1 ? 'Só falta uma!' : `${pousou} de ${SEQUENCIAS}!`}</Grito>}
      </Moldura>
      {vitoria && fila && medidas && (
        <Cascata
          fila={fila}
          c={medidas.c}
          aoSair={(peca) => {
            const el = cartas.get(peca);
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
            <button type="button" className="botao botao-vermelho px-6 py-3" onClick={() => jogoNovo(mesa.naipes)}>
              <Icone nome="novaRodada" className="size-4.5" />
              Jogar de novo
            </button>
          }
        >
          As oito sequências saíram da mesa{mesa.naipes === 1 ? '. Que tal com dois naipes?' : mesa.naipes === 2 ? '. Que tal com quatro naipes?' : ', com os quatro naipes!'}
        </FimDeJogo>
      )}
      {travou && mesa && (
        <FimDeJogo
          titulo="Você perdeu"
          numeros={[
            { rotulo: 'Sequências', valor: `${mesa.prontas.length} de ${SEQUENCIAS}` },
            { rotulo: 'Tempo', valor: relogio(segundos) },
            { rotulo: 'Jogadas', valor: String(mesa.jogadas) },
            marcaRecorde,
          ]}
          recorde={false}
          fechar="Voltar para a mesa"
          aoFechar={fecharTravou}
          acoes={
            <>
              <button type="button" className="botao botao-vermelho px-6 py-3" onClick={() => jogoNovo(mesa.naipes)}>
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
          Não há mais nenhuma jogada. Se quiser insistir, volte para a mesa e desfaça algumas.
        </FimDeJogo>
      )}
    </>
  );
}
