'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import type { Avatar as ChaveAvatar } from '@/domain/avatares';
import { NOME_PAPEL, type Papel } from '@/domain/papeis';
import { Avatar } from './avatar';
import { Icone } from './icones';
import { estaEm, type TelaCentral } from './nav-central';
import { useAberto } from './use-aberto';

type Props = {
  conta: { nome: string; usuario: string; papel: Papel; avatar: ChaveAvatar | null };
  /** As telas da central (Jogos, Ranking, Administrar). Na tela larga elas já estão na barra; aqui, só até `lg`. */
  itens: TelaCentral[];
  /** Os itens de cima também na tela larga: dentro de um jogo a barra não tem espaço para eles. */
  itensSempre?: boolean;
  /** O avatar do botão, em pixels. */
  tamanho?: number;
};

/**
 * O avatar da barra: abre a conta (nome, papel, perfil, senha) e, onde a barra não tem espaço, as telas da central. O
 * sair fica também aqui, para o celular; na tela larga ele é o ícone ao lado.
 */
export function MenuConta({ conta, itens, itensSempre = false, tamanho = 34 }: Props) {
  const { aberto, setAberto, caixa, botao } = useAberto();
  const router = useRouter();
  const caminho = usePathname();
  const primeiro = conta.nome.split(' ')[0];

  async function sair() {
    await fetch('/api/sair', { method: 'POST' }).catch(() => {});
    router.replace('/entrar');
  }

  return (
    <div ref={caixa} className="relative flex-none">
      <button
        ref={botao}
        type="button"
        aria-expanded={aberto}
        aria-label={`Minha conta: ${conta.nome}`}
        title="Minha conta"
        onClick={() => setAberto(!aberto)}
        className={`flex items-center gap-2 rounded-full p-0.5 pr-0.5 font-bold ring-2 transition-colors lg:pr-2.5 ${aberto ? 'bg-white text-azul ring-white' : 'ring-white/35 hover:bg-white/15 hover:ring-white/60'}`}
      >
        <Avatar avatar={conta.avatar} nome={conta.nome} tamanho={tamanho} />
        <span className="max-w-[9rem] truncate max-lg:hidden">{primeiro}</span>
        <Icone nome="abaixo" className={`size-3.5 transition-transform max-lg:hidden ${aberto ? 'rotate-180' : ''}`} />
      </button>
      {aberto && (
        <div className="no-claro surgir menu-painel right-0 w-[19.5rem]" onClick={(e) => (e.target as HTMLElement).closest('a') && setAberto(false)}>
          <div className="flex items-center gap-3 px-2.5 pt-2 pb-3">
            <Avatar avatar={conta.avatar} nome={conta.nome} tamanho={48} />
            <div className="min-w-0">
              <p className="truncate font-extrabold text-azul">{conta.nome}</p>
              {/* O usuário só se for diferente do nome; o papel numa linha própria, para não cortar. */}
              {conta.usuario && conta.usuario !== conta.nome && <p className="truncate text-sm text-tinta/75">{conta.usuario}</p>}
              <p className="text-sm font-bold text-azul/80">{NOME_PAPEL[conta.papel]}</p>
            </div>
          </div>
          {itens.length > 0 && (
            <ul className={`border-t-2 border-azul-claro pt-1.5 pb-1.5 ${itensSempre ? '' : 'lg:hidden'}`}>
              {itens.map((t) => (
                <li key={t.chave}>
                  <Link href={t.href} aria-current={estaEm(caminho, t.prefixos) ? 'page' : undefined} className="menu-item">
                    <Icone nome={t.icone} className="size-5" />
                    {t.rotulo}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <ul className="border-t-2 border-azul-claro pt-1.5">
            <li>
              <Link href="/perfil" className="menu-item">
                <Icone nome="usuario" className="size-5" />
                <span className="min-w-0">
                  <span className="block">Meu perfil</span>
                  <span className="block text-sm font-semibold text-tinta/70">Avatar e dados da conta</span>
                </span>
              </Link>
            </li>
            <li>
              <Link href="/perfil#senha" className="menu-item">
                <Icone nome="chave" className="size-5" />
                Trocar minha senha
              </Link>
            </li>
            <li>
              <button type="button" className="menu-item w-full" onClick={sair}>
                <Icone nome="sair" className="size-5" />
                Sair
              </button>
            </li>
          </ul>
        </div>
      )}
    </div>
  );
}
