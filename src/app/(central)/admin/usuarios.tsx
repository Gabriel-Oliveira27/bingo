'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Avatar } from '@/components/avatar';
import { Icone } from '@/components/icones';
import { fraseDa, NOME_PRESENCA, presencaDe, type Presenca } from '@/domain/auditoria';
import { NOME_PAPEL, PAPEIS, SOBRE_PAPEL, sugerirUsuario, type Papel } from '@/domain/papeis';
import type { UsuarioLista } from '@/server/usuarios';
import { pedir, textoDoErro } from './pedir';

/** Com poucos usuários, procurar atrapalha mais do que ajuda. */
const PROCURAR_A_PARTIR_DE = 9;

type SenhaNova = { id: number; usuario: string; senha: string };

type Props = { usuarios: UsuarioLista[]; euId: number; /** Hora do servidor, para o "há 5 minutos" sair igual nos dois lados. */ agora: string };

/** Os filtros de presença: todo mundo, quem está on-line, quem usou hoje e quem nunca entrou. */
const FILTROS = [
  { chave: 'todos', rotulo: 'Todos', serve: () => true },
  { chave: 'online', rotulo: 'On-line agora', serve: (p: Presenca) => p === 'online' },
  { chave: 'hoje', rotulo: 'Usaram hoje', serve: (p: Presenca) => p === 'online' || p === 'hoje' },
  { chave: 'nunca', rotulo: 'Nunca entraram', serve: (p: Presenca) => p === 'nunca' },
] as const;

/** A última vez que a pessoa usou o site: o "visto" e, de quem ainda não tem, o último login. */
const vistoDe = (u: UsuarioLista) => u.vistoEm ?? u.ultimoAcesso;

/**
 * Quem entra na central: quem está on-line agora (usou o site nos últimos 5 minutos), o último login e a última coisa que
 * fez; criar, mudar o que cada um pode fazer, senha provisória, desligar e excluir.
 */
