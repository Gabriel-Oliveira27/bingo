'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icone, type NomeIcone } from './icones';
import { TRANSICAO_DESLIZE, useDeslize } from './use-deslize';

/** Uma tela da central na barra: está "aqui" quando o endereço começa por um dos `prefixos` ("/" só vale sozinho). */
export type TelaCentral = { chave: string; href: string; rotulo: string; icone: NomeIcone; prefixos: string[] };

export const estaEm = (caminho: string, prefixos: string[]) => prefixos.some((p) => (p === '/' ? caminho === '/' : caminho === p || caminho.startsWith(`${p}/`)));

/**
 * As telas da central na barra alta (Jogos, Ranking, Administrar). A barra fica parada entre as telas, então a pílula
 * amarela da tela de agora desliza até a nova, como o seletor da escala da Central Z.
 */
export function NavCentral({ telas }: { telas: TelaCentral[] }) {
  const caminho = usePathname();
  const { caixa, marca } = useDeslize('[aria-current="page"]');
  const aqui = telas.find((t) => estaEm(caminho, t.prefixos))?.chave;

  return (
    <nav ref={caixa} aria-label="Telas do site" className="relative flex items-center gap-1 max-lg:hidden">
      <span
        ref={marca}
        aria-hidden
        className={`pointer-events-none absolute top-0 left-0 rounded-full bg-ouro opacity-0 ${TRANSICAO_DESLIZE}`}
      />
      {telas.map((t) => (
        <Link
          key={t.chave}
          href={t.href}
          aria-current={t.chave === aqui ? 'page' : undefined}
          className={`barra-botao barra-aba relative transition-colors duration-300 ${t.chave === aqui ? 'text-tinta' : 'text-white/90 hover:bg-white/15 hover:text-white'}`}
        >
          <Icone nome={t.icone} className="size-5" />
          {t.rotulo}
        </Link>
      ))}
    </nav>
  );
}
