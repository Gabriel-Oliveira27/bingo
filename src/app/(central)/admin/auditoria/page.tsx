import type { Metadata } from 'next';
import Link from 'next/link';
import { Avatar } from '@/components/avatar';
import { Icone } from '@/components/icones';
import { ehAvatar } from '@/domain/avatares';
import { ehGrupo, fraseDa, GRUPOS, NOME_GRUPO, type Grupo } from '@/domain/auditoria';
import { dia, horaCurta } from '@/domain/horario';
import { listarAuditoria, type LinhaAuditoriaLista } from '@/server/auditoria';
import { exigirUsuario } from '@/server/sessao';
import { listarUsuarios } from '@/server/usuarios';
import { SubAbasAuditoria } from '../abas';

export const metadata: Metadata = { title: 'Auditoria • Administração' };
export const dynamic = 'force-dynamic';

const LIMITE = 300;

type Busca = { grupo?: string; pessoa?: string };

/** O endereço com um filtro trocado e o outro mantido. */
function filtro(atual: { grupo?: Grupo; pessoa?: number }, muda: { grupo?: Grupo | null; pessoa?: number | null }) {
  const grupo = muda.grupo === undefined ? atual.grupo : muda.grupo;
  const pessoa = muda.pessoa === undefined ? atual.pessoa : muda.pessoa;
  const q = new URLSearchParams();
  if (grupo) q.set('grupo', grupo);
  if (pessoa) q.set('pessoa', String(pessoa));
  const texto = q.toString();
  return texto ? `/admin/auditoria?${texto}` : '/admin/auditoria';
}

/** As linhas em dias, do mais novo para o mais velho. */
function porDia(linhas: LinhaAuditoriaLista[]) {
  const dias = new Map<string, LinhaAuditoriaLista[]>();
  for (const l of linhas) {
    const d = dia(new Date(l.em));
    dias.set(d, [...(dias.get(d) ?? []), l]);
  }
  return [...dias];
}

/**
 * O que cada um fez no site: entrar e sair, senhas, convites, usuários, ajustes e bingos, do mais novo para o mais velho.
 * Dá para ver só um tipo de ação ou só uma pessoa; o link guarda o filtro.
 */
