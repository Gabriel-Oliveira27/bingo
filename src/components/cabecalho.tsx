import Link from 'next/link';
import { CHAVES_JOGOS, JOGOS, type ChaveJogo } from '@/app/jogos/catalogo';
import { modoValido } from '@/domain/jogo';
import { BotaoSair } from './botao-sair';
import { Icone, type NomeIcone } from './icones';
import { Marca } from './marca';
import { BotaoVolume } from './volume';

type Tela = 'configurar' | 'cartelas' | 'sorteio' | 'central';

type Props = {
  usuario: string;
  /** Evento aberto: mostra o nome e os atalhos entre as telas dele. */
  evento?: { slug: string; nome: string; modo: string };
  atual?: Tela;
  /** Um jogo de passar o tempo aberto: os atalhos são os outros jogos. */
  jogo?: ChaveJogo;
};

const TELAS: { chave: Tela; rotulo: string; icone: NomeIcone }[] = [
  { chave: 'configurar', rotulo: 'Configurar', icone: 'ajustes' },
  { chave: 'cartelas', rotulo: 'Cartelas', icone: 'cartela' },
  { chave: 'sorteio', rotulo: 'Sorteador', icone: 'globo' },
  { chave: 'central', rotulo: 'Central', icone: 'central' },
];

/** Barra fina das telas de operação. Usa a mesma largura do conteúdo, para as bordas baterem em qualquer monitor. */
export function Cabecalho({ usuario, evento, atual, jogo }: Props) {
  const atalhos = evento
    ? TELAS.filter((t) => t.chave !== 'cartelas' || modoValido(evento.modo) === 'celular').map((t) => ({
        ...t,
        href: `/eventos/${evento.slug}/${t.chave}`,
        aqui: atual === t.chave,
      }))
    : jogo
      ? CHAVES_JOGOS.map((chave) => ({ chave, href: `/jogos/${chave}`, rotulo: JOGOS[chave].nome, icone: JOGOS[chave].icone, aqui: jogo === chave }))
      : [];
  return (
    <header className="no-vermelho bg-azul text-white">
      <div className="fita h-1.5" />
      <div className="conteudo flex h-9.5 items-center gap-4 text-sm">
        <Marca altura={20} />
        {evento && <p className="min-w-0 truncate font-extrabold">{evento.nome}</p>}
        {atalhos.length > 0 && (
          <nav className="flex flex-none gap-0.5" aria-label={evento ? 'Telas do evento' : 'Jogos'}>
            {atalhos.map((t) => (
              <Link
                key={t.chave}
                href={t.href}
                aria-current={t.aqui ? 'page' : undefined}
                title={t.rotulo}
                className={`flex items-center gap-1.5 rounded-[7px] px-2 py-1 font-bold ${
                  t.aqui ? 'bg-white text-azul' : 'text-white/85 hover:bg-white/15 hover:text-white'
                }`}
              >
                <Icone nome={t.icone} className="size-4" />
                <span className="max-md:sr-only">{t.rotulo}</span>
              </Link>
            ))}
          </nav>
        )}
        <div className="ml-auto flex flex-none items-center gap-3">
          {process.env.DB_LOCAL && (
            <span title="Rodando neste computador, sem internet. O que acontecer aqui fica só nele." className="rounded-[6px] bg-ouro px-2 py-0.5 font-extrabold text-tinta">
              Off-line
            </span>
          )}
          <span className="font-semibold text-white/85 max-sm:hidden">{usuario}</span>
          {/* No celular, dentro de um evento, os atalhos das telas já ocupam a barra. */}
          <BotaoVolume className={evento ? 'max-sm:hidden' : ''} />
          <BotaoSair className="rounded-[7px] px-2 py-1 hover:bg-white/15" />
        </div>
      </div>
    </header>
  );
}
