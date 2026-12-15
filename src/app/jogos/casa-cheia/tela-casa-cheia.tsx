'use client';

import { useEffect, useRef, useState } from 'react';
import { Produto } from '@/components/desenhos';
import { Icone } from '@/components/icones';
import { prepararSons, somAcabou, somDeslizar, somGanhou, somJuntar } from '@/components/sons';
import { casaValida, empurrar, LADO, maiorNivel, NIVEL_CASA, novaCasa, PRODUTOS, temJogada, type Casa, type Direcao, type Peca } from '@/domain/jogos/casa-cheia';
import { FimDeJogo, Moldura } from '../moldura';
import { guardar, ler, lerRecorde, tentarRecorde, useAviso } from '../partida';

const TECLAS: Record<string, Direcao> = {
  ArrowLeft: 'esquerda',
  ArrowRight: 'direita',
  ArrowUp: 'cima',
  ArrowDown: 'baixo',
  a: 'esquerda',
  d: 'direita',
  w: 'cima',
  s: 'baixo',
};
/** Quanto o dedo precisa andar para valer como empurrão. */
const ARRASTO_PX = 24;
/** Tempo de ver a última peça chegar antes de o resultado cobrir a casa. */
const RESULTADO_MS = 900;
const LUGARES = Array.from({ length: LADO * LADO }, (_, i) => i);

type Partida = {
  casa: Casa;
  /** Já comemorou a casa pronta e quis continuar. */
  ganhou: boolean;
  /** Já passou do recorde que havia. */
  bateu?: boolean;
};
const partidaValida = (x: unknown): x is Partida => casaValida((x as Partida)?.casa) && typeof (x as Partida).ganhou === 'boolean';