export default async function PaginaAuditoria({ searchParams }: { searchParams: Promise<Busca> }) {
  await exigirUsuario('admin');
  const busca = await searchParams;
  const atual = { grupo: ehGrupo(busca.grupo) ? busca.grupo : undefined, pessoa: Number(busca.pessoa) > 0 ? Number(busca.pessoa) : undefined };
  const [linhas, usuarios] = await Promise.all([
    listarAuditoria({ grupo: atual.grupo, usuarioId: atual.pessoa, limite: LIMITE }),
    listarUsuarios(),
  ]);
  const pessoa = atual.pessoa ? usuarios.find((u) => u.id === atual.pessoa) : undefined;
  const hoje = dia(new Date());

  return (
    <>
      <SubAbasAuditoria />
      <div className="entrar-tela">
        <div className="mt-6 grid grid-cols-[minmax(0,1fr)] items-start gap-x-12 gap-y-8 xl:grid-cols-[minmax(0,1fr)_minmax(16rem,20rem)]">
          <section aria-labelledby="t-acoes" className="min-w-0">
            <h2 id="t-acoes" className="text-xl font-extrabold text-azul">
              {pessoa ? `O que ${pessoa.nome} fez` : 'O que aconteceu no site'}
            </h2>
            <p className="mt-1 text-sm text-tinta/80">
              As {LIMITE} ações mais novas{atual.grupo ? ` de ${NOME_GRUPO[atual.grupo].toLocaleLowerCase('pt-BR')}` : ''}.
            </p>
            <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Tipo de ação">
              {[null, ...GRUPOS].map((g) => {
                const aqui = (g ?? undefined) === atual.grupo;
                return (
                  <Link
                    key={g ?? 'tudo'}
                    href={filtro(atual, { grupo: g })}
                    aria-current={aqui ? 'page' : undefined}
                    className={`rounded-full border-2 px-3.5 py-1.5 text-sm font-bold ${aqui ? 'border-azul bg-azul text-white' : 'border-azul-claro text-azul hover:border-azul-borda'}`}
                  >
                    {g ? NOME_GRUPO[g] : 'Tudo'}
                  </Link>
                );
              })}
              {pessoa && (
                <Link href={filtro(atual, { pessoa: null })} className="flex items-center gap-1.5 rounded-full bg-rosa px-3.5 py-1.5 text-sm font-bold text-vermelho-escuro">
                  {pessoa.nome}
                  <Icone nome="fechar" className="size-4" />
                  <span className="sr-only">: ver de todo mundo</span>
                </Link>
              )}
            </div>

            {linhas.length === 0 ? (
              <div className="mt-6 rounded-[24px] border-2 border-dashed border-azul-claro p-6">
                <p className="text-lg font-extrabold text-azul">Nada por aqui ainda</p>
                <p className="mt-1">As ações começam a ser anotadas a partir de agora: um login, um convite, uma mudança no site.</p>
              </div>
            ) : (
              porDia(linhas).map(([d, doDia]) => (
                <section key={d} aria-label={d} className="mt-6">
                  <h3 className="sticky top-0 z-10 bg-white py-1.5 text-sm font-extrabold text-tinta/70">{d === hoje ? `Hoje, ${d}` : d}</h3>
                  <ol className="divide-y-2 divide-azul-claro border-y-2 border-azul-claro">
                    {doDia.map((l) => (
                      <li key={l.id} className="flex items-start gap-3 py-2.5">
                        <time dateTime={l.em} className="w-12 flex-none pt-1.5 text-sm font-bold text-tinta/70 tabular-nums">
                          {horaCurta(new Date(l.em))}
                        </time>
                        <Avatar avatar={ehAvatar(l.avatar) ? l.avatar : null} nome={l.quem} tamanho={32} />
                        <p className="min-w-0 flex-1 pt-1 leading-snug">
                          {l.usuarioId ? (
                            <Link href={filtro(atual, { pessoa: l.usuarioId })} className="font-extrabold text-azul hover:underline">
                              {l.quem}
                            </Link>
                          ) : (
                            <b className="font-extrabold text-azul">{l.quem}</b>
                          )}{' '}
                          {fraseDa(l.acao, l.alvo, l.detalhe)}
                        </p>
                      </li>
                    ))}
                  </ol>
                </section>
              ))
            )}
          </section>

          <aside className="grid gap-4">
            <Link href="/arquivo" className="no-vermelho group grid gap-2 rounded-[24px] bg-azul p-5 text-white">
              <Icone nome="arquivo" className="size-7" />
              <span className="text-lg font-extrabold">Arquivo dos bingos</span>
              <span className="text-sm text-white/85">Bolas, cartelas e ganhadores de cada rodada.</span>
              <span className="mt-1 flex items-center gap-1.5 font-bold">
                Abrir o arquivo
                <Icone nome="direita" className="size-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
            <div className="rounded-[24px] border-2 border-azul-claro p-5 text-sm">
              <p className="font-extrabold text-azul">Ver de uma pessoa</p>
              <ul className="mt-3 grid gap-1">
                {usuarios.map((u) => (
                  <li key={u.id}>
                    <Link
                      href={filtro(atual, { pessoa: u.id })}
                      aria-current={u.id === atual.pessoa ? 'page' : undefined}
                      className={`flex items-center gap-2.5 rounded-[10px] px-2 py-1.5 font-bold ${u.id === atual.pessoa ? 'bg-azul text-white' : 'text-azul hover:bg-azul-claro'}`}
                    >
                      <Avatar avatar={u.avatar} nome={u.nome} tamanho={26} />
                      <span className="truncate">{u.nome}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
