'use client';

import { useRouter } from 'next/navigation';
import { useId, useState } from 'react';
import { FrenteZas } from '@/components/carta-zas';
import { Dialogo } from '@/components/dialogo';
import { Icone } from '@/components/icones';
import { Interruptor } from '@/components/interruptor';
import { TituloJogo } from '@/components/nomes-dos-jogos';
import { lerRegras, resumoDasRegras, type Ficha, type RegrasZas } from '@/domain/jogos/zas';
import { FORMATOS_DE_SALA, lerCodigo, lerOpcoes, type JogoDeSala } from '@/domain/sala';
import { Escolha } from '../jogos/moldura';
import { CampoNick, useNick } from './nick';
import { pedirSala } from './pedir';
import { Regras } from './regras';

const RESUMO: Record<JogoDeSala, string> = {
  domino: 'De duas a quatro pessoas, cada uma no seu aparelho.',
  pife: 'De duas a dez pessoas, cada uma no seu aparelho.',
  forca: 'De duas a dez pessoas, cada uma no seu aparelho, todas atrás da mesma palavra.',
  zas: 'De duas a quatro pessoas, cada uma no seu aparelho. Quem ficar sem cartas primeiro ganha.',
};

/** Antes da mesa: escolher como vai ser a sala e abrir, jogar com o computador ou entrar com um código. */
export function SalaNova({ jogo, nickSugerido }: { jogo: JogoDeSala; nickSugerido: string }) {
  const router = useRouter();
  const { vagas, ate } = FORMATOS_DE_SALA[jogo];
  const [opcoes, setOpcoes] = useState(() => lerOpcoes(jogo, null));
  const [nick, setNick, guardarNick] = useNick(nickSugerido);
  const [codigo, setCodigo] = useState('');
  const [abrindo, setAbrindo] = useState<'convite' | 'computador' | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [configurando, setConfigurando] = useState(false);
  const mudar = (mudanca: object) => setOpcoes(lerOpcoes(jogo, { ...opcoes, ...mudanca }));
  const regras = lerRegras(opcoes.regras);

  async function abrir(com: 'convite' | 'computador') {
    if (abrindo) return;
    setAbrindo(com);
    setErro(null);
    const r = await pedirSala('/api/salas', { jogo, opcoes, nick, computador: com === 'computador' });
    if ('erro' in r) {
      setErro(r.erro);
      setAbrindo(null);
      return;
    }
    guardarNick();
    router.push(`/sala/${r.sala.codigo}`);
  }

  const botoes = (lista: readonly number[]) => [...lista].sort((a, b) => a - b).map((n) => ({ valor: String(n), nome: String(n) }));

  return (
    <main className="conteudo sala-nova">
      <div>
        <h1>
          <TituloJogo jogo={jogo} altura="clamp(2rem, 1.500rem + 2vw, 3.500rem)" />
        </h1>
        <p className="mt-1 text-white/90">{RESUMO[jogo]}</p>
      </div>

      <form
        className="sala-nova-abrir no-claro"
        onSubmit={(e) => {
          e.preventDefault();
          void abrir('convite');
        }}
      >
        <CampoNick nick={nick} aoMudar={setNick} />
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
          <Opcao rotulo="Lugares na mesa">
            <Escolha claro rotulo="Lugares na mesa" opcoes={botoes(vagas)} valor={String(opcoes.vagas)} aoMudar={(v) => mudar({ vagas: Number(v) })} />
          </Opcao>
          <Opcao rotulo="Pontos para ganhar">
            <Escolha claro rotulo="Pontos para ganhar" opcoes={botoes(ate)} valor={String(opcoes.ate)} aoMudar={(v) => mudar({ ate: Number(v) })} />
          </Opcao>
          {jogo === 'domino' && opcoes.vagas === 4 && (
            <Opcao rotulo="Em duplas" sobre="Quem senta de frente joga junto.">
              <Interruptor rotulo="Em duplas" ligado={opcoes.duplas} aoMudar={(duplas) => mudar({ duplas })} />
            </Opcao>
          )}
          {jogo === 'forca' && (
            <Opcao rotulo="A turma põe as palavras" sobre="A cada rodada uma pessoa escreve e as outras adivinham.">
              <Interruptor rotulo="A turma põe as palavras" ligado={opcoes.turma} aoMudar={(turma) => mudar({ turma })} />
            </Opcao>
          )}
          {jogo === 'zas' && (
            <Opcao rotulo="Regras" sobre={`${resumoDasRegras(regras).join('. ')}.`}>
              <button type="button" className="botao botao-claro px-4 py-2" onClick={() => setConfigurando(true)}>
                <Icone nome="ajustes" />
                Configurar regras
              </button>
            </Opcao>
          )}
        </div>
        {erro && (
          <p role="alert" className="rounded-[10px] bg-rosa px-4 py-3 text-sm font-semibold text-vermelho-escuro">
            {erro}
          </p>
        )}
        <div className="flex flex-wrap gap-2 *:flex-1 *:basis-52">
          <button type="submit" className="botao botao-vermelho" disabled={!!abrindo}>
            <Icone nome="convidar" />
            {abrindo === 'convite' ? 'Abrindo…' : 'Abrir sala e convidar'}
          </button>
          <button type="button" className="botao botao-claro" disabled={!!abrindo} onClick={(e) => e.currentTarget.form!.reportValidity() && abrir('computador')}>
            <Icone nome="jogar" />
            {abrindo === 'computador' ? 'Abrindo…' : 'Jogar com o computador'}
          </button>
        </div>
      </form>

      <form
        className="sala-nova-codigo"
        onSubmit={(e) => {
          e.preventDefault();
          const certo = lerCodigo(codigo);
          if (certo) router.push(`/sala/${certo}`);
        }}
      >
        <label htmlFor="codigo" className="text-lg font-extrabold">
          Recebeu um código?
        </label>
        <div className="mt-2 flex gap-2">
          <input
            id="codigo"
            className="campo min-w-0 flex-1 text-xl font-black tracking-[0.2em] uppercase placeholder:font-bold"
            value={codigo}
            onChange={(e) => setCodigo(e.target.value.replace(/\s/g, '').slice(0, 5))}
            placeholder="K7WPX"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            enterKeyHint="go"
          />
          <button type="submit" className="botao botao-branco" disabled={!lerCodigo(codigo)}>
            Entrar
          </button>
        </div>
      </form>

      <section className="sala-nova-regras" aria-labelledby="t-regras">
        <h2 id="t-regras" className="mb-2 text-lg font-extrabold">
          Como se joga
        </h2>
        <Regras jogo={jogo} regras={opcoes.regras} />
      </section>
      {configurando && <ConfigurarRegras regras={regras} aoMudar={(mudanca) => mudar({ regras: { ...regras, ...mudanca } })} aoFechar={() => setConfigurando(false)} />}
    </main>
  );
}

