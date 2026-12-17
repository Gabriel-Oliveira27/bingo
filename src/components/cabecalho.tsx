import Link from 'next/link';
import { CHAVES_JOGOS, JOGOS, type ChaveJogo } from '@/domain/catalogo';
import { modoValido } from '@/domain/jogo';
import { podeComo, type Papel } from '@/domain/papeis';
import { jogosDoConvidado, type Site } from '@/domain/site';
import { BotaoSair } from './botao-sair';
import { Icone, type NomeIcone } from './icones';
import { Marca } from './marca';
import { Menu } from './menu';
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

const claro = (aqui: boolean) => (aqui ? 'bg-white text-azul' : 'text-white/85 hover:bg-white/15 hover:text-white');

/**
 * Barra fina do topo. Usa a mesma largura do conteúdo, para as bordas baterem em qualquer monitor. O que não cabe na
 * largura vai para um menu com nome, e nunca para uma fila de ícones soltos: os jogos num, a conta no outro. As telas de um
 * evento descem para uma segunda linha. Os ajustes do site vêm da página: se a barra os buscasse, chegaria ao navegador
 * num pedaço à parte, e de vez em quando o React se perde ao montar a página com ele (erro #418).
 */
export function Cabecalho({ site, usuario, evento, atual, jogo, administrando = false }: Props) {
  const organiza = usuario !== null && podeComo(usuario.papel, 'organizador');
  const inicio = usuario ? '/' : '/convidado';
  const jogos = usuario ? CHAVES_JOGOS.filter((c) => !site.desligados.includes(c)) : jogosDoConvidado(site);
  const outros: Atalho[] = jogo
    ? [
        ...(organiza ? [{ chave: 'bingo', href: '/bingo', rotulo: 'Bingo', icone: 'globo' as const, aqui: jogo === 'bingo' }] : []),
        ...jogos.map((chave) => ({ chave, href: `/jogos/${chave}`, rotulo: JOGOS[chave].nome, icone: JOGOS[chave].icone, aqui: jogo === chave })),
      ]
    : [];
  const telas: Atalho[] = evento
    ? TELAS.filter((t) => t.chave !== 'cartelas' || modoValido(evento.modo) === 'celular').map((t) => ({
        ...t,
        href: `/eventos/${evento.slug}/${t.chave}`,
        aqui: atual === t.chave,
      }))
    : [];
  const conta: Atalho[] = [
    { chave: 'inicio', href: inicio, rotulo: 'Jogos', icone: 'passatempos', aqui: atual === 'jogos' },
    ...(organiza && !jogo ? [{ chave: 'arquivo', href: '/arquivo', rotulo: 'Arquivo', icone: 'arquivo' as const, aqui: atual === 'arquivo' }] : []),
    ...(usuario?.papel === 'admin' ? [{ chave: 'admin', href: '/admin', rotulo: 'Administrar', icone: 'administrar' as const, aqui: administrando }] : []),
  ];
  // Dentro de um jogo ou evento a largura é dos atalhos dele: a conta fica sempre no menu.
  const contaAberta = !jogo && !evento;

  return (
    <header className="no-vermelho bg-azul text-white">
      <div className="fita h-1.5" />
      <div className="conteudo barra">
        <Marca altura={20} inicio={inicio} nomeCurto={!contaAberta} />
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
            {telas.map((t) => (
              <Link key={t.chave} href={t.href} aria-current={t.aqui ? 'page' : undefined} className={`barra-botao ${claro(t.aqui)}`}>
                <Icone nome={t.icone} className="size-4" />
                {t.rotulo}
              </Link>
            ))}
          </nav>
        )}
        {jogo && (
          <>
            <nav className="flex gap-0.5 max-2xl:hidden" aria-label="Jogos">
              {outros.map((t) => (
                <Link key={t.chave} href={t.href} aria-current={t.aqui ? 'page' : undefined} className={`barra-botao ${claro(t.aqui)}`}>
                  <Icone nome={t.icone} className="size-4" />
                  {t.rotulo}
                </Link>
              ))}
            </nav>
            <Menu className="2xl:hidden" lado="esquerda" icone={jogo === 'bingo' ? 'globo' : JOGOS[jogo].icone} rotulo={jogo === 'bingo' ? 'Bingo' : JOGOS[jogo].nome}>
              <Itens itens={outros} />
            </Menu>
          </>
        )}
        <div className="ml-auto flex flex-none items-center gap-0.5 sm:gap-2">
          {process.env.DB_LOCAL && (
            <span title="Rodando neste computador, sem internet. O que acontecer aqui fica só nele." className="rounded-[6px] bg-ouro px-1.5 py-0.5 font-extrabold text-tinta max-sm:text-xs max-[24rem]:hidden sm:px-2">
              Off-line
            </span>
          )}
          {contaAberta &&
            conta.map((t) => (
              <Link key={t.chave} href={t.href} aria-current={t.aqui ? 'page' : undefined} className={`barra-botao max-lg:hidden ${claro(t.aqui)}`}>
                <Icone nome={t.icone} className="size-4.5" />
                {t.rotulo}
              </Link>
            ))}
          {contaAberta && usuario && (
            <Link href="/trocar-senha?volta=/" title="Trocar minha senha" className={`barra-botao max-lg:hidden ${claro(false)}`}>
              {usuario.nome}
            </Link>
          )}
          <BotaoVolume />
          {usuario ? (
            <>
              {contaAberta && <BotaoSair className="barra-botao max-lg:hidden hover:bg-white/15" />}
              <Menu soIcone icone="menu" rotulo="Menu" className={contaAberta ? 'lg:hidden' : ''}>
                <Itens itens={conta} />
                <div className="mt-1.5 border-t-2 border-azul-claro pt-1.5">
                  <Link href="/trocar-senha?volta=/" className="menu-item">
                    <Icone nome="chave" className="size-5" />
                    <span className="min-w-0">
                      <span className="block truncate">{usuario.nome}</span>
                      <span className="block text-sm font-semibold text-tinta/75">Trocar minha senha</span>
                    </span>
                  </Link>
                  <BotaoSair className="menu-item w-full" />
                </div>
              </Menu>
            </>
          ) : (
            <Link href="/entrar" className="barra-botao hover:bg-white/15">
              Entrar
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

function Itens({ itens }: { itens: Atalho[] }) {
  return (
    <ul>
      {itens.map((t) => (
        <li key={t.chave}>
          <Link href={t.href} aria-current={t.aqui ? 'page' : undefined} className="menu-item">
            <Icone nome={t.icone} className="size-5" />
            {t.rotulo}
          </Link>
        </li>
      ))}
    </ul>
  );
}
