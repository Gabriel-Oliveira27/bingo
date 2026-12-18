'use client';

import { useEffect, useState } from 'react';
import { Bola } from '@/components/bola';
import { Cartela } from '@/components/cartela';
import { Confete } from '@/components/enfeites';
import { Icone } from '@/components/icones';
import { PainelNumeros } from '@/components/painel-numeros';
import { type Centro, letraDo } from '@/domain/bingo';
import { MAX_NO_PAPEL } from '@/domain/desempate';
import { cedoDemais, fraseDoEmpate, fraseDoGanhador, fraseDosDeFora, NOME_PREMIO, nomesDosPremios, type Premio, type Regras } from '@/domain/premios';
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
  /** Quantas cartelas ainda têm número que saiu sem marcar. */
  pendentes: number;
  regras: Regras;
  /** Prêmios que já saíram nesta rodada. Só com cartelas impressas. */
  saidos: Premio[];
  aoContinuar: () => void;
  /** Marca, por quem falta, os números que já saíram. Retorna a mensagem de erro, ou null. */
  aoMarcar: () => Promise<string | null>;
  /**
   * Só com cartelas impressas: a conferência confirmou o prêmio. Com um nome só, ele pode vir vazio; com mais de um,
   * empataram. Retorna a mensagem de erro, ou null.
   */
  aoBingo: (premio: Premio, nomes: string[]) => Promise<string | null>;
};

