'use client';

import { memo, useEffect, useRef, useState } from 'react';
import { Bandeira, Enfeite, EnfeiteQuebrado } from '@/components/desenhos';
import { prepararSons, somBandeira, somGanhou, somNeve, somQuebrar } from '@/components/sons';
import {
  abrir,
  abrirEmVolta,
  acabou,
  alternarBandeira,
  faltamMarcar,
  FORMATOS,
  NIVEIS,
  NOME_NIVEL,
  novoCampo,
  type Campo,
  type Formato,
  type Nivel,
} from '@/domain/jogos/campo-minado';
import { Escolha, Moldura, Vitoria } from '../moldura';
import { guardar, ler, lerRecorde, relogio, tentarRecorde, useCronometro } from '../partida';

const SEGURAR_MS = 350;
const OPCOES = NIVEIS.map((n) => ({ valor: n, nome: NOME_NIVEL[n] }));
const FERRAMENTAS = [
  { valor: 'limpar', nome: 'Limpar' },
  { valor: 'marcar', nome: 'Marcar' },
] as const;
type Ferramenta = (typeof FERRAMENTAS)[number]['valor'];

const ehNivel = (x: unknown): x is Nivel => NIVEIS.some((n) => n === x);
const formatoDe = (nivel: Nivel) => FORMATOS[nivel][window.matchMedia('(max-width: 640px) and (orientation: portrait)').matches ? 'emPe' : 'deitado'];
/** Cada tamanho de campo tem o seu recorde: o do celular é menor que o do computador. */
const chaveRecorde = (f: Formato) => `campo-minado:${f.colunas}x${f.linhas}`;

