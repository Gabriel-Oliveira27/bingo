import Link from 'next/link';
import type { Avatar } from '@/domain/avatares';
import { CHAVES_JOGOS, JOGOS, type ChaveJogo } from '@/domain/catalogo';
import { modoValido } from '@/domain/jogo';
import { podeComo, type Papel } from '@/domain/papeis';
import { jogosDoConvidado, type Site } from '@/domain/site';
import { BotaoSair } from './botao-sair';
import { Icone, type NomeIcone } from './icones';
import { Marca } from './marca';
import { Menu } from './menu';
import { MenuConta } from './menu-conta';
import { NavCentral, type TelaCentral } from './nav-central';
import { BotaoTelaCheia } from './tela-cheia';
import { BotaoVolume } from './volume';

type Tela = 'configurar' | 'cartelas' | 'sorteio' | 'central';

type Props = {
  site: Site;
  /** Nulo: convidado, que só vê os jogos abertos a ele. */
  usuario: { nome: string; papel: Papel; usuario?: string; avatar?: Avatar | null } | null;
  /** Evento aberto: mostra o nome e os atalhos entre as telas dele. */
  evento?: { slug: string; nome: string; modo: string };
  /** A tela do evento aberta. */
  atual?: Tela;
  /** Um jogo aberto, ou o bingo: a barra fina, com a troca de jogo num menu só. */
  jogo?: ChaveJogo | 'bingo';
};

const TELAS: { chave: Tela; rotulo: string; icone: NomeIcone }[] = [
  { chave: 'configurar', rotulo: 'Configurar', icone: 'ajustes' },
  { chave: 'cartelas', rotulo: 'Cartelas', icone: 'cartela' },
  { chave: 'sorteio', rotulo: 'Sorteador', icone: 'globo' },
  { chave: 'central', rotulo: 'Acompanhar', icone: 'central' },
];

const claro = (aqui: boolean) => (aqui ? 'bg-white text-azul' : 'text-white/85 hover:bg-white/15 hover:text-white');

type ItemJogo = { chave: string; href: string; rotulo: string; icone: NomeIcone; aqui: boolean };

/**
 * A barra do topo. Nas telas da central ela é alta, com a marca em bloco e as telas em pílulas (a de agora em amarelo, que
 * desliza quando a tela troca: a barra fica no layout e não se redesenha). Dentro de um jogo, de um evento ou do bingo ela
 * é fina, para sobrar tela: o jogo de agora abre um menu com os outros, em grupos, e as telas da central vão para o menu do
 * avatar. Nos jogos há ainda a tela cheia, que esconde a barra.
 * Os ajustes do site vêm da página ou do layout: se a barra os buscasse, chegaria ao navegador num pedaço à parte, e de vez
 * em quando o React se perde ao montar a página com ele (erro #418).
 */