export function Usuarios({ usuarios, euId, agora }: Props) {
  const router = useRouter();
  const [criando, setCriando] = useState(false);
  const [aberto, setAberto] = useState<number | null>(null);
  const [senhaNova, setSenhaNova] = useState<SenhaNova | null>(null);
  const [busca, setBusca] = useState('');
  const [filtro, setFiltro] = useState<(typeof FILTROS)[number]['chave']>('todos');

  const quando = new Date(agora);
  const presenca = new Map(usuarios.map((u) => [u.id, u.ativo ? presencaDe(vistoDe(u), quando) : ('antes' as Presenca)]));
  const quantos = (chave: (typeof FILTROS)[number]['chave']) => usuarios.filter((u) => FILTROS.find((f) => f.chave === chave)!.serve(presenca.get(u.id)!)).length;
  const alvo = busca.trim().toLowerCase();
  const serve = FILTROS.find((f) => f.chave === filtro)!.serve;
  const lista = usuarios
    .filter((u) => serve(presenca.get(u.id)!))
    .filter((u) => !alvo || `${u.nome} ${u.usuario}`.toLowerCase().includes(alvo));
  const online = quantos('online');

  return (
    <section aria-labelledby="t-usuarios" className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="t-usuarios" className="text-xl font-extrabold text-azul">
            Usuários
          </h2>
          <p className="mt-0.5 flex items-center gap-2 text-sm font-semibold">
            <span aria-hidden className={`size-2.5 rounded-full ${online > 0 ? 'bg-[#1f9d55]' : 'bg-azul-borda'}`} />
            {online === 0 ? 'Ninguém on-line agora' : online === 1 ? '1 pessoa on-line agora' : `${online} pessoas on-line agora`}
            <span className="text-tinta/70">· {usuarios.length} no total</span>
          </p>
        </div>
        {!criando && (
          <button type="button" className="botao botao-vermelho px-4 py-2.5" onClick={() => setCriando(true)}>
            <Icone nome="usuarioNovo" />
            Novo usuário
          </button>
        )}
      </div>

      {criando && (
        <NovoUsuario
          aoCancelar={() => setCriando(false)}
          aoCriar={(nova) => {
            setCriando(false);
            setSenhaNova(nova);
            setBusca('');
            router.refresh();
          }}
        />
      )}

      {senhaNova && <SenhaProvisoria key={senhaNova.senha} {...senhaNova} aoFechar={() => setSenhaNova(null)} />}

      <div className="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label="Mostrar">
        {FILTROS.map((f) => (
          <button
            key={f.chave}
            type="button"
            aria-pressed={filtro === f.chave}
            onClick={() => setFiltro(f.chave)}
            className={`rounded-full border-2 px-3.5 py-1.5 text-sm font-bold ${filtro === f.chave ? 'border-azul bg-azul text-white' : 'border-azul-claro text-azul hover:border-azul-borda'}`}
          >
            {f.rotulo} <span className="tabular-nums opacity-80">{quantos(f.chave)}</span>
          </button>
        ))}
      </div>

      {usuarios.length >= PROCURAR_A_PARTIR_DE && (
        <input type="search" aria-label="Procurar usuário" placeholder="Procurar por nome" className="campo mt-4 py-2.5" value={busca} onChange={(e) => setBusca(e.target.value)} />
      )}

      <ul className="mt-4 divide-y-2 divide-azul-claro border-y-2 border-azul-claro">
        {lista.map((u) => (
          <Linha
            key={u.id}
            u={u}
            presenca={presenca.get(u.id)!}
            souEu={u.id === euId}
            agora={agora}
            aberto={aberto === u.id}
            aoAbrir={(abre) => setAberto(abre ? u.id : null)}
            aoMudar={() => router.refresh()}
            aoTrocarSenha={(senha) => {
              setSenhaNova({ id: u.id, usuario: u.usuario, senha });
              router.refresh();
            }}
            aoExcluir={() => {
              setAberto(null);
              if (senhaNova?.id === u.id) setSenhaNova(null);
              router.refresh();
            }}
          />
        ))}
        {lista.length === 0 && <li className="py-5">{alvo ? `Ninguém com “${busca.trim()}”.` : 'Ninguém aqui agora.'}</li>}
      </ul>
    </section>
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

export function EscolhaPapel({ papel, aoMudar, disabled }: { papel: Papel; aoMudar: (p: Papel) => void; disabled?: boolean }) {
  return (
    <fieldset disabled={disabled}>
      <legend className="text-sm font-bold">O que pode fazer</legend>
      <div className="mt-1.5 grid gap-2 sm:grid-cols-3">
        {PAPEIS.map((p) => (
          <label key={p} className="escolha block px-3.5 py-3">
            <input type="radio" name="papel" className="sr-only" checked={papel === p} onChange={() => aoMudar(p)} />
            <span className="block leading-tight font-extrabold">{NOME_PAPEL[p]}</span>
            <span className="mt-1 block text-sm leading-snug">{SOBRE_PAPEL[p]}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function NovoUsuario({ aoCriar, aoCancelar }: { aoCriar: (nova: SenhaNova) => void; aoCancelar: () => void }) {
  const [nome, setNome] = useState('');
  // null: segue a sugestão tirada do nome, até a pessoa escrever outro.
  const [escrito, setEscrito] = useState<string | null>(null);
  const [papel, setPapel] = useState<Papel>('jogador');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const usuario = escrito ?? sugerirUsuario(nome);

  async function criar(e: React.FormEvent) {
    e.preventDefault();
    if (enviando) return;
    setEnviando(true);
    setErro(null);
    try {
      aoCriar(await pedir<SenhaNova>('/api/admin/usuarios', 'POST', { nome, usuario, papel }));
    } catch (x) {
      setErro(textoDoErro(x));
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={criar} onKeyDown={(e) => e.key === 'Escape' && aoCancelar()} className="surgir mt-4 grid gap-4 rounded-[24px] border-2 border-azul-claro p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid content-start gap-1.5 text-sm font-bold">
          Nome da pessoa
          <input className="campo text-base" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={60} required autoFocus autoComplete="off" placeholder="Ana Prado" />
        </label>
        <label className="grid content-start gap-1.5 text-sm font-bold">
          Usuário para entrar
          <input
            className="campo text-base"
            value={usuario}
            onChange={(e) => setEscrito(e.target.value.toLowerCase())}
            maxLength={32}
            required
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder="ana.prado"
          />
        </label>
      </div>
      <EscolhaPapel papel={papel} aoMudar={setPapel} />
      <Erro texto={erro} />
      <div className="flex gap-2">
        <button type="submit" className="botao botao-vermelho" disabled={enviando || nome.trim().length < 2 || usuario.length < 3}>
          {enviando ? 'Criando…' : 'Criar usuário'}
        </button>
        <button type="button" className="botao botao-claro" onClick={aoCancelar} disabled={enviando}>
          Cancelar
        </button>
      </div>
    </form>
  );
}

/** A senha só existe nesta tela: o banco guarda só o embaralhado dela. Fica até a pessoa fechar. */
function SenhaProvisoria({ usuario, senha, aoFechar }: SenhaNova & { aoFechar: () => void }) {
  const [copiou, setCopiou] = useState<boolean | null>(null);
  async function copiar() {
    try {
      await navigator.clipboard.writeText(`Usuário: ${usuario}\nSenha provisória: ${senha}`);
      setCopiou(true);
    } catch {
      // Sem permissão, ou aberto por um endereço sem https (a rede local do modo sem internet).
      setCopiou(false);
    }
  }
  return (
    <div role="status" className="no-vermelho surgir mt-4 rounded-[24px] bg-azul p-5 text-white">
      <p className="text-lg font-extrabold">Passe estes dados para a pessoa</p>
      <p className="mt-1 text-sm text-white/90">A senha só aparece agora. No primeiro acesso, o site pede para ela escolher a própria.</p>
      <dl className="mt-4 flex flex-wrap gap-x-10 gap-y-3">
        <div>
          <dt className="text-sm font-semibold text-white/85">Usuário</dt>
          <dd className="text-xl font-extrabold break-all select-all">{usuario}</dd>
        </div>
        <div>
          <dt className="text-sm font-semibold text-white/85">Senha provisória</dt>
          <dd className="text-xl font-extrabold break-all select-all">{senha}</dd>
        </div>
      </dl>
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <button type="button" className="botao bg-white px-4 py-2.5 text-azul" onClick={copiar}>
          <Icone nome={copiou ? 'check' : 'copiar'} />
          {copiou ? 'Copiado' : 'Copiar os dois'}
        </button>
        <button type="button" className="botao bg-white/15 px-4 py-2.5 text-white hover:bg-white/25" onClick={aoFechar}>
          Já passei
        </button>
        {copiou === false && <span className="text-sm font-semibold">O navegador não deixou copiar. Selecione o texto acima.</span>}
      </div>
    </div>
  );
}

const PASSOS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 86400],
  ['month', 30 * 86400],
  ['day', 86400],
  ['hour', 3600],
  ['minute', 60],
];
const haQuanto = new Intl.RelativeTimeFormat('pt-BR', { numeric: 'auto' });
function tempoDesde(quando: string, agora: string) {
  const s = (Date.parse(agora) - Date.parse(quando)) / 1000;
  const passo = PASSOS.find(([, tam]) => s >= tam);
  return passo ? haQuanto.format(-Math.floor(s / passo[1]), passo[0]) : 'agora há pouco';
}

/** "On-line agora", "Visto há 2 horas" ou "Nunca entrou". */
function situacao(u: UsuarioLista, presenca: Presenca, agora: string) {
  if (!u.ativo) return 'Acesso desligado';
  const visto = vistoDe(u);
  if (presenca === 'online') return NOME_PRESENCA.online;
  if (!visto) return u.provisoria ? 'Ainda não entrou' : 'Sem registro de acesso';
  return `Visto ${tempoDesde(visto, agora)}`;
}

type PropsLinha = {
  u: UsuarioLista;
  presenca: Presenca;
  souEu: boolean;
  agora: string;
  aberto: boolean;
  aoAbrir: (abre: boolean) => void;
  aoMudar: () => void;
  aoTrocarSenha: (senha: string) => void;
  aoExcluir: () => void;
};

function Linha(p: PropsLinha) {
  const { u, presenca, souEu, agora, aberto, aoAbrir } = p;
  const naHora = presenca === 'online' && u.ativo;
  return (
    <li className="py-3.5">
      <div className="flex items-center gap-3">
        <span className="relative flex-none">
          <Avatar avatar={u.avatar} nome={u.nome} tamanho={44} className={u.ativo ? '' : 'opacity-50 grayscale'} />
          {naHora && <span aria-hidden className="absolute -right-0.5 -bottom-0.5 size-3.5 rounded-full border-2 border-white bg-[#1f9d55]" />}
        </span>
        <div className={`min-w-0 flex-1 ${u.ativo ? '' : 'text-tinta/75'}`}>
          <h3 className="leading-tight font-extrabold break-words">
            {u.nome}
            {souEu && <span className="ml-2 rounded-[6px] bg-azul-claro px-2 py-0.5 text-sm text-azul">Você</span>}
          </h3>
          <p className="mt-1 flex flex-wrap gap-x-4 text-sm">
            <span className="break-all">{u.usuario}</span>
            <span className="font-bold text-azul">{NOME_PAPEL[u.papel]}</span>
            <span className={!u.ativo ? 'font-bold text-vermelho-escuro' : naHora ? 'font-bold text-[#17804a]' : ''}>{situacao(u, presenca, agora)}</span>
            {u.ultimoAcesso && <span className="text-tinta/75">Último login {tempoDesde(u.ultimoAcesso, agora)}</span>}
          </p>
          {u.ultimaAcao && (
            <p className="mt-0.5 truncate text-sm text-tinta/75" title={fraseDa(u.ultimaAcao.acao, u.ultimaAcao.alvo, u.ultimaAcao.detalhe)}>
              <Icone nome="historico" className="mr-1 inline size-3.5 align-[-2px]" />
              {fraseDa(u.ultimaAcao.acao, u.ultimaAcao.alvo, u.ultimaAcao.detalhe)}, {tempoDesde(u.ultimaAcao.em, agora)}
            </p>
          )}
        </div>
        <button
          type="button"
          className="botao botao-claro flex-none px-4 py-2 text-sm"
          aria-expanded={aberto}
          aria-label={aberto ? `Fechar ${u.nome}` : `Gerenciar ${u.nome}`}
          onClick={() => aoAbrir(!aberto)}
        >
          {aberto ? 'Fechar' : 'Gerenciar'}
        </button>
      </div>
      {aberto && <Gerenciar {...p} />}
    </li>
  );
}

/** Os botões de ação não mudam o que está escrito no formulário, e vice-versa. */
function Gerenciar({ u, souEu, aoAbrir, aoMudar, aoTrocarSenha, aoExcluir }: PropsLinha) {
  const [nome, setNome] = useState(u.nome);
  const [papel, setPapel] = useState(u.papel);
  const [confirmar, setConfirmar] = useState<'senha' | 'excluir' | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const url = `/api/admin/usuarios/${u.id}`;
  const mudou = nome.trim() !== u.nome || papel !== u.papel;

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

  function salvar(e: React.FormEvent) {
    e.preventDefault();
    void fazer(async () => {
      await pedir(url, 'PATCH', souEu ? { nome } : { nome, papel });
      aoMudar();
      aoAbrir(false);
    });
  }

  const acao = 'botao botao-claro px-3.5 py-2 text-sm';
  return (
    <div className="surgir mt-4 grid gap-5 pb-2">
      <form onSubmit={salvar} className="grid gap-4">
        <label className="grid gap-1.5 text-sm font-bold">
          Nome
          <input className="campo max-w-md py-2.5 text-base" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={60} required />
        </label>
        {souEu ? (
          <p className="text-sm">Você é administrador. Só outro administrador pode mudar isso, desligar ou excluir o seu acesso.</p>
        ) : (
          <EscolhaPapel papel={papel} aoMudar={setPapel} />
        )}
        <button type="submit" className="botao botao-azul justify-self-start px-4 py-2.5" disabled={enviando || !mudou || nome.trim().length < 2}>
          Salvar
        </button>
      </form>

      {confirmar ? (
        <div role="alert" className="rounded-[14px] bg-rosa p-4">
          <p className="font-extrabold text-vermelho-escuro">{confirmar === 'excluir' ? `Excluir ${u.nome} de vez?` : `Gerar outra senha para ${u.nome}?`}</p>
          <p className="mt-1 text-sm">
            {confirmar === 'excluir'
              ? `${u.eventos > 0 ? `${u.eventos === 1 ? 'O bingo que criou continua' : `Os ${u.eventos} bingos que criou continuam`} no site. ` : ''}Não dá para desfazer. Para só impedir a entrada, desligue o acesso.`
              : 'A senha de agora para de valer, e a pessoa sai de todos os aparelhos.'}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              className="botao botao-vermelho px-4 py-2 text-sm"
              disabled={enviando}
              onClick={() =>
                fazer(async () => {
                  if (confirmar === 'excluir') {
                    await pedir(url, 'DELETE');
                    aoExcluir();
                  } else aoTrocarSenha((await pedir<{ senha: string }>(url, 'POST', { acao: 'nova-senha' })).senha);
                })
              }
            >
              {confirmar === 'excluir' ? 'Excluir de vez' : 'Gerar senha'}
            </button>
            <button type="button" autoFocus className="botao bg-white px-4 py-2 text-sm text-azul" onClick={() => setConfirmar(null)}>
              Cancelar
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {souEu ? (
            <Link href="/perfil#senha" className={acao}>
              <Icone nome="chave" className="size-4" />
              Trocar minha senha
            </Link>
          ) : (
            <>
              <button type="button" className={acao} disabled={enviando} onClick={() => setConfirmar('senha')}>
                <Icone nome="chave" className="size-4" />
                Nova senha provisória
              </button>
              {u.aparelhos > 0 && (
                <button
                  type="button"
                  className={acao}
                  disabled={enviando}
                  onClick={() =>
                    fazer(async () => {
                      await pedir(url, 'POST', { acao: 'encerrar-sessoes' });
                      aoMudar();
                    })
                  }
                >
                  <Icone nome="sair" className="size-4" />
                  {u.aparelhos === 1 ? 'Tirar do aparelho conectado' : `Tirar dos ${u.aparelhos} aparelhos conectados`}
                </button>
              )}
              <button
                type="button"
                className={acao}
                disabled={enviando}
                onClick={() =>
                  fazer(async () => {
                    await pedir(url, 'PATCH', { ativo: !u.ativo });
                    aoMudar();
                  })
                }
              >
                <Icone nome="encerrar" className="size-4" />
                {u.ativo ? 'Desligar acesso' : 'Ligar acesso'}
              </button>
              <button type="button" className="botao botao-rosa px-3.5 py-2 text-sm" disabled={enviando} onClick={() => setConfirmar('excluir')}>
                <Icone nome="lixeira" className="size-4" />
                Excluir
              </button>
            </>
          )}
        </div>
      )}
      <Erro texto={erro} />
    </div>
  );
}
