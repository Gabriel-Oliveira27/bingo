'use client';

import { useEffect, useState } from 'react';
import { Bola } from '@/components/bola';
import { Cartela } from '@/components/cartela';
import { Confete } from '@/components/enfeites';
import { Icone } from '@/components/icones';
import { PainelNumeros } from '@/components/painel-numeros';
import { letraDo } from '@/domain/bingo';
import { fraseDoEmpate, fraseDoGanhador, NOME_PREMIO, nomesDosPremios, type Premio, type Regras } from '@/domain/premios';
import type { EstadoEvento } from '@/server/eventos';

type BolaSorteada = EstadoEvento['bolas'][number];
type Jogador = EstadoEvento['jogadores'][number];

type PropsAviso = { quantos: number; esperando: boolean; aoRevisar: () => void; aoSeguir: () => void };

/** Aviso de canto: há gente com números sorteados sem marcar. Não mostra nomes, porque o telão é público. */
export function AvisoRevisao({ quantos, esperando, aoRevisar, aoSeguir }: PropsAviso) {
  return (
    <div
      role="alert"
      className="no-claro surgir flex max-w-[min(34rem,92vw)] items-center gap-4 rounded-[20px] bg-white p-3 pr-4 text-tinta shadow-[0_18px_50px_-12px_rgb(0_0_0/0.65)]"
    >
      <span className="relative grid size-14 flex-none place-items-center rounded-[14px] bg-azul text-white">
        <Icone nome="pessoas" className="size-7" />
        <span className="absolute -top-2 -right-2 grid min-w-7 place-items-center rounded-full bg-vermelho px-1.5 py-0.5 text-sm font-black">
          {quantos}
        </span>
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-lg leading-tight font-extrabold text-azul">{quantos} pessoas ficaram para trás</p>
        <p className="text-sm">
          Têm números que já saíram e ainda não marcaram.{esperando && ' O automático está esperando.'}
        </p>
        <div className="mt-2.5 flex gap-2">
          <button type="button" className="botao botao-vermelho px-4 py-2 text-sm" onClick={aoRevisar}>
            Fazer revisão
          </button>
          <button type="button" className="botao botao-claro px-4 py-2 text-sm" onClick={aoSeguir}>
            Seguir
          </button>
        </div>
      </div>
    </div>
  );
}

type PropsRevisao = {
  impressa: boolean;
  bolas: BolaSorteada[];
  total: number;
  atrasados: number;
  regras: Regras;
  /** Prêmios que já saíram nesta rodada. Só com cartelas impressas. */
  saidos: Premio[];
  aoContinuar: () => void;
  /** Só com cartelas impressas: a conferência confirmou o prêmio. O nome pode vir vazio. */
  aoBingo: (premio: Premio, nome: string) => void;
};