export function TelaCampoMinado() {
  const [nivel, setNivel] = useState<Nivel>('facil');
  const [campo, setCampo] = useState<Campo>(() => novoCampo(FORMATOS.facil.deitado));
  const [ferramenta, setFerramenta] = useState<Ferramenta>('limpar');
  const [segundos, setSegundos] = useCronometro(campo.situacao === 'jogando');
  const [recorde, setRecorde] = useState<number | null>(null);
  const [vitoria, setVitoria] = useState<{ recorde: boolean } | null>(null);
  /** A casa da última jogada: os enfeites aparecem em onda a partir dela, e é nela que o teclado está. */
  const [foco, setFoco] = useState(0);
  const grade = useRef<HTMLDivElement>(null);
  const timerVitoria = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const toque = useRef<{ x: number; y: number; timer: ReturnType<typeof setTimeout>; segurou: boolean } | null>(null);

  function comecar(novo: Nivel) {
    const formato = formatoDe(novo);
    clearTimeout(timerVitoria.current);
    setNivel(novo);
    setCampo(novoCampo(formato));
    setRecorde(lerRecorde(chaveRecorde(formato)));
    setSegundos(0);
    setVitoria(null);
    setFoco(0);
    guardar('campo-minado:nivel', novo);
  }

  // O tamanho da tela e o nível guardado só existem no navegador.
  const abriu = useRef(false);
  useEffect(() => {
    if (abriu.current) return;
    abriu.current = true;
    comecar(ler('campo-minado:nivel', ehNivel) ?? 'facil');
  });
  useEffect(() => () => clearTimeout(timerVitoria.current), []);

  function depois(novo: Campo) {
    if (novo === campo) return;
    const abertas = novo.casas.filter((c, i) => c === 'aberta' && campo.casas[i] !== 'aberta').length;
    setCampo(novo);
    if (novo.situacao === 'perdeu') {
      somQuebrar();
      navigator.vibrate?.([60, 40, 120]);
    } else if (novo.situacao === 'ganhou') {
      const bateu = tentarRecorde(chaveRecorde(novo), segundos, 'menor');
      if (bateu) setRecorde(segundos);
      somNeve(abertas);
      somGanhou();
      // Espera os enfeites aparecerem antes de cobrir o campo.
      timerVitoria.current = setTimeout(() => setVitoria({ recorde: bateu }), 1100);
    } else if (abertas) somNeve(abertas);
  }

  function marcar(i: number) {
    const novo = alternarBandeira(campo, i);
    if (novo === campo) return;
    setCampo(novo);
    setFoco(i);
    somBandeira(novo.casas[i] === 'bandeira');
  }

  function jogar(i: number) {
    setFoco(i);
    prepararSons('campo-minado');
    if (campo.casas[i] === 'aberta') depois(abrirEmVolta(campo, i));
    else if (ferramenta === 'marcar' && campo.situacao !== 'novo') marcar(i);
    else depois(abrir(campo, i));
  }

  const casaDo = (e: React.SyntheticEvent) => {
    const i = (e.target as HTMLElement).closest<HTMLElement>('[data-i]')?.dataset.i;
    return i === undefined ? null : Number(i);
  };

  function soltarToque() {
    if (toque.current) clearTimeout(toque.current.timer);
  }

  function tecla(e: React.KeyboardEvent) {
    const i = casaDo(e);
    if (i === null || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key.toLowerCase() === 'f') return marcar(i);
    const c = i % campo.colunas;
    const alvo =
      e.key === 'ArrowLeft' && c > 0
        ? i - 1
        : e.key === 'ArrowRight' && c < campo.colunas - 1
          ? i + 1
          : e.key === 'ArrowUp'
            ? i - campo.colunas
            : e.key === 'ArrowDown'
              ? i + campo.colunas
              : null;
    if (!e.key.startsWith('Arrow')) return;
    e.preventDefault();
    if (alvo === null || alvo < 0 || alvo >= campo.casas.length) return;
    setFoco(alvo);
    grade.current?.querySelector<HTMLElement>(`[data-i="${alvo}"]`)?.focus();
  }

  const fim = acabou(campo);
  const coberta = (c: number, l: number) =>
    c >= 0 && l >= 0 && c < campo.colunas && l < campo.linhas && campo.casas[l * campo.colunas + c] !== 'aberta';
  const longe = (i: number) =>
    Math.hypot((i % campo.colunas) - (foco % campo.colunas), Math.floor(i / campo.colunas) - Math.floor(foco / campo.colunas));
  const faltam = campo.casas.filter((c, i) => c !== 'aberta' && !campo.comEnfeite[i]).length;

  return (
    <>
      <Moldura
        jogo="campo-minado"
        placar={[
          { rotulo: 'Enfeites', valor: String(faltamMarcar(campo)) },
          { rotulo: 'Tempo', valor: relogio(segundos) },
          { rotulo: 'Recorde', valor: recorde === null ? '–' : relogio(recorde) },
        ]}
        novo={{ rotulo: ['Novo', 'campo'], aoClicar: () => comecar(nivel) }}
        acoes={<Escolha rotulo="Dificuldade" opcoes={OPCOES} valor={nivel} aoMudar={comecar} />}
        rodape={
          campo.situacao === 'perdeu' ? (
            <p role="status" className="text-base font-bold text-white">
              Um enfeite quebrou. {faltam === 1 ? 'Faltava 1 casa.' : `Faltavam ${faltam} casas.`}
            </p>
          ) : campo.situacao === 'ganhou' ? (
            <p role="status" className="text-base font-bold text-white">
              Neve limpa em {relogio(segundos)}, com todos os enfeites inteiros.
            </p>
          ) : (
            <>
              <Escolha className="so-toque" rotulo="O que o toque faz" opcoes={FERRAMENTAS} valor={ferramenta} aoMudar={setFerramenta} />
              <p className="so-toque">Segure o dedo para marcar sem trocar.</p>
              <p className="so-mouse">
                Limpe a neve sem quebrar os enfeites. O número diz quantos há em volta. Botão direito ou F marca com a bandeira; clicar num número já marcado abre o
                resto da volta.
              </p>
            </>
          )
        }
      >
        <div className="campo-palco" data-em-pe={campo.linhas > campo.colunas}>
          <div
            ref={grade}
            role="group"
            aria-label={`Campo com ${campo.linhas} linhas e ${campo.colunas} colunas, ${campo.enfeites} enfeites escondidos`}
            className="nevada"
            data-fim={fim}
            style={{ '--colunas': campo.colunas, '--linhas': campo.linhas } as React.CSSProperties}
            onKeyDown={tecla}
            onClick={(e) => {
              const i = casaDo(e);
              const segurou = toque.current?.segurou;
              toque.current = null;
              if (i !== null && !segurou) jogar(i);
            }}
            onContextMenu={(e) => {
              e.preventDefault();
              const i = casaDo(e);
              // No celular, quem cuida de segurar o dedo é o relógio do toque.
              if (i !== null && !toque.current) marcar(i);
            }}
            onPointerDown={(e) => {
              soltarToque();
              toque.current = null;
              const i = casaDo(e);
              if (e.pointerType === 'mouse' || i === null) return;
              const timer = setTimeout(() => {
                if (!toque.current) return;
                toque.current.segurou = true;
                navigator.vibrate?.(35);
                marcar(i);
              }, SEGURAR_MS);
              toque.current = { x: e.clientX, y: e.clientY, timer, segurou: false };
            }}
            onPointerMove={(e) => {
              if (toque.current && Math.hypot(e.clientX - toque.current.x, e.clientY - toque.current.y) > 10) soltarToque();
            }}
            onPointerUp={soltarToque}
            onPointerCancel={soltarToque}
          >
            {campo.casas.map((casa, i) => {
              const c = i % campo.colunas;
              const l = Math.floor(i / campo.colunas);
              const [cima, direita, baixo, esquerda] = [coberta(c, l - 1), coberta(c + 1, l), coberta(c, l + 1), coberta(c - 1, l)];
              const temEnfeite = !!campo.comEnfeite[i];
              const conteudo =
                i === campo.quebrou
                  ? 'quebrado'
                  : casa === 'aberta'
                    ? 'numero'
                    : casa === 'bandeira'
                      ? campo.situacao === 'perdeu' && !temEnfeite
                        ? 'engano'
                        : campo.situacao === 'ganhou'
                          ? 'enfeite'
                          : 'bandeira'
                      : fim && temEnfeite
                        ? 'enfeite'
                        : 'nada';
              return (
                <Casinha
                  key={i}
                  i={i}
                  linha={l + 1}
                  coluna={c + 1}
                  conteudo={conteudo}
                  numero={casa === 'aberta' ? campo.emVolta[i] : 0}
                  neve={casa !== 'aberta'}
                  // A neve é um manto só: os cantos arredondam onde ela acaba e a beira de baixo mostra a espessura.
                  cantos={`${+(!cima && !esquerda)}${+(!cima && !direita)}${+(!baixo && !direita)}${+(!baixo && !esquerda)}`}
                  beira={!baixo}
                  noTeclado={i === foco}
                  atraso={conteudo === 'enfeite' ? Math.round(longe(i) * 45) : 0}
                />
              );
            })}
          </div>
        </div>
      </Moldura>
      {vitoria && campo.situacao === 'ganhou' && (
        <Vitoria
          recorde={vitoria.recorde}
          aoFechar={() => setVitoria(null)}
          acoes={
            <button type="button" className="botao botao-vermelho" onClick={() => comecar(nivel)}>
              Jogar de novo
            </button>
          }
        >
          {campo.enfeites} enfeites salvos em {relogio(segundos)}.
        </Vitoria>
      )}
    </>
  );
}

