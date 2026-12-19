'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useId, useRef, useState } from 'react';
import { Dialogo } from '@/components/dialogo';
import { Icone } from '@/components/icones';
import { prepararSons, somAcabou, somCarta, somChegou, somLetraCerta, somLetraErrada, somPassou, somPedra, somSuaVez, somVenceu } from '@/components/sons';
import { SimboloZenir } from '@/components/marca';
import { TituloJogo, useNomes } from '@/components/nomes-dos-jogos';
import { useConsulta } from '@/components/use-consulta';
import { useTelaAcesa } from '@/components/use-tela-acesa';
import type { LanceDomino } from '@/domain/jogos/domino';
import type { LanceForca } from '@/domain/jogos/forca';
import type { LancePife } from '@/domain/jogos/pife';
import type { LanceZas } from '@/domain/jogos/zas';
import type { ChaveReacao } from '@/domain/reacoes';
import type { EstadoSala } from '@/server/salas';
import { registrarPartida, useAviso } from '../../jogos/partida';
import type { Lance } from '../encenacao';
import { pedirSala } from '../pedir';
import { Regras } from '../regras';
import { Entrada, Espera } from './espera';
import { Assentos, Placa } from './assentos';
import { SeloDoBloqueio } from './efeitos-zas';
import { gritoDa, pontos, situacao, timeDe } from './frases';
import { JogoDomino } from './jogo-domino';
import { JogoForca } from './jogo-forca';
import { JogoPife } from './jogo-pife';
import { JogoZas } from './jogo-zas';
import { BotaoReagir, ComReacoes } from './reacoes';
import { Resultado } from './resultado';
import { useEncenacao } from './use-encenacao';
import { VOO_MS } from './voar';

/** De quanto em quanto tempo a sala é consultada: é o ritmo do "ao vivo". */
const CONSULTA_MS = 900;
/** Tempo de ver a última jogada e as mãos de todos viradas antes de o resultado cobrir a mesa. */
const RESULTADO_MS = 2600;

type Props = {
  inicial: EstadoSala;
  nickSugerido: string;
  endereco: string;
  qrSvg: string;
  /** Para onde vai quem sai: o convidado não abre a página do jogo se ele não for aberto a convidados. */
  saida: string;
};

