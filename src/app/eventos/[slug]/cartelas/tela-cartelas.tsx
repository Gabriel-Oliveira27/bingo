'use client';

import { Fragment, useEffect, useRef, useState } from 'react';
import { useConsulta } from '@/components/use-consulta';
import { NOME_PADRAO } from '@/domain/bingo';
import type { EstadoEvento } from '@/server/eventos';

type Props = { slug: string; nome: string; endereco: string; qrSvg: string };

/** Endereço com pontos de quebra depois de "/" e "." (quebra bonita no celular, sem cortar no meio de uma palavra). */
function EnderecoQuebravel({ texto }: { texto: string }) {
  const partes = texto.split(/(?<=[/.])/);
  return (
    <>
      {partes.map((p, i) => (
        <Fragment key={i}>
          {p}
          {i < partes.length - 1 && <wbr />}
        </Fragment>
      ))}
    </>
  );
}

export function TelaCartelas({ slug, nome, endereco, qrSvg }: Props) {
  const { dados, status, recarregar } = useConsulta<EstadoEvento>(`/api/eventos/${slug}`, 2500);
  const [copiado, setCopiado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [removendo, setRemovendo] = useState<string | null>(null);
  const palco = useRef<HTMLElement>(null);
  const evento = dados?.evento;
  const aberta = evento?.inscricoesAbertas ?? true;
  const encerrado = evento?.encerrado ?? false;
  const jogadores = dados ? [...dados.jogadores].reverse() : [];

  useEffect(() => {
    if (status === 401) location.href = `/entrar?volta=${encodeURIComponent(location.pathname)}`;
  }, [status]);

  async function enviar(url: string, init: RequestInit) {
    setErro(null);
    try {
      const r = await fetch(url, init);
      if (!r.ok && r.status !== 404) {
        const corpo = await r.json().catch(() => ({}));
        setErro(corpo.erro ?? 'Não deu certo. Tente de novo.');
      }
    } catch {
      setErro('Sem conexão com o servidor. Nada mudou.');
    }
    void recarregar();
  }

  const alternar = () =>
    enviar(`/api/eventos/${slug}/acao`, {
      method: 'POST',
      body: JSON.stringify({ acao: aberta ? 'fechar-inscricoes' : 'abrir-inscricoes' }),
    });

  return (
    <main className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
      <section
        ref={palco}
        className="palco-qr no-vermelho grid items-center gap-8 rounded-[24px] bg-azul p-6 text-white sm:p-10 md:grid-cols-[auto_1fr]"
      >
        <div className="palco-qr-codigo relative mx-auto w-[min(78vw,22rem)] rounded-[24px] bg-white p-5">
          <div className="[&_svg]:h-auto [&_svg]:w-full" dangerouslySetInnerHTML={{ __html: qrSvg }} />
          {!aberta && (
            <div className="absolute inset-0 grid place-items-center rounded-[24px] bg-white/95 p-6 text-center text-lg font-extrabold text-azul">
              Distribuição de cartelas fechada
            </div>
          )}
        </div>
        <div className="min-w-0">
          <p className="text-lg font-bold text-white">{nome}</p>
          <h1 className="mt-1 text-[clamp(2rem,5vw,3.6rem)] leading-[1.02] font-extrabold">
            Aponte a câmera do celular para pegar sua cartela
          </h1>
          <p className="mt-6 text-white">Ou digite no navegador:</p>
          <p className="mt-1 text-[clamp(1.1rem,2.4vw,1.8rem)] font-extrabold">
            <EnderecoQuebravel texto={endereco.replace(/^https?:\/\//, '')} />
          </p>
          <div className="palco-qr-botoes mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              className="botao botao-branco"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(endereco);
                  setCopiado(true);
                  setTimeout(() => setCopiado(false), 1800);
                } catch {
                  setErro('O navegador não deixou copiar. Selecione o endereço e copie à mão.');
                }
              }}
            >
              {copiado ? 'Link copiado' : 'Copiar link'}
            </button>
            <button
              type="button"
              className="botao bg-white/15 text-white hover:bg-white/25"
              onClick={() => palco.current?.requestFullscreen?.()}
            >
              Mostrar em tela cheia
            </button>
          </div>
        </div>
      </section>

      {erro && (
        <p role="alert" className="mt-4 rounded-[10px] bg-rosa px-4 py-2 font-semibold text-vermelho-escuro">
          {erro}
        </p>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-[22rem_minmax(0,1fr)] lg:items-start">
        <section className="superficie p-5">
          <h2 className="text-lg font-extrabold text-azul">{aberta ? 'Distribuição aberta' : 'Distribuição fechada'}</h2>
          <p className="mt-1 text-sm text-tinta/80">
            {encerrado
              ? 'Este evento foi encerrado. Reabra nos controles do sorteador para distribuir de novo.'
              : aberta
                ? 'Quem escanear agora recebe uma cartela. Feche quando todo mundo tiver a sua.'
                : 'Ninguém novo recebe cartela. Quem já tem continua jogando normalmente.'}
          </p>
          <button
            type="button"
            className={`botao mt-4 w-full ${aberta ? 'botao-azul' : 'botao-vermelho'}`}
            onClick={alternar}
            disabled={!dados || encerrado}
          >
            {aberta ? 'Fechar distribuição' : 'Abrir distribuição'}
          </button>
          {evento && (
            <p className="mt-4 border-t-2 border-white pt-3 text-sm text-tinta/80">
              {evento.totalBolas} bolas. Vale: {evento.padroes.map((p) => NOME_PADRAO[p].toLowerCase()).join(', ')}.
              {jogadores.length === 0 && ' A quantidade de bolas ainda pode mudar nos controles do sorteador.'}
            </p>
          )}
        </section>

        <section aria-live="polite">
          {!dados ? (
            <div className="grid gap-3" aria-label="Carregando as cartelas">
              <div className="h-8 w-64 animate-pulse rounded-[10px] bg-azul-claro" />
              <div className="flex flex-wrap gap-2">
                {[0, 1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-10 w-28 animate-pulse rounded-[10px] bg-azul-claro" />
                ))}
              </div>
            </div>
          ) : (
            <>
              <h2 className="text-2xl font-extrabold text-azul">
                {jogadores.length === 0
                  ? 'Nenhuma cartela entregue'
                  : `${jogadores.length} ${jogadores.length === 1 ? 'cartela entregue' : 'cartelas entregues'}`}
              </h2>
              {jogadores.length === 0 ? (
                <p className="mt-2 text-tinta/80">Os nomes aparecem aqui conforme as pessoas pegam a cartela.</p>
              ) : (
                <ul className="mt-4 flex flex-wrap gap-2">
                  {jogadores.map((j, i) => (
                    <li
                      key={j.id}
                      className={`ladrilho flex items-center gap-2 py-2 pr-2 pl-3 font-bold text-azul ${i === 0 ? 'surgir' : ''}`}
                    >
                      {removendo === j.id ? (
                        <>
                          <span>Remover {j.nome}?</span>
                          <button
                            type="button"
                            autoFocus
                            className="botao botao-vermelho px-2.5 py-1 text-sm"
                            onClick={() => {
                              setRemovendo(null);
                              void enviar(`/api/eventos/${slug}/cartelas/${j.id}`, { method: 'DELETE' });
                            }}
                          >
                            Remover
                          </button>
                          <button type="button" className="botao botao-branco px-2.5 py-1 text-sm" onClick={() => setRemovendo(null)}>
                            Não
                          </button>
                        </>
                      ) : (
                        <>
                          {j.nome}
                          <button
                            type="button"
                            aria-label={`Remover a cartela de ${j.nome}`}
                            title="Remover cartela"
                            className="grid size-7 place-items-center rounded-full text-tinta/75 hover:bg-vermelho hover:text-white"
                            onClick={() => setRemovendo(j.id)}
                          >
                            <svg viewBox="0 0 12 12" className="size-3" aria-hidden>
                              <path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                            </svg>
                          </button>
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </section>
      </div>
    </main>
  );
}
