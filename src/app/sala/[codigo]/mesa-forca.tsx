'use client';

import { useLayoutEffect, useMemo, useState } from 'react';
import { useMedidas } from '@/app/jogos/mesa-de-cartas';
import { Boneco } from '@/components/boneco';
import { Grito } from '@/components/efeitos';
import { Icone } from '@/components/icones';
import { achou, lerPalavra, MAIOR_DICA, MAIOR_EXPRESSAO, PARTES, PARTES_DO_CHUTE, semAcento, separa, type LanceForca, type VisaoForca } from '@/domain/jogos/forca';
import { ENTRE_LETRAS_MS } from '../encenacao';
import { caberNaFolha, quantasLetras } from './folha-forca';
import { plural } from './frases';
import { maoDe, ondeEsta, voar } from './voar';

type PropsFolha = {
  partida: VisaoForca;
  lance: LanceForca | null;
  eu: number | null;
  /** Quem pôs a palavra, como se lê. Nulo: foi o jogo. */
  autor: string | null;
  /** As letras do meu chute, na ordem das casas vazias. Nulo: não estou chutando. */
  chute: string[] | null;
  cancelarChute: () => void;
  grito: string | null;
};

/** O centro da mesa: a folha de caderno com a forca, a palavra e as letras que não tinham. */
export function FolhaForca({ partida, lance, eu, autor, chute, cancelarChute, grito }: PropsFolha) {
  const { casas, ditas, boneco, passo, dica, palavra, fim } = partida;
  const [area, espaco] = useMedidas((largura, altura) => ({ largura, altura }));
  const forma = casas.map((c) => (c === null || !separa(c) ? '_' : c)).join('');
  const medidas = useMemo(() => (espaco && forma ? caberNaFolha([...forma], espaco.largura, espaco.altura) : null), [espaco, forma]);

  const erradas = ditas.filter((d) => !achou(casas, d.letra));
  const errouAgora = lance !== null && ((lance.tipo === 'disse' && !lance.casas.length) || (lance.tipo === 'chutou' && !lance.certo));
  const novas = !errouAgora ? 0 : lance.tipo === 'disse' ? 1 : Math.min(PARTES_DO_CHUTE, boneco.length);
  const chutouErrado = lance?.tipo === 'chutou' && !lance.certo ? lance : null;
  /** Quem escreveu a letra de cada casa. A que ninguém disse veio no chute certo. */
  const canetaDe = (letra: string) => ditas.find((d) => d.letra === semAcento(letra))?.lugar ?? fim?.lugar ?? lance?.lugar ?? 0;
  const vazias = casas.flatMap((c, i) => (c === null ? [i] : []));
  const rascunho = (i: number) => chute?.[vazias.indexOf(i)] ?? null;

  // Antes de cada pintura: a letra já está no lugar dela, e aparece vindo de quem a disse.
  useLayoutEffect(() => {
    const folha = area.current?.closest('.folha');
    if (!lance || !folha || lance.tipo === 'pos') return;
    const minha = lance.lugar === eu;
    if (lance.tipo === 'chutou' && !lance.certo) {
      const el = folha.parentElement?.querySelector<HTMLElement>('.forca-chute-errado');
      const de = minha ? ondeEsta('.sala-mao') : maoDe(lance.lugar);
      if (el && de) voar(el, de, { arco: 0.2 });
      return;
    }
    // O meu chute já estava escrito nas casas: não tem de onde vir.
    if (lance.tipo === 'chutou' && minha) return;
    const de = minha && lance.tipo === 'disse' ? ondeEsta(`[data-tecla="${lance.letra}"]`) : maoDe(lance.lugar);
    if (!de) return;
    const alvos =
      lance.tipo === 'chutou'
        ? [...folha.querySelectorAll<HTMLElement>('[data-do-chute]')]
        : lance.casas.length
          ? lance.casas.map((i) => folha.querySelector<HTMLElement>(`[data-casa="${i}"] > b`))
          : [folha.querySelector<HTMLElement>('.folha-errada:last-child > b')];
    alvos.forEach((el, i) => el && voar(el, de, { atraso: i * (lance.tipo === 'chutou' ? 60 : ENTRE_LETRAS_MS), arco: 0.6 }));
    // Uma vez por lance.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lance?.n]);

  const casa = (i: number, k: number) => {
    const c = casas[i];
    const escrita = rascunho(i);
    // No fim, ou para quem a pôs, a palavra aparece inteira por baixo.
    const falta = c === null && palavra ? [...palavra][i] : null;
    return (
      <span key={i} className="forca-casa" data-casa={i} data-hifen={c === '-'} data-vez={chute !== null && i === vazias[chute.length]} style={{ '--i': k } as React.CSSProperties}>
        {c === '-' ? null : c !== null ? (
          <b data-caneta={canetaDe(c) % 10} data-do-chute={ditas.some((d) => d.letra === semAcento(c)) ? undefined : ''}>
            {c}
          </b>
        ) : escrita ? (
          <b className="forca-rascunho">{escrita}</b>
        ) : (
          falta && <b className={fim ? 'forca-faltou' : 'forca-sei'}>{falta}</b>
        )}
      </span>
    );
  };

  return (
    <div className="mesa-centro forca-centro">
      <div className="folha papel" data-passo={passo}>
        <div className="folha-forca">
          <Boneco partes={boneco} novas={novas} salvo={!!fim && fim.como !== 'enforcou'} />
        </div>
        <p className="folha-dica">
          {passo === 'palavra' ? null : (
            <>
              <b>{dica || 'Sem dica'}</b>
              <span>
                {plural(quantasLetras(casas), 'letra', 'letras')}
                {autor && (partida.autor === eu ? '. Você pôs a palavra.' : `, palavra de ${autor}`)}
              </span>
            </>
          )}
        </p>
        <div ref={area} className="folha-palavra">
          {passo === 'palavra' ? (
            <p className="folha-pensando">
              {partida.autor === eu ? (
                'Escreva a palavra aqui embaixo. Só você está vendo.'
              ) : (
                <>
                  A palavra já vem
                  <i aria-hidden />
                </>
              )}
            </p>
          ) : (
            medidas && (
              <div
                className="forca-palavra"
                role="img"
                aria-label={`Palavra: ${casas.map((c) => c ?? 'vazio').join(', ')}`}
                data-nova={lance ? lance.tipo === 'pos' : !ditas.length && !partida.lances.some((l) => l.tipo !== 'pos')}
                data-completa={!!fim && fim.como !== 'enforcou'}
                style={{ '--l': `${medidas.lado}px` } as React.CSSProperties}
              >
                {medidas.linhas.map((linha, n) => (
                  <span key={n} className="forca-linha">
                    {linha.map((p) => (
                      <span key={p.de} className="forca-pedaco" data-espaco={p.espaco}>
                        {Array.from({ length: p.ate - p.de }, (_, k) => casa(p.de + k, p.de + k))}
                      </span>
                    ))}
                  </span>
                ))}
              </div>
            )
          )}
        </div>
        <div className="folha-erros">
          {chute !== null ? (
            <p className="folha-ajuda">
              Complete as casas. Errar custa {PARTES_DO_CHUTE} partes do boneco.{' '}
              <button type="button" onClick={cancelarChute}>
                Desistir do chute
              </button>
            </p>
          ) : (
            passo === 'letras' && (
              <>
                <span className="folha-conta">
                  {boneco.length} de {PARTES} erros
                </span>
                {erradas.length > 0 && (
                  <ul aria-label="Letras que não têm">
                    {erradas.map((d) => (
                      <li key={d.letra} className="folha-errada" data-nova={errouAgora && lance.tipo === 'disse' && lance.letra === d.letra}>
                        <b data-caneta={d.lugar % 10}>{d.letra}</b>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )
          )}
        </div>
      </div>
      {chutouErrado && (
        <p key={chutouErrado.n} className="forca-chute-errado" aria-hidden>
          <b data-caneta={chutouErrado.lugar % 10}>{chutouErrado.palavra}</b>
        </p>
      )}
      {grito && (
        <Grito key={grito} tom={fim?.como === 'enforcou' ? 'vermelho' : 'ouro'}>
          {grito}
        </Grito>
      )}
    </div>
  );
}

/* ─────────────── O teclado ─────────────── */

const FILAS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

type PropsTeclado = {
  partida: VisaoForca;
  minhaVez: boolean;
  ocupado: boolean;
  chute: string[] | null;
  /** A letra tocada: uma jogada ou, chutando, a próxima casa. */
  aoTocar: (letra: string) => void;
  apagar: () => void;
  /** Começa o chute ou, com as casas completas, manda. */
  chutar: () => void;
  completo: boolean;
};

export function TecladoForca({ partida, minhaVez, ocupado, chute, aoTocar, apagar, chutar, completo }: PropsTeclado) {
  const uso = new Map(partida.ditas.map((d) => [d.letra, achou(partida.casas, d.letra) ? 'achou' : 'errou'] as const));
  return (
    <div className="forca-teclado" role="group" aria-label="Letras" data-minha={minhaVez} data-chutando={chute !== null}>
      {FILAS.map((fila) =>
        [...fila].map((letra) => {
          const como = uso.get(letra);
          return (
            <button
              key={letra}
              type="button"
              className="forca-tecla"
              data-tecla={letra}
              data-uso={como}
              aria-disabled={!!como || !minhaVez}
              aria-label={como ? `${letra}, já foi: ${como === 'achou' ? 'tem' : 'não tem'}` : letra}
              onClick={() => aoTocar(letra)}
            >
              {letra}
            </button>
          );
        }),
      )}
      {chute !== null && (
        <button type="button" className="forca-tecla forca-apagar" aria-label="Apagar a última letra" disabled={!chute.length} onClick={apagar}>
          <Icone nome="apagar" className="size-[1.3em]" />
        </button>
      )}
      <button type="button" className="botao botao-vermelho forca-chutar" disabled={ocupado || !minhaVez || (chute !== null && !completo)} onClick={chutar}>
        Chutar
      </button>
    </div>
  );
}

/* ─────────────── Pôr a palavra ─────────────── */

type PropsPor = { ocupado: boolean; pedir: (pedido: { tipo: string; [campo: string]: unknown }) => void };

/** Quem abre a rodada escreve a palavra, com uma dica se quiser, ou deixa o jogo escolher. */
export function PorPalavra({ ocupado, pedir }: PropsPor) {
  const [palavra, setPalavra] = useState('');
  const [dica, setDica] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  return (
    <form
      className="no-claro sala-cartao forca-por"
      onSubmit={(e) => {
        e.preventDefault();
        const lida = lerPalavra(palavra);
        if (typeof lida === 'string') return setErro(lida);
        pedir({ tipo: 'palavra', palavra, dica });
      }}
    >
      <label>
        Sua palavra
        <input
          className="campo text-base uppercase placeholder:normal-case"
          value={palavra}
          onChange={(e) => {
            setPalavra(e.target.value);
            setErro(null);
          }}
          maxLength={MAIOR_EXPRESSAO}
          placeholder="Uma palavra ou expressão"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="next"
          aria-invalid={!!erro}
          aria-describedby="forca-erro"
          autoFocus
        />
      </label>
      <label>
        Dica, se quiser dar
        <input className="campo text-base" value={dica} onChange={(e) => setDica(e.target.value)} maxLength={MAIOR_DICA} placeholder="Filme, comida, colega…" autoComplete="off" enterKeyHint="go" />
      </label>
      <p id="forca-erro" role="alert" className="forca-por-erro">
        {erro}
      </p>
      <div className="forca-por-botoes">
        <button type="submit" className="botao botao-vermelho" disabled={ocupado}>
          Pôr na mesa
        </button>
        <button type="button" className="botao botao-claro" disabled={ocupado} onClick={() => pedir({ tipo: 'palavra' })}>
          Sortear uma
        </button>
      </div>
    </form>
  );
}