export function TelaSala({ inicial, nickSugerido, endereco, qrSvg, saida }: Props) {
  const url = `/api/salas/${inicial.codigo}`;
  const router = useRouter();
  const { dados, status, semConexao } = useConsulta<EstadoSala>(url, CONSULTA_MS);
  /** A última resposta de um pedido daqui: chega antes da próxima consulta. */
  const [resposta, setResposta] = useState(inicial);
  // Vale a mais nova das duas. Uma consulta que saiu antes do pedido não desfaz a jogada na tela.
  const doServidor = dados && dados.versao >= resposta.versao ? dados : resposta;
  // O que a mesa mostra: os lances novos, um de cada vez, até chegar na sala do servidor.
  const { cena: sala, lance, ultimo } = useEncenacao(doServidor);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState<{ texto: string; n: number } | null>(null);
  const [regras, setRegras] = useState(false);
  const nomeDe = useNomes();
  const [saindo, setSaindo] = useState(false);
  const idRegras = useId();
  const idSair = useId();

  const { eu, partida, fase } = sala;
  // Com a minha carta ainda voando do monte já dá para descartar, e com a letra certa ainda no ar, dizer outra: quem joga
  // rápido não espera a animação.
  const continuo = sala.jogo !== 'domino' && lance?.lugar === eu && ultimo && doServidor.fase === 'jogando' && doServidor.vez === eu;
  const minhaVez = fase === 'jogando' && eu !== null && sala.vez === eu && (!lance || continuo);
  const terminou = !!partida?.fim && (fase === 'intervalo' || fase === 'fim');
  const [resultado, fecharResultado] = useAviso(terminou, RESULTADO_MS);
  useTelaAcesa(fase === 'jogando' && eu !== null);
  useSonsDaSala(sala, lance);
  usePlacarDaSala(sala);

  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 3200);
    return () => clearTimeout(t);
  }, [aviso]);
  const avisar = (texto: string) => setAviso((a) => ({ texto, n: (a?.n ?? 0) + 1 }));

  async function pedir(pedido: { tipo: string; [campo: string]: unknown }) {
    if (ocupado) return;
    prepararSons('sala');
    setOcupado(true);
    const r = await pedirSala(url, pedido);
    if ('erro' in r) avisar(r.erro);
    else if (pedido.tipo === 'sair') return router.push(saida);
    else setResposta(r.sala);
    setOcupado(false);
  }

  /** A reação vai por fora da fila dos lances: não espera uma jogada terminar nem segura a próxima. */
  async function reagir(qual: ChaveReacao) {
    const r = await pedirSala(url, { tipo: 'reagir', qual });
    if ('erro' in r) avisar(r.erro);
    else setResposta((atual) => (r.sala.versao > atual.versao ? r.sala : atual));
  }

  if (status === 404)
    return (
      <main className="conteudo grid flex-1 place-content-center py-10 text-center">
        <p className="text-2xl font-extrabold">Esta sala não existe mais.</p>
        <p className="mt-6">
          <button type="button" className="botao botao-branco" onClick={() => router.push(saida)}>
            Ver os jogos
          </button>
        </p>
      </main>
    );

  const faixa = semConexao ? (
    <p role="status" className="sala-faixa">
      Sem conexão. Tentando de novo…
    </p>
  ) : eu !== null && sala.lugares[eu].ausente ? (
    <p role="status" className="sala-faixa">
      Você demorou, e o computador está jogando por você.
      <button type="button" className="botao botao-branco px-4 py-1.5" onClick={() => pedir({ tipo: 'voltar' })}>
        Voltar a jogar
      </button>
    </p>
  ) : null;

  const avisoNaTela = aviso && (
    <p key={aviso.n} role="alert" className="sala-aviso surgir">
      {aviso.texto}
    </p>
  );

  if (fase === 'espera' || !partida)
    return (
      <ComReacoes reacoes={doServidor.reacoes}>
        {faixa}
        <Espera
          sala={sala}
          endereco={endereco}
          qrSvg={qrSvg}
          nickSugerido={nickSugerido}
          ocupado={ocupado}
          entrar={(nick) => pedir({ tipo: 'entrar', nick })}
          pedir={pedir}
          reagir={reagir}
        />
        {avisoNaTela}
      </ComReacoes>
    );

  const doJogo = {
    eu,
    minhaVez,
    ocupado,
    grito: gritoDa(sala, lance, nomeDe(sala.jogo)),
    pedir,
    avisar,
    assentos: <Assentos sala={sala} lance={lance} versao={doServidor.versao} />,
  };

  return (
    <ComReacoes reacoes={doServidor.reacoes}>
      {faixa}
      <main className="conteudo sala" data-jogo={sala.jogo} data-eu={eu !== null}>
        <div className="mesa-tampo" aria-hidden>
          <SimboloZenir className="mesa-tampo-marca" />
        </div>
        <div className="sala-barra">
          <TituloJogo jogo={sala.jogo} altura="clamp(1.500rem, 1.100rem + 1vw, 2.250rem)" />
          <p className="sala-barra-numeros">
            Rodada {sala.rodada} · até {pontos(sala.opcoes.ate)}
            <span className="block">
              Sala <b className="tracking-[0.08em]">{sala.codigo}</b>
            </span>
          </p>
          <div className="ml-auto flex gap-1.5">
            {eu !== null && <BotaoReagir reagir={reagir} />}
            <button type="button" className="botao botao-vidro p-2.5" aria-label="Como se joga" title="Como se joga" onClick={() => setRegras(true)}>
              <Icone nome="dica" className="size-4.5" />
            </button>
            {eu !== null && (
              <button type="button" className="botao botao-vidro p-2.5" aria-label="Sair da sala" title="Sair da sala" onClick={() => setSaindo(true)}>
                <Icone nome="sair" className="size-4.5" />
              </button>
            )}
          </div>
        </div>
        <p className="sala-situacao" role="status" data-minha={minhaVez}>
          {terminou ? (
            <button
              type="button"
              className="botao botao-branco px-4 py-1.5"
              disabled={eu === null || ocupado || (fase !== 'fim' && sala.lugares[eu].pronto)}
              onClick={() => pedir({ tipo: fase === 'fim' ? 'de-novo' : 'continuar' })}
            >
              {fase === 'fim' ? 'Jogar de novo' : 'Próxima rodada'}
            </button>
          ) : (
            situacao(sala, lance)
          )}
        </p>
        {eu !== null && (
          <div className="sala-eu">
            <Placa sala={sala} n={eu} versao={doServidor.versao}>
              <SeloDoBloqueio lance={lance} n={eu} />
            </Placa>
          </div>
        )}
        {sala.jogo === 'domino' ? (
          <JogoDomino {...doJogo} partida={sala.partida!} lance={lance as LanceDomino | null} />
        ) : sala.jogo === 'pife' ? (
          <JogoPife
            {...doJogo}
            rodada={`${sala.codigo}:${sala.rodada}`}
            partida={sala.partida!}
            lance={lance as LancePife | null}
            bater={doServidor.jogo === 'pife' ? (doServidor.partida?.bater ?? null) : null}
          />
        ) : sala.jogo === 'zas' ? (
          <JogoZas
            {...doJogo}
            rodada={`${sala.codigo}:${sala.rodada}`}
            partida={sala.partida!}
            lance={lance as LanceZas | null}
            servidor={doServidor.jogo === 'zas' && doServidor.rodada === sala.rodada ? doServidor.partida : null}
            nomes={sala.lugares.map((l) => l.nome)}
          />
        ) : (
          <JogoForca {...doJogo} nomes={sala.lugares.map((l) => l.nome)} partida={sala.partida!} lance={lance as LanceForca | null} />
        )}
        {eu === null && (
          <div className="sala-mao sala-assistindo">
            <Entrada sala={sala} nickSugerido={nickSugerido} ocupado={ocupado} entrar={(nick) => pedir({ tipo: 'entrar', nick })} />
          </div>
        )}
      </main>
      {avisoNaTela}
      {resultado && <Resultado sala={sala} ocupado={ocupado} pedir={pedir} reagir={reagir} aoFechar={fecharResultado} />}
      {regras && (
        <Dialogo titulo={idRegras} aoFechar={() => setRegras(false)} className="max-w-xl">
          <h2 id={idRegras} className="mb-3 text-2xl font-extrabold text-azul">
            Como se joga
          </h2>
          <Regras jogo={sala.jogo} regras={sala.opcoes.regras} />
          <button type="button" className="botao botao-azul mt-5 w-full" onClick={() => setRegras(false)}>
            Voltar ao jogo
          </button>
        </Dialogo>
      )}
      {saindo && (
        <Dialogo titulo={idSair} aoFechar={() => setSaindo(false)} className="max-w-md text-center">
          <h2 id={idSair} className="text-2xl font-extrabold text-azul">
            Sair da sala?
          </h2>
          <p className="mt-2">O computador assume o seu lugar. Dá para voltar pelo mesmo convite enquanto houver um computador na mesa.</p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <button type="button" className="botao botao-vermelho" disabled={ocupado} onClick={() => pedir({ tipo: 'sair' })}>
              Sair
            </button>
            <button type="button" className="botao botao-claro" onClick={() => setSaindo(false)}>
              Continuar jogando
            </button>
          </div>
        </Dialogo>
      )}
    </ComReacoes>
  );
}