export function Cabecalho({ site, usuario, evento, atual, jogo }: Props) {
  const organiza = usuario !== null && podeComo(usuario.papel, 'organizador');
  const admin = usuario?.papel === 'admin';
  const inicio = usuario ? '/' : '/convidado';
  const jogos = usuario ? CHAVES_JOGOS.filter((c) => !site.desligados.includes(c)) : jogosDoConvidado(site);
  const telasEvento = evento
    ? TELAS.filter((t) => t.chave !== 'cartelas' || modoValido(evento.modo) === 'celular').map((t) => ({
        ...t,
        href: `/eventos/${evento.slug}/${t.chave}`,
        aqui: atual === t.chave,
      }))
    : [];
  const central: TelaCentral[] = [
    { chave: 'inicio', href: inicio, rotulo: 'Jogos', icone: 'controle', prefixos: ['/', '/convidado'] },
    ...(usuario ? [{ chave: 'ranking', href: '/ranking', rotulo: 'Ranking', icone: 'trofeu' as const, prefixos: ['/ranking'] }] : []),
    // O arquivo de quem administra fica na administração; quem organiza chega a ele por aqui e pela página do bingo.
    ...(organiza && !admin ? [{ chave: 'arquivo', href: '/arquivo', rotulo: 'Arquivo', icone: 'arquivo' as const, prefixos: ['/arquivo'] }] : []),
    ...(admin ? [{ chave: 'admin', href: '/admin', rotulo: 'Administrar', icone: 'engrenagem' as const, prefixos: ['/admin', '/arquivo'] }] : []),
  ];
  // Fora de um jogo ou evento, a barra é a da central: alta, com as telas à mostra.
  const alta = !jogo && !evento;

  // Os jogos em grupos, no menu do jogo aberto.
  const item = (chave: ChaveJogo): ItemJogo => ({ chave, href: `/jogos/${chave}`, rotulo: JOGOS[chave].nome, icone: JOGOS[chave].icone, aqui: jogo === chave });
  const grupos: { titulo: string; itens: ItemJogo[] }[] = jogo
    ? [
        ...(organiza ? [{ titulo: 'Bingo', itens: [{ chave: 'bingo', href: '/bingo', rotulo: 'Bingo 3D', icone: 'globo' as const, aqui: jogo === 'bingo' }] }] : []),
        { titulo: 'Com a turma', itens: jogos.filter((c) => JOGOS[c].aoVivo).map(item) },
        { titulo: 'Sozinho', itens: jogos.filter((c) => !JOGOS[c].aoVivo).map(item) },
      ].filter((g) => g.itens.length > 0)
    : [];

  return (
    <header className={`no-vermelho bg-azul text-white ${jogo ? 'cabecalho-jogo' : ''}`}>
      <div className="fita h-1.5" />
      <div className={`conteudo barra ${alta ? 'barra-alta' : ''}`}>
        {alta ? <Marca altura={40} inicio={inicio} forma="bloco" /> : <Marca altura={20} inicio={inicio} nomeCurto />}
        {evento && (
          <p className="flex min-w-0 items-center gap-1 font-extrabold">
            <Link href="/bingo" className={`barra-botao ${claro(false)}`} title="Eventos">
              <Icone nome="esquerda" className="size-4" />
              <span className="max-sm:sr-only">Eventos</span>
            </Link>
            <span className="truncate">{evento.nome}</span>
          </p>
        )}
        {evento && (
          <nav className="barra-telas" aria-label="Telas do evento">
            {telasEvento.map((t) => (
              <Link key={t.chave} href={t.href} aria-current={t.aqui ? 'page' : undefined} className={`barra-botao ${claro(t.aqui)}`}>
                <Icone nome={t.icone} className="size-4" />
                {t.rotulo}
              </Link>
            ))}
          </nav>
        )}
        {jogo && (
          <Menu lado="esquerda" icone={jogo === 'bingo' ? 'globo' : JOGOS[jogo].icone} rotulo={jogo === 'bingo' ? 'Bingo 3D' : JOGOS[jogo].nome}>
            {grupos.map((g) => (
              <div key={g.titulo} className="border-azul-claro py-1 not-first:border-t-2">
                <p className="px-3 pt-1.5 pb-0.5 text-sm font-bold text-tinta/65">{g.titulo}</p>
                <ul>
                  {g.itens.map((t) => (
                    <li key={t.chave}>
                      <Link href={t.href} aria-current={t.aqui ? 'page' : undefined} className="menu-item">
                        <Icone nome={t.icone} className="size-5" />
                        {t.rotulo}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </Menu>
        )}
        <div className="ml-auto flex flex-none items-center gap-1 sm:gap-2">
          {process.env.DB_LOCAL && (
            <span title="Rodando neste computador, sem internet. O que acontecer aqui fica só nele." className="rounded-[6px] bg-ouro px-1.5 py-0.5 font-extrabold text-tinta max-sm:text-xs max-[24rem]:hidden sm:px-2">
              Off-line
            </span>
          )}
          {alta && <NavCentral telas={central} />}
          {alta && <span aria-hidden className="mx-1 h-7 w-0.5 rounded-full bg-white/25 max-lg:hidden" />}
          {jogo && jogo !== 'bingo' && <BotaoTelaCheia className="barra-botao hover:bg-white/15" />}
          <BotaoVolume />
          {usuario ? (
            <>
              <MenuConta
                conta={{ nome: usuario.nome, usuario: usuario.usuario ?? '', papel: usuario.papel, avatar: usuario.avatar ?? null }}
                itens={central}
                itensSempre={!alta}
                tamanho={alta ? 36 : 28}
              />
              <BotaoSair soIcone className="barra-botao hover:bg-white/15 max-sm:hidden" />
            </>
          ) : (
            <Link href="/entrar" className="barra-botao bg-white text-azul">
              Entrar
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
