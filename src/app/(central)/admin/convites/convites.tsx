'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Icone } from '@/components/icones';
import { NOME_SITUACAO, SITUACOES_CONVITE, VALIDADE_CONVITE_DIAS, type SituacaoConvite } from '@/domain/convites';
import { NOME_PAPEL, type Papel } from '@/domain/papeis';
import type { ConviteLista } from '@/server/convites';
import { pedir, textoDoErro } from '../pedir';
import { EscolhaPapel } from '../usuarios';

type Props = { convites: ConviteLista[]; /** Hora do servidor, para o "vence em 3 dias" sair igual nos dois lados. */ agora: string };
type Pronto = { nome: string; link: string };

/**
 * Convites por nome: quem administra põe o nome da pessoa e manda o link /invite/<código>. Ela escolhe o próprio usuário e a
 * senha, e já entra. Aqui ficam todos os convites, com o link para copiar de novo, cancelar, gerar outro ou excluir.
 */
export function Convites({ convites, agora }: Props) {
  const router = useRouter();
  const [pronto, setPronto] = useState<Pronto | null>(null);
  const contagem = SITUACOES_CONVITE.map((s) => [s, convites.filter((c) => c.situacao === s).length] as const).filter(([, n]) => n > 0);

  return (
    <div className="mt-6 grid grid-cols-[minmax(0,1fr)] items-start gap-x-12 gap-y-10 lg:grid-cols-[minmax(24rem,34rem)_minmax(0,1fr)]">
      <section aria-labelledby="t-novo-convite" className="min-w-0">
        <h2 id="t-novo-convite" className="text-xl font-extrabold text-azul">
          Novo convite
        </h2>
        <p className="mt-1 text-sm text-tinta/80">
          O link vale {VALIDADE_CONVITE_DIAS} dias e uma vez só.
        </p>
        {pronto && <LinkPronto key={pronto.link} {...pronto} aoFechar={() => setPronto(null)} />}
        <NovoConvite
          aoCriar={(p) => {
            setPronto(p);
            router.refresh();
          }}
        />
      </section>

      <section aria-labelledby="t-convites" className="min-w-0">
        <h2 id="t-convites" className="text-xl font-extrabold text-azul">
          Convites enviados
        </h2>
        {contagem.length > 0 && (
          <p className="mt-1 flex flex-wrap gap-x-4 text-sm">
            {contagem.map(([s, n]) => (
              <span key={s}>
                <b>{n}</b> {NOME_SITUACAO[s].toLowerCase()}
                {n > 1 && s !== 'aguardando' ? 's' : ''}
              </span>
            ))}
          </p>
        )}
        {convites.length === 0 ? (
          <p className="mt-4 rounded-[14px] border-2 border-dashed border-azul-claro px-4 py-5">Nenhum convite ainda. O primeiro aparece aqui.</p>
        ) : (
          <ul className="mt-4 divide-y-2 divide-azul-claro border-y-2 border-azul-claro">
            {convites.map((c) => (
              <Linha key={c.id} c={c} agora={agora} aoMudar={() => router.refresh()} aoNovoLink={setPronto} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Erro({ texto }: { texto: string | null }) {
  if (!texto) return null;
  return (
    <p role="alert" className="rounded-[10px] bg-rosa px-3.5 py-2.5 text-sm font-semibold text-vermelho-escuro">
      {texto}
    </p>
  );
}

function NovoConvite({ aoCriar }: { aoCriar: (p: Pronto) => void }) {
  const [nome, setNome] = useState('');
  const [papel, setPapel] = useState<Papel>('jogador');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function criar(e: React.FormEvent) {
    e.preventDefault();
    if (enviando) return;
    setEnviando(true);
    setErro(null);
    try {
      const novo = await pedir<Pronto>('/api/admin/convites', 'POST', { nome, papel });
      aoCriar(novo);
      setNome('');
      setPapel('jogador');
    } catch (x) {
      setErro(textoDoErro(x));
    }
    setEnviando(false);
  }

  return (
    <form onSubmit={criar} className="mt-4 grid gap-4 rounded-[24px] border-2 border-azul-claro p-5">
      <label className="grid gap-1.5 text-sm font-bold">
        Nome da pessoa
        <input className="campo text-base" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={60} required autoComplete="off" placeholder="Ana Prado" />
      </label>
      <EscolhaPapel papel={papel} aoMudar={setPapel} />
      <Erro texto={erro} />
      <button type="submit" className="botao botao-vermelho justify-self-start px-4 py-2.5" disabled={enviando || nome.trim().length < 2}>
        <Icone nome="usuarioNovo" />
        {enviando ? 'Criando…' : 'Criar convite'}
      </button>
    </form>
  );
}

/** O texto que vai junto com o link, no WhatsApp ou onde for compartilhado. */
const mensagem = (nome: string, link: string) =>
  `Oi, ${nome.split(' ')[0]}! Você recebeu um convite para o ArcadeZ, os jogos da Zenir. Abra o link, escolha o seu usuário e a sua senha: ${link}`;

function LinkPronto({ nome, link, aoFechar }: Pronto & { aoFechar: () => void }) {
  const [copiou, setCopiou] = useState<boolean | null>(null);
  const podeCompartilhar = typeof navigator !== 'undefined' && 'share' in navigator;
  return (
    <div role="status" className="no-vermelho surgir mt-4 rounded-[24px] bg-azul p-5 text-white">
      <p className="text-lg font-extrabold">Convite para {nome}</p>
      <p className="mt-1 text-sm text-white/90">Mande este link para a pessoa. Ele também fica na lista, para copiar de novo.</p>
      <p className="mt-3 rounded-[10px] bg-white/10 px-3.5 py-2.5 font-bold break-all select-all">{link}</p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button type="button" className="botao bg-white px-4 py-2.5 text-azul" onClick={async () => setCopiou(await copiar(link))}>
          <Icone nome={copiou ? 'check' : 'copiar'} />
          {copiou ? 'Copiado' : 'Copiar link'}
        </button>
        <a
          className="botao bg-white/15 px-4 py-2.5 text-white hover:bg-white/25"
          href={`https://wa.me/?text=${encodeURIComponent(mensagem(nome, link))}`}
          target="_blank"
          rel="noreferrer"
        >
          WhatsApp
        </a>
        {podeCompartilhar && (
          <button
            type="button"
            className="botao bg-white/15 px-4 py-2.5 text-white hover:bg-white/25"
            onClick={() => navigator.share({ title: 'Convite', text: mensagem(nome, link) }).catch(() => {})}
          >
            Compartilhar
          </button>
        )}
        <button type="button" className="botao bg-white/15 px-4 py-2.5 text-white hover:bg-white/25" onClick={aoFechar}>
          Pronto
        </button>
        {copiou === false && <span className="text-sm font-semibold">O navegador não deixou copiar. Selecione o link acima.</span>}
      </div>
    </div>
  );
}

/** Copia; sem permissão, ou aberto por um endereço sem https (a rede local), o navegador recusa. */
async function copiar(texto: string) {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    return false;
  }
}

const PASSOS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['month', 30 * 86400],
  ['day', 86400],
  ['hour', 3600],
  ['minute', 60],
];
const relativo = new Intl.RelativeTimeFormat('pt-BR', { numeric: 'auto' });
/** "em 6 dias", "há 2 horas". */
function quando(data: string, agora: string) {
  const s = (Date.parse(data) - Date.parse(agora)) / 1000;
  const passo = PASSOS.find(([, tam]) => Math.abs(s) >= tam);
  // Arredonda: um convite feito agora vence "em 7 dias", e não em 6 dias e 23 horas.
  return passo ? relativo.format(Math.round(s / passo[1]), passo[0]) : 'agora';
}

const COR: Record<SituacaoConvite, string> = {
  aguardando: 'bg-ouro/25 text-tinta',
  aceito: 'bg-azul text-white',
  vencido: 'bg-azul-claro text-tinta',
  cancelado: 'bg-rosa text-vermelho-escuro',
};

function detalhe(c: ConviteLista, agora: string) {
  if (c.situacao === 'aceito') return `Entrou como ${c.usuario ?? 'usuário excluído'}, ${quando(c.usadoEm!, agora)}`;
  if (c.situacao === 'aguardando') return `Vence ${quando(c.expiraEm, agora)}`;
  if (c.situacao === 'vencido') return `Venceu ${quando(c.expiraEm, agora)}`;
  return `Criado ${quando(c.criadoEm, agora)}`;
}

type PropsLinha = { c: ConviteLista; agora: string; aoMudar: () => void; aoNovoLink: (p: Pronto) => void };

function Linha({ c, agora, aoMudar, aoNovoLink }: PropsLinha) {
  const [confirmar, setConfirmar] = useState<'cancelar' | 'excluir' | null>(null);
  const [copiou, setCopiou] = useState<boolean | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const url = `/api/admin/convites/${c.id}`;

  async function fazer(acao: () => Promise<void>) {
    if (enviando) return;
    setEnviando(true);
    setErro(null);
    try {
      await acao();
      setConfirmar(null);
    } catch (e) {
      setErro(textoDoErro(e));
    }
    setEnviando(false);
  }

  const acao = 'botao botao-claro px-3 py-1.5 text-sm';
  return (
    <li className="grid gap-2.5 py-3.5">
      <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
        <div className="min-w-0 flex-1">
          <h3 className="leading-tight font-extrabold break-words">{c.nome}</h3>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            <span className={`rounded-[6px] px-2 py-0.5 text-xs font-extrabold ${COR[c.situacao]}`}>{NOME_SITUACAO[c.situacao]}</span>
            <span className="font-bold text-azul">{NOME_PAPEL[c.papel]}</span>
            <span>{detalhe(c, agora)}</span>
            {c.criadoPor && <span className="text-tinta/70">por {c.criadoPor}</span>}
          </p>
        </div>
        {confirmar === null && (
          <div className="flex flex-wrap gap-1.5">
            {c.situacao === 'aguardando' && (
              <>
                <button type="button" className={acao} onClick={async () => setCopiou(await copiar(c.link))}>
                  <Icone nome={copiou ? 'check' : 'copiar'} className="size-4" />
                  {copiou ? 'Copiado' : 'Copiar link'}
                </button>
                <button type="button" className={acao} onClick={() => setConfirmar('cancelar')}>
                  Cancelar
                </button>
              </>
            )}
            {(c.situacao === 'vencido' || c.situacao === 'cancelado') && (
              <button
                type="button"
                className={acao}
                disabled={enviando}
                onClick={() =>
                  fazer(async () => {
                    const novo = await pedir<{ link: string }>(url, 'PATCH', { acao: 'renovar' });
                    aoNovoLink({ nome: c.nome, link: novo.link });
                    aoMudar();
                  })
                }
              >
                <Icone nome="novaRodada" className="size-4" />
                Novo link
              </button>
            )}
            <button type="button" className={acao} aria-label={`Excluir o convite de ${c.nome}`} onClick={() => setConfirmar('excluir')}>
              <Icone nome="lixeira" className="size-4" />
            </button>
          </div>
        )}
      </div>
      {copiou === false && <p className="text-sm">O navegador não deixou copiar. O link é {c.link}</p>}
      {confirmar && (
        <div className="surgir flex flex-wrap items-center gap-2 rounded-[14px] bg-azul-claro px-4 py-3 text-sm">
          <span className="flex-1 font-semibold">
            {confirmar === 'cancelar'
              ? 'O link para de valer na hora. Dá para gerar outro depois.'
              : c.situacao === 'aceito'
                ? 'Sai só da lista: o usuário que a pessoa criou continua.'
                : 'O convite sai da lista e o link para de valer.'}
          </span>
          <button
            type="button"
            className="botao botao-vermelho px-3.5 py-2"
            disabled={enviando}
            onClick={() =>
              fazer(async () => {
                await pedir(url, confirmar === 'cancelar' ? 'PATCH' : 'DELETE', confirmar === 'cancelar' ? { acao: 'cancelar' } : undefined);
                aoMudar();
              })
            }
          >
            {confirmar === 'cancelar' ? 'Cancelar o convite' : 'Excluir'}
          </button>
          <button type="button" className="botao botao-claro px-3.5 py-2" onClick={() => setConfirmar(null)}>
            Voltar
          </button>
        </div>
      )}
      <Erro texto={erro} />
    </li>
  );
}