/** Com cartelas de papel o sistema não sabe quem ganhou nem com o quê: quem confere é que diz. */
function ConfirmarPremio({ regras, saidos, aoContinuar, aoBingo }: Pick<PropsRevisao, 'regras' | 'saidos' | 'aoContinuar' | 'aoBingo'>) {
  const [premio, setPremio] = useState<Premio>(regras.premios.find((p) => !saidos.includes(p)) ?? regras.premios.at(-1)!);
  const [nome, setNome] = useState('');
  return (
    <form
      className="mt-8 grid max-w-2xl gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        aoBingo(premio, nome.trim().replace(/\s+/g, ' '));
      }}
    >
      {regras.premios.length > 1 && (
        <fieldset>
          <legend className="font-bold">Qual prêmio?</legend>
          <div className="no-claro mt-2 flex flex-wrap gap-2">
            {regras.premios.map((p) => (
              <label key={p} className="escolha px-4 py-2.5 font-extrabold">
                <input type="radio" name="premio" className="sr-only" checked={premio === p} onChange={() => setPremio(p)} />
                {NOME_PREMIO[p]}
                {saidos.includes(p) && <span className="font-semibold"> (já saiu)</span>}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <label className="grid gap-2 font-bold">
        Quem ganhou? (opcional)
        <input className="campo text-lg" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={60} autoComplete="off" placeholder="Nome para aparecer no telão" />
      </label>
      <div className="flex flex-wrap gap-3">
        <button type="submit" className="botao botao-vermelho px-7 py-3.5 text-lg">
          Valeu, liberar o prêmio
        </button>
        <button type="button" className="botao botao-vidro px-7 py-3.5 text-lg" onClick={aoContinuar}>
          Não valeu, continuar
        </button>
      </div>
    </form>
  );
}

/**
 * Tela de revisão: todos os números que saíram, bem grandes. Com cartelas no celular, é a pausa para todo mundo
 * conferir a sua; com cartelas impressas, é onde se confere no olho a cartela de quem gritou BINGO.
 */
export function Revisao({ impressa, bolas, total, atrasados, regras, saidos, aoContinuar, aoBingo }: PropsRevisao) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-revisao"
      className="fixed inset-0 z-30 overflow-y-auto bg-azul text-white"
    >
      <div className="fita" />
      <div className="mx-auto grid min-h-[calc(100dvh-10px)] max-w-[130rem] content-center items-center gap-x-14 gap-y-8 px-[4vw] py-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <PainelNumeros sorteados={new Set(bolas.map((b) => b.numero))} total={total} ultimo={bolas.at(-1)?.numero} tom="azul" />
        <div>
          <h2 id="titulo-revisao" className="text-[clamp(2.2rem,4.5vw,5rem)] leading-none font-extrabold">
            {impressa ? 'Conferência' : 'Revisão'}
          </h2>
          <p className="mt-4 text-[clamp(1.1rem,1.6vw,1.9rem)] font-semibold">
            {impressa
              ? `Compare a cartela com os números acesos. Dá prêmio: ${nomesDosPremios(regras.premios)}.`
              : atrasados === 0
                ? 'Todo mundo está com a cartela em dia.'
                : `Confira sua cartela. ${atrasados === 1 ? '1 pessoa ainda tem' : `${atrasados} pessoas ainda têm`} números para marcar.`}
          </p>
          <h3 className="mt-8 text-[clamp(1rem,1.2vw,1.4rem)] font-bold text-white/85">
            {bolas.length === 1 ? 'Saiu 1 bola' : `Saíram ${bolas.length} bolas, nesta ordem`}
          </h3>
          <ol className="mt-3 flex flex-wrap gap-2">
            {bolas.map((b) => (
              <li key={b.numero}>
                <Bola numero={b.numero} total={total} pequena tamanho="clamp(2.4rem,4.6vh,4rem)" />
              </li>
            ))}
          </ol>
          {impressa ? (
            <ConfirmarPremio {...{ regras, saidos, aoContinuar, aoBingo }} />
          ) : (
            <button type="button" autoFocus className="botao botao-vermelho mt-8 px-8 py-4 text-xl" onClick={aoContinuar}>
              Voltar ao sorteio
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

type PropsBingo = {
  premio: Premio;
  /** O que se ganha, se alguém escreveu na configuração. */
  brinde?: string;
  /** Nulo com cartelas impressas: o sistema não sabe de quem é. */
  vencedor: Jogador | null;
  /** Nomes de quem fechou na mesma bola e perdeu o desempate. */
  empatados: string[];
  /** Nome digitado na conferência das cartelas impressas. */
  nome?: string;
  bolas: BolaSorteada[];
  total: number;
  /** Prêmios que ainda vão sair nesta rodada. */
  restantes: Premio[];
  /** A mesma bola deu outro prêmio, que aparece em seguida. */
  temOutro: boolean;
  aoVoltar: () => void;
  aoNovaRodada: () => void;
};

/** A festa de um prêmio: quem ganhou, com o quê, o que levou e a cartela, por cima de tudo. */
export function FestaBingo({ premio, brinde, vencedor, empatados, nome, bolas, total, restantes, temOutro, aoVoltar, aoNovaRodada }: PropsBingo) {
  const vitoria = vencedor?.vitorias.find((v) => v.premio === premio);
  const decisiva = vitoria ? bolas.find((b) => b.ordem === vitoria.bola) : null;
  const frase = fraseDoGanhador(vencedor?.nome ?? nome, brinde);
  const saiu = new Set(bolas.map((b) => b.numero));

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') aoVoltar();
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [aoVoltar]);

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="titulo-bingo"
      className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-vermelho p-6"
    >
      <Confete quantidade={160} atrasDeTexto />
      <div
        className={`bingo-pulo relative grid items-center gap-10 ${vencedor ? 'lg:grid-cols-[minmax(0,auto)_minmax(0,24rem)]' : 'text-center'}`}
      >
        <div className={vencedor ? 'text-center lg:text-left' : ''}>
          <p id="titulo-bingo" className="text-[clamp(3.2rem,8.5vw,11rem)] leading-[0.9] font-black">
            Prêmio
            <br />
            Liberado!
          </p>
          <p className="mt-6 inline-block rounded-[0.4em] bg-white px-[0.5em] py-[0.15em] text-[clamp(1.3rem,2.6vw,2.8rem)] leading-tight font-black text-vermelho">
            {NOME_PREMIO[premio]}
          </p>
          {frase && <p className="mt-4 text-[clamp(1.6rem,3.6vw,3.8rem)] leading-tight font-black text-balance break-words">{frase}</p>}
          {empatados.length > 0 && <p className="mt-4 text-[clamp(1.1rem,1.8vw,2rem)] font-bold">{fraseDoEmpate(empatados)}</p>}
          <p className="mt-4 text-[clamp(1.1rem,1.8vw,2rem)] font-bold">
            {decisiva
              ? `Fechou com a ${decisiva.ordem}ª bola, o ${letraDo(decisiva.numero, total)}-${decisiva.numero}.`
              : `Depois de ${bolas.length === 1 ? '1 bola' : `${bolas.length} bolas`}.`}
            {restantes.length > 0 && ` Ainda ${restantes.length === 1 ? 'vale' : 'valem'} ${nomesDosPremios(restantes)}.`}
          </p>
          <div className={`mt-10 flex flex-wrap justify-center gap-3 ${vencedor ? 'lg:justify-start' : ''}`}>
            <button type="button" autoFocus className="botao botao-branco px-6 py-3" onClick={aoVoltar}>
              {temOutro ? 'Próximo prêmio' : restantes.length > 0 ? 'Continuar o sorteio' : 'Fechar'}
            </button>
            {/* Com prêmio por sair, recomeçar aqui seria um clique errado. O menu do telão continua oferecendo. */}
            {restantes.length === 0 && !temOutro && (
              <button type="button" className="botao bg-vermelho-escuro px-6 py-3 text-white hover:bg-tinta" onClick={aoNovaRodada}>
                <Icone nome="novaRodada" />
                Nova rodada
              </button>
            )}
          </div>
        </div>
        {vencedor && (
          <div className="mx-auto w-[min(80vw,24rem,52vh)] -rotate-2 rounded-[24px] bg-white p-3 shadow-[0_30px_60px_-20px_rgb(0_0_0/0.6)]">
            <Cartela
              numeros={vencedor.numeros}
              marcados={new Set(vencedor.numeros.filter((n) => saiu.has(n)))}
              destaque={new Set(vitoria?.grupo)}
            />
          </div>
        )}
      </div>
    </div>
  );
}
