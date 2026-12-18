'use client';

import Link from 'next/link';
import { diaEHora } from '@/domain/horario';
import { NOME_ETAPA } from '@/domain/jogo';
import type { listarArquivo } from '@/server/arquivo';

type Props = {
  eventos: Awaited<ReturnType<typeof listarArquivo>>;
  /** Diz quem criou cada evento: só faz diferença para quem vê os de todo mundo. */
  mostrarQuem: boolean;
};

const quantos = (n: number, um: string, varios: string) => (n === 0 ? `nenhuma ${um}` : n === 1 ? `1 ${um}` : `${n} ${varios}`);

/** Os eventos do arquivo. No navegador pelo mesmo motivo da tela da rodada: a lista só cresce. */
export function ListaEventos({ eventos, mostrarQuem }: Props) {
  return (
    <ul className="mt-6 grid border-t-2 border-azul-claro">
      {eventos.map((e) => (
        <li key={e.id} className="border-b-2 border-azul-claro">
          <Link href={`/arquivo/${e.id}`} className="grid items-baseline gap-x-8 gap-y-1 px-2 py-4 hover:bg-azul-claro/60 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)]">
            <span className="min-w-0">
              <span className="text-lg leading-tight font-extrabold break-words text-azul">{e.nome}</span>
              <span className="block text-sm">Criado em {diaEHora(e.criadoEm)}
                {mostrarQuem && (e.criador ? ` por ${e.criador}` : ' por um usuário que foi excluído')}
              </span>
            </span>
            <span className="text-sm font-semibold">
              {quantos(e.jogadas, 'rodada jogada', 'rodadas jogadas')},{' '}
              {e.modo === 'impressa' ? 'cartelas impressas' : quantos(e.cartelas, 'cartela', 'cartelas')}
            </span>
            <span className="text-sm">
              <b className={e.excluidoEm ? 'text-vermelho-escuro' : 'text-azul'}>
                {e.excluidoEm ? `Excluído em ${diaEHora(e.excluidoEm)}` : NOME_ETAPA[e.etapa]}
              </b>
              {e.ultimaBola && <span className="block">Última bola em {diaEHora(e.ultimaBola)}</span>}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