export function TelaCasaCheia() {
  const [partida, setPartida] = useState<Partida | null>(null);
  /** A jogada anterior: dá para voltar uma. */
  const [antes, setAntes] = useState<Partida | null>(null);
  const [recorde, setRecorde] = useState(0);
  const [vitoria, setVitoria] = useState(false);
  const dedo = useRef<{ id: number; x: number; y: number } | null>(null);

  const abriu = useRef(false);
  useEffect(() => {
    if (abriu.current) return;
    abriu.current = true;
    setPartida(ler('casa-cheia:partida', partidaValida) ?? { casa: novaCasa(), ganhou: false });
    setRecorde(lerRecorde('casa-cheia') ?? 0);
  }, []);

  useEffect(() => {
    if (partida) guardar('casa-cheia:partida', partida);
  }, [partida]);

  function comecar() {
    prepararSons('casa-cheia');
    setPartida({ casa: novaCasa(), ganhou: false });
    setAntes(null);
    setVitoria(false);
  }

  function voltar() {
    if (!antes) return;
    // Sem as marcas de novidade, as peças só deslizam de volta.
    setPartida({ ...antes, casa: { ...antes.casa, juntadas: [], pecas: antes.casa.pecas.map((p) => ({ ...p, nova: undefined })) } });
    setAntes(null);
    somDeslizar();
  }

  function jogar(direcao: Direcao) {
    if (!partida || vitoria) return;
    const casa = empurrar(partida.casa, direcao);
    if (!casa) return;
    prepararSons('casa-cheia');
    const ganhouAgora = !partida.ganhou && maiorNivel(casa) >= NIVEL_CASA;
    const bateu = casa.pontos > 0 && tentarRecorde('casa-cheia', casa.pontos, 'maior');
    if (bateu) setRecorde(casa.pontos);
    setAntes(partida);
    setPartida({ casa, ganhou: partida.ganhou || ganhouAgora, bateu: partida.bateu || bateu });

    const maior = Math.max(0, ...casa.pecas.filter((p) => p.nova === 'junta').map((p) => p.nivel));
    if (ganhouAgora) {
      somGanhou();
      setVitoria(true);
    } else if (maior) somJuntar(maior);
    else somDeslizar();
    if (!temJogada(casa)) setTimeout(somAcabou, 250);
  }

  const atual = useRef(jogar);
  useEffect(() => {
    atual.current = jogar;
  });
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      const direcao = TECLAS[e.key.length === 1 ? e.key.toLowerCase() : e.key];
      // Dentro do controle de volume, as setas são dele.
      if (!direcao || e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest?.('input')) return;
      e.preventDefault();
      atual.current(direcao);
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, []);

  const casa = partida?.casa;
  const maior = casa ? maiorNivel(casa) : 0;
  const acabou = !!casa && !temJogada(casa);
  const [resultado, fecharResultado] = useAviso(acabou && !vitoria, RESULTADO_MS);

  return (
    <>
      <Moldura
        jogo="casa-cheia"
        placar={[
          { rotulo: 'Pontos', valor: (casa?.pontos ?? 0).toLocaleString('pt-BR') },
          { rotulo: 'Recorde', valor: recorde ? recorde.toLocaleString('pt-BR') : '–' },
        ]}
        novo={{ rotulo: ['Nova', 'casa'], aoClicar: comecar }}
        acoes={
          <button type="button" className="botao botao-vidro px-3.5 py-2.5" disabled={!antes || vitoria} onClick={voltar}>
            <Icone nome="desfazer" className="size-4.5" />
            Voltar uma
          </button>
        }
        rodape={
          <div className="w-full">
            <Vitrine maior={maior} />
            <p className="mt-2" role={acabou ? 'status' : undefined}>
              {acabou ? (
                <b className="text-base text-white">A casa lotou e não tem mais par. Volte uma jogada ou comece outra.</b>
              ) : (
                <>
                  <span className="so-mouse">Use as setas do teclado.</span>
                  <span className="so-toque">Deslize o dedo na casa.</span> Dois produtos iguais se juntam e viram o próximo, até a casa ficar pronta.
                </>
              )}
            </p>
          </div>
        }
      >
        <div
          className="casa-palco"
          onPointerDown={(e) => {
            dedo.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
          }}
          onPointerMove={(e) => {
            const d = dedo.current;
            if (!d || d.id !== e.pointerId) return;
            const [dx, dy] = [e.clientX - d.x, e.clientY - d.y];
            if (Math.max(Math.abs(dx), Math.abs(dy)) < ARRASTO_PX) return;
            dedo.current = null;
            jogar(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'direita' : 'esquerda') : dy > 0 ? 'baixo' : 'cima');
          }}
          onPointerUp={() => (dedo.current = null)}
          onPointerCancel={() => (dedo.current = null)}
        >
          <div className="casa" data-acabou={acabou}>
            <Telhado />
            <div className="casa-paredes">
              <div className="casa-quartos" role="img" aria-label={casa ? descrever(casa) : 'Casa vazia'}>
                {LUGARES.map((i) => (
                  <span key={i} className="casa-quarto" />
                ))}
                {/* Sempre na ordem do id: o React não troca as peças de lugar no meio da animação. */}
                {casa &&
                  [...casa.juntadas.map((peca) => ({ peca, sai: true })), ...casa.pecas.map((peca) => ({ peca, sai: false }))]
                    .sort((a, b) => a.peca.id - b.peca.id)
                    .map(({ peca, sai }) => <PecaNaCasa key={peca.id} peca={peca} sai={sai} />)}
              </div>
            </div>
          </div>
        </div>
      </Moldura>
      {casa && (vitoria || resultado) && (
        <FimDeJogo
          key={vitoria ? 'ganhou' : 'acabou'}
          titulo={vitoria ? undefined : partida.ganhou ? 'Fim de jogo' : 'Você perdeu'}
          numeros={[
            { rotulo: 'Pontos', valor: casa.pontos.toLocaleString('pt-BR') },
            { rotulo: 'Maior produto', valor: PRODUTOS[maior - 1] },
            { rotulo: 'Jogadas', valor: casa.jogadas.toLocaleString('pt-BR') },
            { rotulo: 'Recorde', valor: recorde.toLocaleString('pt-BR') },
          ]}
          recorde={!!partida.bateu && casa.pontos >= recorde}
          fechar={vitoria ? undefined : 'Ver a casa'}
          aoFechar={vitoria ? () => setVitoria(false) : fecharResultado}
          acoes={
            vitoria ? (
              <>
                <button type="button" className="botao botao-vermelho px-6 py-3" onClick={() => setVitoria(false)}>
                  Continuar jogando
                </button>
                <button type="button" className="botao botao-claro px-5 py-3" onClick={comecar}>
                  Nova casa
                </button>
              </>
            ) : (
              <>
                <button type="button" className="botao botao-vermelho px-6 py-3" onClick={comecar}>
                  <Icone nome="novaRodada" className="size-4.5" />
                  Jogar de novo
                </button>
                {antes && (
                  <button type="button" className="botao botao-claro px-5 py-3" onClick={voltar}>
                    <Icone nome="desfazer" className="size-4.5" />
                    Voltar uma
                  </button>
                )}
              </>
            )
          }
        >
          {vitoria
            ? 'A casa ficou pronta. Dá para continuar e tentar montar a loja.'
            : partida.ganhou
              ? 'A casa lotou, mas ela já tinha ficado pronta.'
              : 'A casa lotou e não tem mais par para juntar.'}
        </FimDeJogo>
      )}
    </>
  );
}

