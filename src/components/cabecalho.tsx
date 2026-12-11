import Link from 'next/link';
import { BotaoSair } from './botao-sair';
import { Marca } from './marca';

type Props = {
  usuario: string;
  /** Evento aberto: mostra o nome e os atalhos entre as telas dele. */
  evento?: { slug: string; nome: string };
  atual?: 'cartelas' | 'sorteio' | 'central';
};

const TELAS = [
  { chave: 'cartelas', rotulo: 'Cartelas' },
  { chave: 'sorteio', rotulo: 'Sorteador' },
  { chave: 'central', rotulo: 'Central' },
] as const;

/** Cabeçalho das telas de operação: fita de Natal sobre a barra azul da Zenir, logo, evento, atalhos e quem está logado. */
export function Cabecalho({ usuario, evento, atual }: Props) {
  return (
    <header className="no-vermelho mb-6 bg-azul text-white">
      <div className="fita" />
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 sm:px-6">
        <Marca altura={26} selo />
        {evento && (
          <>
            <p className="min-w-0 truncate text-lg font-black">{evento.nome}</p>
            <nav className="flex gap-1" aria-label="Telas do evento">
              {TELAS.map((t) => (
                <Link
                  key={t.chave}
                  href={`/eventos/${evento.slug}/${t.chave}`}
                  aria-current={atual === t.chave ? 'page' : undefined}
                  className={`rounded-lg px-3 py-1.5 text-sm font-bold ${
                    atual === t.chave ? 'bg-white text-azul' : 'text-white/85 hover:bg-white/15 hover:text-white'
                  }`}
                >
                  {t.rotulo}
                </Link>
              ))}
            </nav>
          </>
        )}
        <div className="ml-auto flex items-center gap-4 text-sm text-white/75">
          <span>
            Conectado como <b className="text-white">{usuario}</b>
          </span>
          <BotaoSair className="rounded-lg bg-white/15 px-3 py-1.5 text-white hover:bg-white/25" />
        </div>
      </div>
    </header>
  );
}