type Conteudo = 'nada' | 'numero' | 'bandeira' | 'enfeite' | 'quebrado' | 'engano';

type PropsCasinha = {
  i: number;
  linha: number;
  coluna: number;
  conteudo: Conteudo;
  numero: number;
  neve: boolean;
  cantos: string;
  beira: boolean;
  noTeclado: boolean;
  atraso: number;
};

const ROTULO: Record<Conteudo, string> = {
  nada: 'neve',
  numero: 'limpa',
  bandeira: 'marcada com bandeira',
  enfeite: 'enfeite inteiro',
  quebrado: 'enfeite quebrado',
  engano: 'bandeira no lugar errado',
};

/** Uma casa do campo. Só desenha de novo quando algo dela muda: no difícil são 480. */
const Casinha = memo(function Casinha({ i, linha, coluna, conteudo, numero, neve, cantos, beira, noTeclado, atraso }: PropsCasinha) {
  const raio = [...cantos].map((c) => (c === '1' ? 'var(--raio)' : '0')).join(' ');
  const oque = conteudo === 'numero' && numero ? `${numero} ${numero === 1 ? 'enfeite' : 'enfeites'} em volta` : ROTULO[conteudo];
  return (
    <button
      type="button"
      data-i={i}
      data-neve={neve}
      data-beira={neve && beira}
      data-conteudo={conteudo}
      data-n={numero || undefined}
      tabIndex={noTeclado ? 0 : -1}
      aria-label={`Linha ${linha}, coluna ${coluna}: ${oque}`}
      className="casinha"
      style={{ borderRadius: neve ? raio : undefined, '--atraso': `${atraso}ms` } as React.CSSProperties}
    >
      {conteudo === 'numero' && numero > 0 && <span>{numero}</span>}
      {(conteudo === 'bandeira' || conteudo === 'engano') && <Bandeira className="casinha-desenho" />}
      {conteudo === 'enfeite' && <Enfeite cor={(linha * 3 + coluna) % 4} className="casinha-desenho casinha-enfeite" />}
      {conteudo === 'quebrado' && <EnfeiteQuebrado className="casinha-desenho casinha-quebrado" />}
    </button>
  );
});
