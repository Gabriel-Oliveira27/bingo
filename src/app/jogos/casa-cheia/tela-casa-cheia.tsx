'use client';

import { useEffect, useRef, useState } from 'react';
import { Produto } from '@/components/desenhos';
import { Icone } from '@/components/icones';
import { Telhado } from '@/components/telhado';
import { prepararSons, somAcabou, somDeslizar, somJuntar, somVenceu } from '@/components/sons';
import { casaValida, empurrar, LADO, maiorNivel, NIVEL_CASA, novaCasa, PRODUTOS, temJogada, type Casa, type Direcao, type Peca } from '@/domain/jogos/casa-cheia';
import { FimDeJogo, Moldura } from '../moldura';
import { guardar, ler, lerRecorde, registrarPartida, tentarRecorde, useAviso } from '../partida';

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
      somVenceu();
      setVitoria(true);
    } else if (maior) somJuntar(maior);
    else somDeslizar();
    if (!temJogada(casa)) {
      registrarPartida({ jogo: 'casa-cheia', venceu: partida.ganhou || ganhouAgora, pontos: casa.pontos });
      setTimeout(somAcabou, 250);
    }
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
