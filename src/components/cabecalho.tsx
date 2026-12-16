import Link from 'next/link';
import { CHAVES_JOGOS, JOGOS, type ChaveJogo } from '@/domain/catalogo';
import { modoValido } from '@/domain/jogo';
import { podeComo, type Papel } from '@/domain/papeis';
import { jogosDoConvidado, type Site } from '@/domain/site';
import { BotaoSair } from './botao-sair';
import { Icone, type NomeIcone } from './icones';
import { Marca } from './marca';
import { BotaoVolume } from './volume';

type Tela = 'configurar' | 'cartelas' | 'sorteio' | 'central';

type Props = {
  site: Site;
  /** Nulo: convidado, que só vê os jogos abertos a ele. */
  usuario: { nome: string; papel: Papel } | null;
  /** Evento aberto: mostra o nome e os atalhos entre as telas dele. */
  evento?: { slug: string; nome: string; modo: string };
  atual?: Tela | 'jogos' | 'arquivo';
  /** Um jogo aberto, ou o bingo: os atalhos são os outros jogos. */
  jogo?: ChaveJogo | 'bingo';
  /** A própria administração está aberta. */
  administrando?: boolean;
};

const TELAS: { chave: Tela; rotulo: string; icone: NomeIcone }[] = [
  { chave: 'configurar', rotulo: 'Configurar', icone: 'ajustes' },
  { chave: 'cartelas', rotulo: 'Cartelas', icone: 'cartela' },
  { chave: 'sorteio', rotulo: 'Sorteador', icone: 'globo' },
  { chave: 'central', rotulo: 'Acompanhar', icone: 'central' },
];

type Atalho = { chave: string; href: string; rotulo: string; icone: NomeIcone; aqui: boolean };

/**
 * Barra fina do topo. Usa a mesma largura do conteúdo, para as bordas baterem em qualquer monitor. Os ajustes do site vêm
 * da página: se a barra os buscasse, chegaria ao navegador num pedaço à parte, e de vez em quando o React se perde ao
 * montar a página com ele (erro #418).
 */
