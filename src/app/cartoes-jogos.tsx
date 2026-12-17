import Link from 'next/link';
import type { ChaveJogo } from '@/domain/catalogo';
import { capaDe } from './capas';

/**
 * Os jogos, com a capa de cada um: no início e na página do convidado. A grade escolhe sozinha quantos cabem por linha; no
 * celular são dois lado a lado, só com a capa e o título.
 */
export function CartoesJogos({ jogos, className = '' }: { jogos: ChaveJogo[]; className?: string }) {
  return (
    <ul className={`cartoes ${className}`}>
      {jogos.map((chave) => {
        const { titulo, resumo, capa } = capaDe(chave);
        return (
          <li key={chave}>
            <Link href={`/jogos/${chave}`} className="cartao no-vermelho">
              <div className="capa-moldura" aria-hidden>
                {capa}
              </div>
              <div className="cartao-texto">
                {titulo}
                <span className="cartao-resumo">{resumo}</span>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
