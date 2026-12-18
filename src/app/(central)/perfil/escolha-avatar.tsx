'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Avatar } from '@/components/avatar';
import { Icone } from '@/components/icones';
import { GRUPOS_AVATAR, NOME_AVATAR, type Avatar as ChaveAvatar } from '@/domain/avatares';
import { NOME_PAPEL, SOBRE_PAPEL, type Papel } from '@/domain/papeis';

type Props = { nome: string; usuario: string; papel: Papel; inicial: ChaveAvatar | null };

/**
 * Quem é, em grande, e a escolha do avatar, em grupos com título: um clique já salva (e a barra do topo muda junto).
 * "Iniciais", no fim, volta para as letras do nome.
 */
export function EscolhaAvatar({ nome, usuario, papel, inicial }: Props) {
  const router = useRouter();
  const [avatar, setAvatar] = useState(inicial);
  const [erro, setErro] = useState<string | null>(null);
  const [salvo, setSalvo] = useState(false);

  async function escolher(novo: ChaveAvatar | null) {
    const antes = avatar;
    setAvatar(novo);
    setErro(null);
    setSalvo(false);
    try {
      const r = await fetch('/api/perfil', { method: 'PATCH', body: JSON.stringify({ avatar: novo }) });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).erro);
      setSalvo(true);
      router.refresh();
    } catch (e) {
      setAvatar(antes);
      setErro(e instanceof Error && e.message ? e.message : 'Sem conexão com o servidor. Tente de novo.');
    }
  }

  const opcao = (a: ChaveAvatar | null) => {
    const marcado = a === avatar;
    const rotulo = a ? NOME_AVATAR[a] : 'Iniciais do nome';
    return (
      <button
        key={a ?? 'iniciais'}
        type="button"
        role="radio"
        aria-checked={marcado}
        aria-label={rotulo}
        title={rotulo}
        onClick={() => !marcado && escolher(a)}
        className={`grid content-start justify-items-center gap-2 rounded-[18px] border-2 px-2 pt-3 pb-2.5 text-xs font-bold transition-colors ${
          marcado ? 'border-vermelho bg-rosa text-vermelho-escuro' : 'border-azul-claro text-tinta/80 hover:border-azul-borda'
        }`}
      >
        <Avatar avatar={a} nome={nome} tamanho={56} />
        <span className="leading-tight">{a ? NOME_AVATAR[a] : 'Iniciais'}</span>
      </button>
    );
  };

  return (
    <section aria-labelledby="t-avatar" className="min-w-0">
      <div className="no-vermelho flex flex-wrap items-center gap-5 rounded-[24px] bg-azul p-6 text-white">
        <Avatar avatar={avatar} nome={nome} tamanho={104} className="ring-4 ring-white/80" />
        <div className="min-w-0">
          <p className="text-2xl leading-tight font-black break-words">{nome}</p>
          {usuario !== nome && <p className="mt-1 font-semibold text-white/85">{usuario}</p>}
          <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-sm font-bold">
            <Icone nome={papel === 'admin' ? 'engrenagem' : papel === 'organizador' ? 'globo' : 'controle'} className="size-4" />
            {NOME_PAPEL[papel]}
          </p>
          <p className="mt-2 max-w-md text-sm text-white/80">{SOBRE_PAPEL[papel]}</p>
        </div>
      </div>

      <h2 id="t-avatar" className="mt-8 text-xl font-extrabold text-azul">
        Avatar
      </h2>
      <div role="radiogroup" aria-labelledby="t-avatar">
        {GRUPOS_AVATAR.map((g, i) => (
          <div key={g.titulo} role="group" aria-labelledby={`t-avatar-${i}`}>
            <h3 id={`t-avatar-${i}`} className="mt-5 mb-2.5 text-sm font-extrabold text-tinta/70">
              {g.titulo}
            </h3>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-3">
              {g.avatares.map(opcao)}
              {i === GRUPOS_AVATAR.length - 1 && opcao(null)}
            </div>
          </div>
        ))}
      </div>
      <p className="mt-3 min-h-6 text-sm font-semibold" role="status">
        {erro ? <span className="text-vermelho-escuro">{erro}</span> : salvo ? <span className="text-azul">Avatar salvo.</span> : null}
      </p>
    </section>
  );
}