export function Cabecalho({ site, usuario, evento, atual, jogo, administrando = false }: Props) {
  const organiza = usuario !== null && podeComo(usuario.papel, 'organizador');
  const jogos = usuario ? CHAVES_JOGOS.filter((c) => !site.desligados.includes(c)) : jogosDoConvidado(site);
  const inicio = usuario ? '/' : '/convidado';
  const atalhos: Atalho[] = evento
    ? TELAS.filter((t) => t.chave !== 'cartelas' || modoValido(evento.modo) === 'celular').map((t) => ({
        ...t,
        href: `/eventos/${evento.slug}/${t.chave}`,
        aqui: atual === t.chave,
      }))
    : jogo
      ? [
          ...(organiza ? [{ chave: 'bingo', href: '/bingo', rotulo: 'Bingo', icone: 'globo' as const, aqui: jogo === 'bingo' }] : []),
          ...jogos.map((chave) => ({
            chave,
            href: `/jogos/${chave}`,
            rotulo: JOGOS[chave].nome,
            icone: JOGOS[chave].icone,
            aqui: jogo === chave,
          })),
        ]
      : [];
  const botao = 'flex flex-none items-center gap-1.5 rounded-[7px] px-2 py-1 font-bold';
  return (
    <header className="no-vermelho bg-azul text-white">
      <div className="fita h-1.5" />
      <div className="conteudo flex h-9.5 items-center gap-1 text-sm sm:gap-4">
        <Marca altura={20} inicio={inicio} nomeCurto={atalhos.length > 0} />
        {evento && (
          <p className="flex min-w-0 items-center gap-1 font-extrabold">
            <Link href="/bingo" className={`${botao} text-white/85 hover:bg-white/15 hover:text-white max-sm:hidden`}>
              <Icone nome="esquerda" className="size-4" />
              Eventos
            </Link>
            <span className="truncate">{evento.nome}</span>
          </p>
        )}
        {atalhos.length > 0 && (
          <nav className="flex flex-none gap-0.5" aria-label={evento ? 'Telas do evento' : 'Jogos'}>
            {atalhos.map((t) => (
              <Link
                key={t.chave}
                href={t.href}
                aria-current={t.aqui ? 'page' : undefined}
                title={t.rotulo}
                className={`${botao} ${t.aqui ? 'bg-white text-azul' : 'text-white/85 hover:bg-white/15 hover:text-white'}`}
              >
                <Icone nome={t.icone} className="size-4" />
                <span className="max-xl:sr-only">{t.rotulo}</span>
              </Link>
            ))}
          </nav>
        )}
        <div className="ml-auto flex flex-none items-center gap-1 sm:gap-3">
          {/* No bingo, o arquivo fica ao lado da lista de eventos: é por lá também no celular, onde a barra não tem espaço. */}
          {organiza && !jogo && (
            <Link
              href="/arquivo"
              aria-current={atual === 'arquivo' ? 'page' : undefined}
              title="Arquivo"
              className={`${botao} max-md:hidden ${atual === 'arquivo' ? 'bg-white text-azul' : 'text-white/85 hover:bg-white/15 hover:text-white'}`}
            >
              <Icone nome="arquivo" className="size-4.5" />
              <span className={evento ? 'max-2xl:sr-only' : ''}>Arquivo</span>
            </Link>
          )}
          {/* Com um jogo aberto, os atalhos já são os jogos; no celular, quem leva ao início é a marca. */}
          {!jogo && (
            <Link
              href={inicio}
              aria-current={atual === 'jogos' ? 'page' : undefined}
              title="Jogos"
              className={`${botao} max-sm:hidden ${atual === 'jogos' ? 'bg-white text-azul' : 'text-white/85 hover:bg-white/15 hover:text-white'}`}
            >
              <Icone nome="passatempos" className="size-4.5" />
              <span className={evento ? 'max-2xl:sr-only' : ''}>Jogos</span>
            </Link>
          )}
          {process.env.DB_LOCAL && (
            <span title="Rodando neste computador, sem internet. O que acontecer aqui fica só nele." className="rounded-[6px] bg-ouro px-1.5 py-0.5 font-extrabold text-tinta sm:px-2">
              Off-line
            </span>
          )}
          {usuario ? (
            <Link href="/trocar-senha?volta=/" title="Trocar minha senha" className="rounded-[7px] px-2 py-1 font-semibold text-white/85 hover:bg-white/15 max-lg:hidden">
              {usuario.nome}
            </Link>
          ) : (
            <span className="px-2 py-1 font-semibold text-white/85 max-lg:hidden">Convidado</span>
          )}
          {usuario?.papel === 'admin' && (
            <Link
              href="/admin"
              aria-current={administrando ? 'page' : undefined}
              title="Administrar"
              // No celular, com um jogo ou evento aberto, a barra já está cheia: a administração fica no início.
              className={`${botao} ${administrando ? 'bg-white text-azul' : 'hover:bg-white/15'} ${atalhos.length > 0 ? 'max-sm:hidden' : ''}`}
            >
              <Icone nome="administrar" className="size-4" />
              {/* Com um evento aberto, o espaço é do nome dele. */}
              <span className={evento || jogo ? 'max-2xl:sr-only' : 'max-sm:sr-only'}>Administrar</span>
            </Link>
          )}
          {/* No celular, dentro de um evento, os atalhos das telas já ocupam a barra. */}
          <BotaoVolume className={evento ? 'max-sm:hidden' : ''} />
          {usuario ? (
            <BotaoSair className="rounded-[7px] px-1 py-1 hover:bg-white/15 sm:px-2" />
          ) : (
            <Link href="/entrar" className={`${botao} hover:bg-white/15`}>
              Entrar
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