/** Cartas de exemplo: o +2 vermelho, o +4, o 0 azul, o 7 verde, o bloqueio amarelo e o inverte vermelho. */
const EXEMPLO = { mais2: 19, mais4: 88, zero: 21, sete: 70, bloqueio: 96, inverte: 100 } satisfies Record<string, Ficha>;

/** Antes de abrir a sala do Zás: o que vale nela. Cada regra com a carta que ela muda. */
function ConfigurarRegras({ regras, aoMudar, aoFechar }: { regras: RegrasZas; aoMudar: (mudanca: Partial<RegrasZas>) => void; aoFechar: () => void }) {
  const id = useId();
  return (
    <Dialogo titulo={id} aoFechar={aoFechar} className="max-w-lg">
      <h2 id={id} className="text-2xl font-extrabold text-azul">
        Configurar regras
      </h2>
      <p className="mt-1 text-tinta/80">Valem para todas as rodadas desta sala.</p>
      <ul className="zas-regras mt-4">
        <Regra cartas={[EXEMPLO.mais2, EXEMPLO.mais4]} rotulo="Acumular +2 e +4" sobre="Quem recebe responde com outro e passa a conta adiante. Desligado, só compra." ligado={regras.acumula} aoMudar={(acumula) => aoMudar({ acumula })} />
        <Regra cartas={[EXEMPLO.zero]} rotulo="O 0 roda as mãos" sobre="Todo mundo passa a mão para o próximo, no sentido do jogo." ligado={regras.zeroRoda} aoMudar={(zeroRoda) => aoMudar({ zeroRoda })} />
        <Regra cartas={[EXEMPLO.sete]} rotulo="O 7 troca de mão" sobre="Quem joga escolhe com quem trocar." ligado={regras.seteTroca} aoMudar={(seteTroca) => aoMudar({ seteTroca })} />
      </ul>
      <p className="zas-regras-fixas mt-4">
        <CartasDaRegra cartas={[EXEMPLO.bloqueio, EXEMPLO.inverte]} />
        <span>O bloqueio e o inverte estão sempre no baralho.</span>
      </p>
      <button type="button" className="botao botao-vermelho mt-5 w-full" onClick={aoFechar}>
        Pronto
      </button>
    </Dialogo>
  );
}

function CartasDaRegra({ cartas }: { cartas: Ficha[] }) {
  return (
    <span className="zas-regra-cartas" aria-hidden>
      {cartas.map((f) => (
        <span key={f} className="carta">
          <FrenteZas ficha={f} />
        </span>
      ))}
    </span>
  );
}

function Regra({ cartas, rotulo, sobre, ligado, aoMudar }: { cartas: Ficha[]; rotulo: string; sobre: string; ligado: boolean; aoMudar: (ligado: boolean) => void }) {
  return (
    <li className="zas-regra" data-ligada={ligado}>
      <CartasDaRegra cartas={cartas} />
      <span className="min-w-0 leading-tight">
        <b className="block font-extrabold">{rotulo}</b>
        <span className="text-sm text-tinta/75">{sobre}</span>
      </span>
      <Interruptor rotulo={rotulo} ligado={ligado} aoMudar={aoMudar} />
    </li>
  );
}

function Opcao({ rotulo, sobre, children }: { rotulo: string; sobre?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
      <span className="leading-tight font-bold">
        {rotulo}
        {sobre && <span className="block text-sm font-medium text-tinta/80">{sobre}</span>}
      </span>
      {children}
    </div>
  );
}