/** Com cartelas de papel o sistema não sabe quem ganhou nem com o quê: quem confere é que diz. */
function ConfirmarPremio({
  regras,
  saidos,
  aoContinuar,
  aoBingo,
  quantas,
}: Pick<PropsRevisao, 'regras' | 'saidos' | 'aoContinuar' | 'aoBingo'> & { /** Bolas que já saíram. */ quantas: number }) {
  // Com poucas bolas, alguns prêmios ainda não podem ter saído: ficam de fora da escolha.
  const cedo = (p: Premio) => cedoDemais(p, quantas) !== null;
  const [premio, setPremio] = useState<Premio>(
    regras.premios.find((p) => !saidos.includes(p) && !cedo(p)) ?? regras.premios.find((p) => !saidos.includes(p)) ?? regras.premios.at(-1)!,
  );
  const [nomes, setNomes] = useState(['']);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const empate = nomes.length > 1;
  const mudar = (i: number, nome: string) => setNomes((n) => n.map((x, j) => (j === i ? nome : x)));
  return (
    <form
      className="mt-8 grid max-w-2xl gap-5"
      onSubmit={async (e) => {
        e.preventDefault();
        setEnviando(true);
        setErro(
          await aoBingo(
            premio,
            nomes.map((n) => n.trim().replace(/\s+/g, ' ')),
          ),
        );
        setEnviando(false);
      }}
    >
      {regras.premios.length > 1 && (
        <fieldset>
          <legend className="font-bold">Qual prêmio?</legend>
          <div className="no-claro mt-2 flex flex-wrap gap-2">
            {regras.premios.map((p) => (
              <label key={p} className="escolha px-4 py-2.5 font-extrabold">
                <input type="radio" name="premio" className="sr-only" checked={premio === p} disabled={cedo(p)} onChange={() => setPremio(p)} />
                {NOME_PREMIO[p]}
                {saidos.includes(p) && <span className="font-semibold"> (já saiu)</span>}
                {cedo(p) && <span className="font-semibold"> (cedo)</span>}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <fieldset className="grid gap-2">
        <legend className="mb-2 font-bold">{empate ? 'Quem empatou?' : 'Quem ganhou? (opcional)'}</legend>
        {nomes.map((nome, i) => (
          <div key={i} className="flex gap-2">
            <input
              className="campo text-lg"
              aria-label={empate ? `Nome da ${i + 1}ª pessoa` : 'Nome de quem ganhou'}
              value={nome}
              onChange={(e) => mudar(i, e.target.value)}
              maxLength={60}
              required={empate}
              autoFocus={i > 0}
              autoComplete="off"
              placeholder={empate ? `${i + 1}ª pessoa` : 'Nome para aparecer no telão'}
            />
            {empate && (
              <button type="button" className="botao botao-vidro flex-none px-3.5" aria-label={`Tirar a ${i + 1}ª pessoa`} onClick={() => setNomes((n) => n.filter((_, j) => j !== i))}>
                <Icone nome="fechar" />
              </button>
            )}
          </div>
        ))}
        {nomes.length < MAX_NO_PAPEL && (
          <button type="button" className="justify-self-start py-1 font-bold underline underline-offset-4" onClick={() => setNomes((n) => [...n, ''])}>
            {empate ? 'Mais uma pessoa' : 'Outra pessoa fechou na mesma bola'}
          </button>
        )}
      </fieldset>
      {erro && (
        <p role="alert" className="rounded-[14px] bg-white px-4 py-3 font-bold text-vermelho-escuro">
          {erro}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={enviando} className="botao botao-vermelho px-7 py-3.5 text-lg">
          {empate ? 'Valeu, fazer o desempate' : 'Valeu, liberar o prêmio'}
        </button>
        <button type="button" disabled={enviando} className="botao botao-vidro px-7 py-3.5 text-lg" onClick={aoContinuar}>
          Não valeu, continuar
        </button>
      </div>
    </form>
  );
}

/** Voltar ao sorteio ou, se ainda falta gente marcar, marcar por elas antes. */
function FimDaRevisao({ pendentes, aoContinuar, aoMarcar }: Pick<PropsRevisao, 'pendentes' | 'aoContinuar' | 'aoMarcar'>) {
  const [estado, setEstado] = useState<'nada' | 'marcando' | 'marcou'>('nada');
  const [erro, setErro] = useState<string | null>(null);
  async function marcar() {
    setEstado('marcando');
    const e = await aoMarcar();
    setErro(e);
    setEstado(e ? 'nada' : 'marcou');
  }
  return (
    <div className="mt-8">
      <div className="flex flex-wrap gap-3">
        <button type="button" autoFocus className="botao botao-vermelho px-8 py-4 text-xl" onClick={aoContinuar}>
          Voltar ao sorteio
        </button>
        {pendentes > 0 && (
          <button type="button" disabled={estado === 'marcando'} className="botao botao-branco px-6 py-4 text-lg" onClick={() => void marcar()}>
            <Icone nome="check" />
            {estado === 'marcando' ? 'Marcando…' : pendentes === 1 ? 'Marcar para quem falta (1 cartela)' : `Marcar para quem falta (${pendentes} cartelas)`}
          </button>
        )}
      </div>
      <p role="status" className="mt-3 min-h-7 text-lg font-bold">
        {estado === 'marcou' && pendentes === 0 && 'Pronto, os números que faltavam foram marcados.'}
      </p>
      {erro && (
        <p role="alert" className="inline-block rounded-[14px] bg-white px-4 py-3 font-bold text-vermelho-escuro">
          {erro}
        </p>
      )}
    </div>
  );
}

/**
 * Tela de revisão:
/**
 * Tela de revisão: todos os números que saíram, bem grandes. Com cartelas no celular, é a pausa para todo mundo
 * conferir a sua; com cartelas impressas, é onde se confere no olho a cartela de quem gritou BINGO.
 */
export function Revisao({ impressa, bolas, total, pendentes, regras, saidos, aoContinuar, aoMarcar, aoBingo }: PropsRevisao) {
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
              : pendentes === 0
                ? 'Todas as cartelas estão em dia.'
                : `Confira sua cartela. ${pendentes === 1 ? '1 pessoa ainda tem' : `${pendentes} pessoas ainda têm`} números para marcar.`}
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
            <ConfirmarPremio {...{ regras, saidos, aoContinuar, aoBingo }} quantas={bolas.length} />
          ) : (
            <FimDaRevisao {...{ pendentes, aoContinuar, aoMarcar }} />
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
  /** Em que brincadeira ele foi decidido: "na roleta". Sem ela, foi um sorteio do sistema. */
  desempate?: string;
  /** Nomes de quem também fechou, mas não podia levar por já ter ganhado. */
  deFora: string[];
  /** Nome digitado na conferência das cartelas impressas. */
  nome?: string;
  bolas: BolaSorteada[];
  total: number;
  centro: Centro;
  /** Prêmios que ainda vão sair nesta rodada. */
  restantes: Premio[];
  /** A mesma bola deu outro prêmio, que aparece em seguida. */
  temOutro: boolean;
  aoVoltar: () => void;
  aoNovaRodada: () => void;
};

/** A festa de um prêmio: quem ganhou, com o quê, o que levou e a cartela, por cima de tudo. */
export function FestaBingo(props: PropsBingo) {
  const { premio, brinde, vencedor, empatados, desempate, deFora, nome, bolas, total, centro, restantes, temOutro, aoVoltar, aoNovaRodada } = props;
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
          {[fraseDoEmpate(empatados, desempate), fraseDosDeFora(deFora)].filter(Boolean).map((f) => (
            <p key={f} className="mt-4 text-[clamp(1.1rem,1.8vw,2rem)] font-bold text-balance">
              {f}
            </p>
          ))}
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
              centro={centro}
              marcados={new Set(vencedor.numeros.filter((n) => saiu.has(n)))}
              destaque={new Set(vitoria?.grupo)}
            />
          </div>
        )}
      </div>
    </div>
  );
}