/** A casa em palavras, linha por linha, para o leitor de tela. */
function descrever(casa: Casa) {
  const em = new Map(casa.pecas.map((p) => [p.lugar, PRODUTOS[p.nivel - 1]]));
  return Array.from({ length: LADO }, (_, l) => `Linha ${l + 1}: ${Array.from({ length: LADO }, (_, c) => em.get(l * LADO + c) ?? 'vazio').join(', ')}`).join('. ');
}

function PecaNaCasa({ peca, sai }: { peca: Peca; sai: boolean }) {
  const { nivel, lugar, nova } = peca;
  return (
    <span className="peca" style={{ transform: `translate(${(lugar % LADO) * 100}%, ${Math.floor(lugar / LADO) * 100}%)` }} data-sai={sai}>
      <span className="peca-miolo" data-nivel={nivel} data-nova={nova}>
        <Produto nivel={nivel} className="peca-desenho" />
        <span className="peca-nome">{PRODUTOS[nivel - 1]}</span>
      </span>
    </span>
  );
}

/** A ordem dos produtos. Os que ainda não apareceram ficam só na silhueta. */
function Vitrine({ maior }: { maior: number }) {
  // A loja é surpresa: só entra na vitrine depois da casa pronta.
  const mostra = PRODUTOS.slice(0, maior >= NIVEL_CASA ? PRODUTOS.length : NIVEL_CASA);
  return (
    <ol className="vitrine" aria-label="Ordem dos produtos">
      {mostra.map((nome, i) => (
        <li key={nome} data-tem={i < maior} aria-current={i + 1 === maior ? 'step' : undefined} title={nome}>
          <Produto nivel={i + 1} />
          <span className="sr-only">
            {nome}
            {i < maior ? '' : ' (ainda não apareceu)'}
          </span>
        </li>
      ))}
    </ol>
  );
}

/** Telhado vermelho com neve: a casa do jogo é o próprio tabuleiro. */
function Telhado() {
  return (
    <svg className="casa-telhado" viewBox="0 0 200 46" aria-hidden>
      <path d="M146 30V5h17v32z" fill="#b0040e" />
      <path d="M143 7.500c0-3.500 2.500-5 5-5h13c2.500 0 5 1.500 5 5s-3 4-5 2.500-4 2-6.500.5-4 1.500-6.500 0-5 .5-5-3z" fill="#fff" />
      <path d="M2 46 100 4l98 42z" fill="#e30613" />
      <circle cx="100" cy="30" r="7.500" fill="#f2b705" stroke="#fff" strokeWidth="2.500" />
      <path d="M92.500 30h15M100 22.500v15" stroke="#fff" strokeWidth="2" />
      <path
        d="M5 46.8C8.7 51.4 17.6 47.5 16.8 41.7C19.4 44.7 26.3 41.8 25.9 37.8C29.9 43 39.6 38.9 38.6 32.3C41.4 35.7 49 32.4 48.6 28.1C52.9 33.6 63.2 29.2 62.2 22.2C65.2 25.7 73.5 22.1 73.1 17.5C77 22.4 86.6 18.3 85.8 12.1C88.6 15.4 96.2 12.2 95.7 7.8Q100 12.8 104.3 7.8C103.8 12.2 111.4 15.4 114.2 12.1C113.4 18.3 123 22.4 126.9 17.5C126.5 22.1 134.8 25.7 137.8 22.2C136.8 29.2 147.1 33.6 151.4 28.1C151 32.4 158.6 35.7 161.4 32.3C160.4 38.9 170.1 43 174.1 37.8C173.7 41.8 180.6 44.7 183.2 41.7C182.4 47.5 191.3 51.4 195 46.8C203.500 47.500 205 43 200.500 41L105 .6c-3.300-1.400-6.700-1.400-10 0L-.5 41C-5 43-3.500 47.500 5 46.8z"
        fill="#fff"
      />
    </svg>
  );
}
