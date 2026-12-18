import type { Metadata } from 'next';
import Link from 'next/link';
import QRCode from 'qrcode';
import { Cabecalho } from '@/components/cabecalho';
import { JOGOS } from '@/domain/catalogo';
import { jogosDoConvidado } from '@/domain/site';
import { enderecoParaCelular } from '@/server/endereco';
import { estadoDaSala } from '@/server/salas';
import { usuarioOuConvidado } from '@/server/sessao';
import { ajustesDoSite } from '@/server/site';
import { JogadorDaVez } from '../../jogos/jogador-da-vez';
import { TelaSala } from './tela-sala';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ codigo: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  return { title: `Sala ${(await params).codigo.toUpperCase().slice(0, 5)}` };
}

/** Uma sala ao vivo. Aberta a qualquer um com o convite: quem não tem usuário só põe um nick. */
export default async function PaginaSala({ params }: Params) {
  const [usuario, site, sala] = await Promise.all([usuarioOuConvidado(), ajustesDoSite(), params.then((p) => estadoDaSala(p.codigo))]);
  if (!sala)
    return (
      <div className="pagina-jogo no-vermelho" data-rola>
        <Cabecalho site={site} usuario={usuario} />
        <main className="conteudo grid flex-1 place-content-center py-10 text-center">
          <h1 className="text-3xl leading-tight font-extrabold">Esta sala não existe mais</h1>
          <p className="mt-3 max-w-md">As salas duram um dia sem ninguém jogar. Confira as cinco letras do código ou peça um convite novo.</p>
          <p className="mt-7">
            <Link href={usuario ? '/' : '/convidado'} className="botao botao-branco">
              Ver os jogos
            </Link>
          </p>
        </main>
      </div>
    );

  const saida = usuario || jogosDoConvidado(site).includes(sala.jogo) ? `/jogos/${sala.jogo}` : '/convidado';
  const endereco = await enderecoParaCelular(`/sala/${sala.codigo}`);
  const qr = await QRCode.toString(endereco, { type: 'svg', margin: 0, color: { dark: '#312783', light: '#ffffff' } });
  return (
    <div className="pagina-jogo no-vermelho">
      <Cabecalho site={site} usuario={usuario} jogo={sala.jogo} />
      <JogadorDaVez jogador={usuario ? { id: usuario.id, nome: usuario.nome } : null} />
      <h1 className="sr-only">
        {JOGOS[sala.jogo].nome}, sala {sala.codigo}
      </h1>
      <TelaSala inicial={sala} nickSugerido={usuario?.nome.split(' ')[0] ?? ''} endereco={endereco} qrSvg={qr} saida={saida} />
    </div>
  );
}
