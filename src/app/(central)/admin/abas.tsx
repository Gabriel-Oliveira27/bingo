'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icone, type NomeIcone } from '@/components/icones';
import { estaEm } from '@/components/nav-central';
import { TRANSICAO_DESLIZE, useDeslize } from '@/components/use-deslize';

// curto: o nome no celular, para as abas caberem lado a lado.
const ABAS: { chave: string; href: string; rotulo: string; curto?: string; icone: NomeIcone; prefixos: string[] }[] = [
  { chave: 'usuarios', href: '/admin', rotulo: 'Usuários', icone: 'pessoas', prefixos: [] },
  { chave: 'convites', href: '/admin/convites', rotulo: 'Convites', icone: 'usuarioNovo', prefixos: ['/admin/convites'] },
  { chave: 'jogos', href: '/admin/jogos', rotulo: 'Jogos', icone: 'controle', prefixos: ['/admin/jogos'] },
  { chave: 'tela-inicial', href: '/admin/tela-inicial', rotulo: 'Tela inicial', curto: 'Início', icone: 'inicio', prefixos: ['/admin/tela-inicial'] },
  {
    chave: 'auditoria',
    href: '/admin/auditoria',
    rotulo: 'Arquivo e auditoria',
    curto: 'Auditoria',
    icone: 'historico',
    prefixos: ['/admin/auditoria', '/arquivo'],
  },
];

/**
 * O título da administração e as abas dela. Cada aba é uma página (dá para mandar o link direto), mas o topo fica no layout:
 * ao trocar de aba, o sublinhado vermelho desliza até a nova enquanto o conteúdo carrega.
 */
export function TopoAdmin() {
  const caminho = usePathname();
  const aqui = ABAS.find((a) => estaEm(caminho, a.prefixos))?.chave ?? (caminho === '/admin' ? 'usuarios' : undefined);
  const { caixa, marca } = useDeslize<HTMLUListElement>('[aria-current="page"]', true);
  return (
    <>
      <h1 className="text-3xl font-extrabold text-azul">Administração</h1>
      <nav aria-label="Partes da administração" className="mt-4 -mx-1 overflow-x-auto px-1 pb-1">
        <ul ref={caixa} className="relative flex min-w-max gap-1 border-b-2 border-azul-claro sm:gap-2">
          {ABAS.map((a) => (
            <li key={a.chave}>
              <Link
                href={a.href}
                aria-current={a.chave === aqui ? 'page' : undefined}
                className={`flex items-center gap-2 px-2 py-2.5 font-extrabold whitespace-nowrap transition-colors duration-300 max-sm:text-[0.94rem] sm:px-3.5 ${a.chave === aqui ? 'text-azul' : 'text-tinta/75 hover:text-azul'}`}
              >
                <Icone nome={a.icone} className="size-4.5 max-sm:hidden" />
                {a.curto ? (
                  <>
                    <span className="sm:hidden">{a.curto}</span>
                    <span className="max-sm:hidden">{a.rotulo}</span>
                  </>
                ) : (
                  a.rotulo
                )}
              </Link>
            </li>
          ))}
          <span ref={marca} aria-hidden className={`pointer-events-none absolute -bottom-0.5 left-0 h-[3px] rounded-full bg-vermelho opacity-0 ${TRANSICAO_DESLIZE}`} />
        </ul>
      </nav>
    </>
  );
}

/** Dentro de "Arquivo e auditoria": o que cada um fez no site, ou os bingos guardados. */
export function SubAbasAuditoria() {
  const caminho = usePathname();
  const { caixa, marca } = useDeslize<HTMLElement>('[aria-current="page"]');
  const itens = [
    { chave: 'acoes', href: '/admin/auditoria', rotulo: 'Ações no site', icone: 'historico' as const, aqui: caminho.startsWith('/admin/auditoria') },
    { chave: 'arquivo', href: '/arquivo', rotulo: 'Arquivo dos bingos', icone: 'arquivo' as const, aqui: caminho.startsWith('/arquivo') },
  ];
  return (
    <nav ref={caixa} aria-label="Arquivo e auditoria" className="relative mt-5 inline-flex rounded-full bg-azul-claro p-1">
      <span ref={marca} aria-hidden className={`pointer-events-none absolute top-0 left-0 rounded-full bg-azul opacity-0 ${TRANSICAO_DESLIZE}`} />
      {itens.map((i) => (
        <Link
          key={i.chave}
          href={i.href}
          aria-current={i.aqui ? 'page' : undefined}
          className={`relative flex items-center gap-2 rounded-full px-4 py-2 text-sm font-extrabold transition-colors duration-300 ${i.aqui ? 'text-white' : 'text-azul hover:text-tinta'}`}
        >
          <Icone nome={i.icone} className="size-4" />
          {i.rotulo}
        </Link>
      ))}
    </nav>
  );
}
