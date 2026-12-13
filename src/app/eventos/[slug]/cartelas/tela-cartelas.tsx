'use client';

import Link from 'next/link';
import { Fragment, useEffect, useRef, useState } from 'react';
import { Icone } from '@/components/icones';
import { MostrarNomes, useNomes } from '@/components/nomes';
import { useConsulta } from '@/components/use-consulta';
import { NOME_PADRAO } from '@/domain/bingo';
import type { EstadoEvento } from '@/server/eventos';

type Props = { slug: string; nome: string; endereco: string; qrSvg: string; abertaNoInicio: boolean };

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

const cartelas = (n: number) => (n === 1 ? '1 cartela' : `${n} cartelas`);

export function TelaCartelas({ slug, nome, endereco, qrSvg, abertaNoInicio }: Props) {
  const { dados, status, semConexao, recarregar } = useConsulta<EstadoEvento>(`/api/eventos/${slug}`, 2500);
  const [copiado, setCopiado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [removendo, setRemovendo] = useState<string | null>(null);
  const { mostrar, mudar, nomeDe } = useNomes();
  const palco = useRef<HTMLElement>(null);
  const evento = dados?.evento;
  const aberta = evento?.inscricoesAbertas ?? abertaNoInicio;
  const encerrado = evento?.encerrado ?? false;
  const jogadores = dados ? [...dados.jogadores].sort((a, b) => b.codigo - a.codigo) : [];
  const presentes = jogadores.filter((j) => j.presente).length;
  const sorteando = evento?.etapa === 'sorteando';

  useEffect(() => {
    if (status === 401) location.href = `/entrar?volta=${encodeURIComponent(location.pathname)}`;
  }, [status]);

  async function enviar(url: string, init: RequestInit) {
    setErro(null);
    setEnviando(true);
    try {
      const r = await fetch(url, init);
      if (!r.ok && r.status !== 404) {
        const corpo = await r.json().catch(() => ({}));
        setErro(corpo.erro ?? 'Não deu certo. Tente de novo.');
      }
      await recarregar();
    } catch {
      setErro('Sem conexão com o servidor. Nada mudou.');
    }
    setEnviando(false);
  }

  const distribuir = (abrir: boolean) => {
    // Em tela cheia, fechar a distribuição devolve a tela de operação.
    if (!abrir && document.fullscreenElement) void document.exitFullscreen();
    return enviar(`/api/eventos/${slug}/acao`, {
      method: 'POST',
      body: JSON.stringify({ acao: abrir ? 'abrir-inscricoes' : 'fechar-inscricoes' }),
    });
  };

  const momento = encerrado ? 'encerrado' : aberta ? 'aberta' : jogadores.length > 0 ? 'fechada' : 'antes';

  return (
    <main className="conteudo pt-7 pb-16">
      {semConexao && (
        <p role="status" className="mb-4 rounded-[14px] bg-vermelho px-4 py-2 font-bold text-white">
          Sem conexão com o servidor. Tentando de novo…
        </p>
      )}
      {erro && (
        <p role="alert" className="mb-4 rounded-[14px] bg-rosa px-4 py-2 font-semibold text-vermelho-escuro">
          {erro}
        </p>
      )}

      {momento === 'aberta' ? (
        <section
          ref={palco}
          className="palco-qr no-vermelho grid items-center gap-8 rounded-[24px] bg-azul p-6 text-white sm:p-10 md:grid-cols-[auto_minmax(0,1fr)] md:gap-12"
        >
          <div className="palco-qr-codigo mx-auto w-[min(78vw,22rem)] rounded-[24px] bg-white p-5">
            <div className="[&_svg]:h-auto [&_svg]:w-full" dangerouslySetInnerHTML={{ __html: qrSvg }} />
          </div>
          <div className="min-w-0">
            <p className="text-lg font-bold">{nome}</p>
            <h1 className="mt-1 max-w-[16ch] text-[clamp(2rem,4.6vw,4rem)] leading-[1.02] font-extrabold">
              Aponte a câmera e pegue sua cartela
            </h1>
            <p className="mt-6">Ou digite no navegador:</p>
            <p className="mt-1 text-[clamp(1.1rem,2.2vw,1.9rem)] font-extrabold">
              <EnderecoQuebravel texto={endereco.replace(/^https?:\/\//, '')} />
            </p>
            <div className="palco-qr-botoes mt-7 flex flex-wrap gap-3">
              <button type="button" className="botao botao-vidro" onClick={() => palco.current?.requestFullscreen?.()}>
                <Icone nome="telaCheia" />
                Tela cheia
              </button>
              <button
                type="button"
                className="botao botao-vidro"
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
                <Icone nome={copiado ? 'check' : 'cartela'} />
                {copiado ? 'Link copiado' : 'Copiar link'}
              </button>
            </div>
          </div>
        </section>
      ) : (
        <section className="no-vermelho surgir rounded-[24px] bg-azul p-8 text-white sm:p-12">
          <p className="text-lg font-bold">{nome}</p>
          <h1 className="mt-1 text-[clamp(2rem,4.2vw,3.6rem)] leading-[1.05] font-extrabold">
            {momento === 'antes'
              ? 'As cartelas ainda não foram liberadas'
              : momento === 'fechada'
                ? `${cartelas(jogadores.length)} na mão. Agora é o sorteio`
                : 'Este evento foi encerrado'}
          </h1>
          <p className="mt-3 max-w-2xl text-lg">
            {momento === 'antes'
              ? 'Ao liberar, aparece aqui o QR code para todo mundo pegar a sua no celular.'
              : momento === 'fechada'
                ? 'A distribuição está encerrada. Quem já tem cartela continua jogando normalmente.'
                : 'Para distribuir de novo, reabra no menu do telão.'}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            {momento === 'antes' && (
              <>
                <button type="button" className="botao botao-vermelho px-8 py-4 text-xl" onClick={() => distribuir(true)} disabled={!dados || enviando}>
                  <Icone nome="cartela" className="size-6" />
                  Liberar cartelas
                </button>
                <Link href={`/eventos/${slug}/configurar`} className="botao botao-vidro px-6 py-4">
                  <Icone nome="ajustes" />
                  Configurar antes
                </Link>
              </>
            )}
            {momento === 'fechada' && (
              <>
                <Link href={`/eventos/${slug}/sorteio`} className="botao botao-vermelho px-8 py-4 text-xl">
                  <Icone nome="globo" className="size-6" />
                  {sorteando ? 'Voltar para o sorteio' : 'Ir para o sorteio'}
                </Link>
                <button type="button" className="botao botao-vidro px-6 py-4" onClick={() => distribuir(true)} disabled={enviando}>
                  Reabrir distribuição
                </button>
              </>
            )}
            {momento === 'encerrado' && (
              <Link href={`/eventos/${slug}/central`} className="botao botao-vidro px-6 py-4">
                <Icone nome="central" />
                Ver a central
              </Link>
            )}
          </div>
        </section>
      )}

      {momento !== 'antes' && (
        <section className="mt-9" aria-labelledby="t-entregues">
          <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
            <div aria-live="polite">
              <h2 id="t-entregues" className="text-2xl font-extrabold text-azul">
                {!dados ? 'Contando as cartelas…' : jogadores.length === 0 ? 'Nenhuma cartela entregue ainda' : `${cartelas(jogadores.length)} ${jogadores.length === 1 ? 'entregue' : 'entregues'}`}
              </h2>
              <p className="mt-0.5 text-sm text-tinta/80">
                {jogadores.length > 0
                  ? `${presentes} com a cartela aberta no celular agora.`
                  : evento && `${evento.totalBolas} bolas. Vale ${evento.padroes.map((p) => NOME_PADRAO[p].toLowerCase()).join(', ')}.`}
              </p>
            </div>
            <div className="ml-auto flex flex-wrap items-center gap-x-7 gap-y-3">
              {jogadores.length > 0 && <MostrarNomes mostrar={mostrar} aoMudar={mudar} />}
              {momento === 'aberta' && (
                <button type="button" className="botao botao-vermelho" onClick={() => distribuir(false)} disabled={!dados || enviando || jogadores.length === 0}>
                  <Icone nome="check" />
                  Encerrar distribuição
                </button>
              )}
            </div>
          </div>

          <ul className="mt-5 flex flex-wrap gap-2">
            {jogadores.map((j, i) => (
              <li
                key={j.id}
                className={`flex items-center gap-2 rounded-[10px] bg-azul-claro py-1.5 pr-1.5 pl-3 font-bold text-azul ${i === 0 ? 'surgir' : ''}`}
              >
                {removendo === j.id ? (
                  <>
                    <span>Tirar {mostrar ? j.nome : `a cartela ${j.codigo}`}?</span>
                    <button
                      type="button"
                      autoFocus
                      className="botao botao-vermelho px-2.5 py-1 text-sm"
                      onClick={() => {
                        setRemovendo(null);
                        void enviar(`/api/eventos/${slug}/cartelas/${j.id}`, { method: 'DELETE' });
                      }}
                    >
                      Tirar
                    </button>
                    <button type="button" className="botao bg-white px-2.5 py-1 text-sm" onClick={() => setRemovendo(null)}>
                      Não
                    </button>
                  </>
                ) : (
                  <>
                    <span
                      className={`size-2.5 flex-none rounded-full ${j.presente ? 'bg-vermelho' : 'bg-azul-borda/45'}`}
                      title={j.presente ? 'Com a cartela aberta' : 'Celular fechado'}
                    />
                    {nomeDe(j)}
                    {!j.presente && <span className="sr-only">(celular fechado)</span>}
                    <button
                      type="button"
                      aria-label={`Tirar ${mostrar ? `a cartela de ${j.nome}` : `a cartela ${j.codigo}`}`}
                      title="Tirar cartela"
                      className="grid size-7 place-items-center rounded-full hover:bg-vermelho hover:text-white"
                      onClick={() => setRemovendo(j.id)}
                    >
                      <Icone nome="fechar" className="size-3.5" />
                    </button>
                  </>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
