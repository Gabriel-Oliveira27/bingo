'use client';

import { useEffect, useRef, useState } from 'react';
import { cartaDe, escolheCor, numeroDe, type Cor, type Ficha, type LanceZas, type VisaoZas } from '@/domain/jogos/zas';
import { EscolhaDaTroca, SeletorDeCor, type Alvo } from './efeitos-zas';
import { plural } from './frases';
import type { PropsDoJogo } from './jogo-domino';
import { Monte } from './mesa-pife';
import { MaoZas, MesaZas } from './mesa-zas';

type Props = PropsDoJogo<VisaoZas, LanceZas> & {
  /** Identifica a rodada: a mão recomeça com ela. */
  rodada: string;
  /** A partida do servidor. Com a carta que eu comprei ainda voando, já dá para jogá-la: não se espera a encenação acabar. */
  servidor: VisaoZas | null;
  /** O nome de cada lugar, para escolher com quem trocar de mão. */
  nomes: string[];
};

/**
 * A mesa e a mão do Zás, que dividem o lugar de onde cada carta sai. O coringa e o +4 pedem a cor antes de ir; o 7, nas salas
 * em que ele troca de mão, pede com quem trocar.
 */
export function JogoZas({ rodada, partida, lance, eu, minhaVez, ocupado, grito, pedir, avisar, assentos, servidor, nomes }: Props) {
  const [pedindoCor, setPedindoCor] = useState<Ficha | null>(null);
  const [pedindoTroca, setPedindoTroca] = useState<Ficha | null>(null);
  const origens = useRef(new Map<number, DOMRect>());
  const agora = minhaVez && servidor ? servidor : partida;
  const servem = minhaVez ? agora.servem : [];
  const { comprada, acumulado, regras } = agora;
  useEffect(() => {
    if (minhaVez) return;
    setPedindoCor(null);
    setPedindoTroca(null);
  }, [minhaVez]);

  const n = agora.quantas.length;
  const alvos: Alvo[] = eu === null ? [] : Array.from({ length: n - 1 }, (_, i) => (eu + i + 1) % n).map((k) => ({ n: k, nome: nomes[k], quantas: agora.quantas[k] }));

  function porQueNao() {
    if (comprada !== null) return 'Depois de comprar, só dá para jogar a carta que veio. Ou passe a vez.';
    if (!acumulado) return 'Essa não serve: jogue uma da mesma cor, do mesmo número ou do mesmo símbolo.';
    if (!regras.acumula) return `Nesta sala o +2 e o +4 não acumulam: compre ${acumulado}.`;
    const cima = cartaDe(agora.mesa.at(-1)!);
    return `Para não comprar ${acumulado}, só ${cima.tipo === 'mais2' ? 'com +2 ou +4' : 'com outro +4'}.`;
  }
  function jogar(ficha: Ficha) {
    if (ocupado) return;
    if (!minhaVez) return avisar('Ainda não é a sua vez.');
    if (!servem.includes(ficha)) return avisar(porQueNao());
    setPedindoCor(null);
    setPedindoTroca(null);
    if (escolheCor(ficha)) return setPedindoCor(ficha);
    // Com a última carta, o 7 só bate: não há mão para trocar.
    if (regras.seteTroca && numeroDe(ficha) === 7 && (agora.mao?.length ?? 0) > 1) return setPedindoTroca(ficha);
    pedir({ tipo: 'jogar', ficha });
  }
  function escolher(cor: Cor) {
    if (pedindoCor === null || ocupado) return;
    setPedindoCor(null);
    pedir({ tipo: 'jogar', ficha: pedindoCor, cor });
  }
  function trocarCom(com: number) {
    if (pedindoTroca === null || ocupado || com === eu) return;
    setPedindoTroca(null);
    pedir({ tipo: 'jogar', ficha: pedindoTroca, com });
  }
  function comprar() {
    if (ocupado) return;
    if (!minhaVez) return avisar('Ainda não é a sua vez.');
    if (comprada !== null) return avisar('Você já comprou. Jogue a carta que veio ou passe a vez.');
    setPedindoCor(null);
    setPedindoTroca(null);
    pedir({ tipo: 'comprar' });
  }

  const dando = !partida.lances.length;
  const semJogada = minhaVez && comprada === null && (servem.length === 0 || acumulado > 0);
  const trocando = pedindoTroca !== null;
  return (
    <>
      <div
        className="mesa-viva"
        data-dando={dando}
        data-trocando={trocando}
        // Escolhendo com quem trocar, tocar no lugar de alguém escolhe essa pessoa. As setas e os botões fazem o mesmo.
        onClick={
          trocando
            ? (e) => {
                const placa = (e.target as HTMLElement).closest<HTMLElement>('.assento .placa[data-lugar]');
                if (placa) trocarCom(Number(placa.dataset.lugar));
              }
            : undefined
        }
      >
        <div className="mesa-viva-dentro">
          {assentos}
          <MesaZas partida={partida} lance={lance} eu={eu} origens={origens} grito={grito} escolha={trocando && <EscolhaDaTroca alvos={alvos} aoEscolher={trocarCom} />} />
        </div>
      </div>
      <Monte cartas={partida.monte} chama={semJogada} virou={lance?.tipo === 'virou'} aoTocar={comprar} />
      {partida.mao && eu !== null && (
        <div className="sala-mao" data-dando={dando} data-escolhendo={pedindoCor !== null || undefined}>
          <MaoZas
            key={rodada}
            mao={partida.mao}
            lance={lance}
            eu={eu}
            sentido={partida.sentido}
            pessoas={partida.quantas.length}
            origens={origens}
            servem={servem}
            escolhida={pedindoCor ?? pedindoTroca}
            aoJogar={jogar}
            botoes={
              pedindoCor !== null ? (
                <SeletorDeCor carta={pedindoCor} ocupado={ocupado} aoEscolher={escolher} aoVoltar={() => setPedindoCor(null)} />
              ) : trocando ? (
                <div className="zas-alvos" role="group" aria-label="Trocar de mão com quem?">
                  <span className="zas-alvos-titulo">Trocar de mão com</span>
                  {alvos.map((a) => (
                    <button key={a.n} type="button" className="botao botao-branco" disabled={ocupado} onClick={() => trocarCom(a.n)}>
                      {a.nome}
                      <span className="font-semibold opacity-70">{plural(a.quantas, 'carta', 'cartas')}</span>
                    </button>
                  ))}
                  <button type="button" className="botao botao-vidro" onClick={() => setPedindoTroca(null)}>
                    Voltar
                  </button>
                </div>
              ) : (
                <>
                  <button type="button" className="botao botao-branco" data-chama={semJogada} disabled={ocupado || !minhaVez || comprada !== null} onClick={comprar}>
                    {acumulado ? `Comprar ${acumulado}` : 'Comprar'}
                  </button>
                  {minhaVez && comprada !== null && (
                    <button type="button" className="botao botao-vidro" disabled={ocupado} onClick={() => pedir({ tipo: 'passar' })}>
                      Passar a vez
                    </button>
                  )}
                </>
              )
            }
          />
        </div>
      )}
    </>
  );
}
