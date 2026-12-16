import Link from 'next/link';
import type { ChaveJogo } from '@/domain/catalogo';
import { capaDe } from './capas';

/** Os jogos de uma pessoa só, com a capa de cada um: no início e na página do convidado. */
export function CartoesJogos({ jogos, className = '' }: { jogos: ChaveJogo[]; className?: string }) {
  return (
    <ul className={`grid gap-5 ${className}`}>
      {jogos.map((chave) => {
        const { titulo, resumo, capa } = capaDe(chave);
        return (
          <li key={chave}>
            <Link href={`/jogos/${chave}`} className="no-vermelho block h-full overflow-hidden rounded-[24px] bg-azul text-white hover:bg-[#2a2172]">
              <div className="capa-moldura" aria-hidden>
                {capa}
              </div>
              <div className="px-5 pt-4 pb-5">
                {titulo}
                <span className="mt-2 block leading-snug text-white/90">{resumo}</span>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
