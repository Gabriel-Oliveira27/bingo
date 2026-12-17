'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useId, useRef, useState } from 'react';
import { Dialogo } from '@/components/dialogo';
import { Icone } from '@/components/icones';
import { prepararSons, somAcabou, somCarta, somChegou, somPassou, somPedra, somSuaVez, somVenceu } from '@/components/sons';
import { Titulo } from '@/components/titulo';
import { useConsulta } from '@/components/use-consulta';
import { useTelaAcesa } from '@/components/use-tela-acesa';
import type { EstadoSala } from '@/server/salas';
import { useAviso } from '../../jogos/partida';
import { pedirSala } from '../pedir';
import { Regras } from '../regras';
import { Entrada, Espera } from './espera';
import { pontos, situacao, timeDe } from './frases';
import { Lugares } from './lugares';
import { MesaDomino } from './mesa-domino';
import { MesaPife } from './mesa-pife';
import { Resultado } from './resultado';

/** De quanto em quanto tempo a sala é consultada: é o ritmo do "ao vivo". */
const CONSULTA_MS = 900;
/** Tempo de ver a última jogada antes de o resultado cobrir a mesa. */
const RESULTADO_MS = 1500;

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
  const sala = dados && dados.versao >= resposta.versao ? dados : resposta;
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState<{ texto: string; n: number } | null>(null);
  const [regras, setRegras] = useState(false);
  const [saindo, setSaindo] = useState(false);
  const idRegras = useId();
  const idSair = useId();

  const { eu, partida, fase } = sala;
  const minhaVez = fase === 'jogando' && eu !== null && sala.vez === eu;
  const terminou = !!partida?.fim && (fase === 'intervalo' || fase === 'fim');
  const [resultado, fecharResultado] = useAviso(terminou, RESULTADO_MS);
  useTelaAcesa(fase === 'jogando' && eu !== null);
  useSonsDaSala(sala);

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
      <>
        {faixa}
        <Espera sala={sala} endereco={endereco} qrSvg={qrSvg} nickSugerido={nickSugerido} ocupado={ocupado} entrar={(nick) => pedir({ tipo: 'entrar', nick })} pedir={pedir} />
        {avisoNaTela}
      </>
    );

  return (
    <>
      {faixa}
      <main className="conteudo sala" data-jogo={sala.jogo}>
        <div className="sala-barra">
          <Titulo nome={sala.jogo} altura="clamp(1.500rem, 1.100rem + 1vw, 2.250rem)" />
          <p className="sala-barra-numeros">
            Rodada {sala.rodada} · até {pontos(sala.opcoes.ate)}
            <span className="block">
              Sala <b className="tracking-[0.08em]">{sala.codigo}</b>
            </span>
          </p>
          <div className="ml-auto flex gap-1.5">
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
        <Lugares sala={sala} />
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
            situacao(sala)
          )}
        </p>
        {sala.jogo === 'domino' ? (
          <MesaDomino partida={sala.partida!} minhaVez={minhaVez} ocupado={ocupado} jogar={(pedra, ponta) => pedir({ tipo: 'jogar', pedra, ponta })} avisar={avisar} />
        ) : (
          <MesaPife rodada={`${sala.codigo}:${sala.rodada}`} partida={sala.partida!} minhaVez={minhaVez} ocupado={ocupado} pedir={pedir} avisar={avisar} />
        )}
        {eu === null && (
          <div className="sala-mao sala-assistindo">
            <Entrada sala={sala} nickSugerido={nickSugerido} ocupado={ocupado} entrar={(nick) => pedir({ tipo: 'entrar', nick })} />
          </div>
        )}
      </main>
      {avisoNaTela}
      {resultado && <Resultado sala={sala} ocupado={ocupado} pedir={pedir} aoFechar={fecharResultado} />}
      {regras && (
        <Dialogo titulo={idRegras} aoFechar={() => setRegras(false)} className="max-w-xl">
          <h2 id={idRegras} className="mb-3 text-2xl font-extrabold text-azul">
            Como se joga
          </h2>
          <Regras jogo={sala.jogo} />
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
    </>
  );
}

/** Os sons do que muda de uma consulta para outra: a jogada de alguém, quem chega, a minha vez e o fim da rodada. */
function useSonsDaSala(sala: EstadoSala) {
  const antes = useRef(sala);
  useEffect(() => {
    const a = antes.current;
    antes.current = sala;
    if (a.versao === sala.versao) return;
    if (sala.fase === 'espera' && sala.lugares.length > a.lugares.length) somChegou();
    if (sala.rodada !== a.rodada) return somCarta(3);
    const p = sala.partida;
    if (!p) return;
    if (p.fim && !a.partida?.fim) {
      const ganhei = p.fim.lugar !== null && timeDe(sala, p.fim.lugar).some((l) => l.n === sala.eu);
      return ganhei ? somVenceu() : somAcabou();
    }
    const visto = a.partida?.lances.at(-1)?.n ?? 0;
    const novos = p.lances.filter((l) => l.n > visto);
    if (novos.some((l) => l.tipo === 'jogou')) somPedra();
    else if (novos.some((l) => l.tipo === 'comprou' || l.tipo === 'descartou')) somCarta();
    if (novos.some((l) => l.tipo === 'passou')) setTimeout(somPassou, 260);
    if (sala.eu !== null && sala.vez === sala.eu && a.vez !== sala.eu) setTimeout(somSuaVez, 320);
  }, [sala]);
}