/** Os sons do que acontece na mesa, cada um na hora do lance dele, e os de quem chega, da minha vez e do fim da rodada. */
function useSonsDaSala(sala: EstadoSala, lance: Lance | null) {
  const n = lance?.n;
  useEffect(() => {
    if (!lance) return;
    // A pedra e a carta soam quando pousam; a compra, quando sai do monte.
    if (lance.tipo === 'jogou' || lance.tipo === 'descartou' || lance.tipo === 'baixou') {
      const t = setTimeout(lance.tipo === 'jogou' ? somPedra : somCarta, VOO_MS * 0.88);
      return () => clearTimeout(t);
    }
    if (lance.tipo === 'disse' || lance.tipo === 'chutou') {
      const casas = lance.tipo === 'disse' ? lance.casas.length : lance.certo ? 6 : 0;
      const t = setTimeout(() => (casas ? somLetraCerta(casas) : somLetraErrada()), VOO_MS * 0.88);
      return () => clearTimeout(t);
    }
    if (lance.tipo === 'passou') somPassou();
    else if (lance.tipo === 'virou') somCarta(5);
    else somCarta('quantas' in lance ? lance.quantas : 1);
    // Uma vez por lance.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n]);

  const antes = useRef(sala);
  useEffect(() => {
    const a = antes.current;
    antes.current = sala;
    if (a === sala || lance) return;
    if (sala.fase === 'espera' && sala.lugares.length > a.lugares.length) return somChegou();
    if (sala.rodada !== a.rodada) return somCarta(8);
    const fim = sala.partida?.fim;
    if (fim && a.fase === 'jogando') {
      const ganhei = fim.lugar !== null && timeDe(sala, fim.lugar).some((l) => l.n === sala.eu);
      return ganhei ? somVenceu() : somAcabou();
    }
  }, [sala, lance]);

  // A minha vez soa quando a mesa termina de mostrar o que os outros fizeram, e não de novo no meio dela.
  const minha = sala.fase === 'jogando' && sala.eu !== null && sala.vez === sala.eu && !lance;
  const outroJogou = useRef(false);
  const deOutro = !!lance && lance.lugar !== sala.eu;
  useEffect(() => {
    if (deOutro) outroJogou.current = true;
    if (!minha || !outroJogou.current) return;
    outroJogou.current = false;
    somSuaVez();
  }, [minha, deOutro]);
}

/**
 * Quando a partida acaba (alguém chegou aos pontos), ela entra no placar, se quem joga aqui entrou com usuário (só com o
 * nick da mesa, não). A mesma partida não entra duas vezes: a sala continua sendo consultada depois do fim.
 */
function usePlacarDaSala(sala: EstadoSala) {
  const fim = sala.fase === 'fim' ? sala.partida?.fim : null;
  const eu = sala.eu;
  const id = fim && eu !== null ? `sala:${sala.codigo}:${sala.rodada}:${sala.placar.join('-')}` : null;
  useEffect(() => {
    if (!id || !fim || eu === null) return;
    const venceu = fim.lugar !== null && timeDe(sala, fim.lugar).some((l) => l.n === eu);
    registrarPartida({ id, jogo: sala.jogo, venceu, pontos: sala.placar[eu] ?? null });
    // Uma vez por partida: o id muda só quando acaba outra.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
}
