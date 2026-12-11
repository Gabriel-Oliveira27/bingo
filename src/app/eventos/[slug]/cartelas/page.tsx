import type { Metadata } from 'next';
import QRCode from 'qrcode';
import { Cabecalho } from '@/components/cabecalho';
import { enderecoParaCelular } from '@/server/endereco';
import { carregarPaginaEvento } from '@/server/pagina-evento';
import { TelaCartelas } from './tela-cartelas';

export const metadata: Metadata = { title: 'Liberar cartelas' };
export const dynamic = 'force-dynamic';

export default async function PaginaCartelas({ params }: { params: Promise<{ slug: string }> }) {
  const { usuario, evento } = await carregarPaginaEvento(params);
  const endereco = await enderecoParaCelular(`/jogar/${evento.slug}`);
  const qr = await QRCode.toString(endereco, { type: 'svg', margin: 0, color: { dark: '#312783', light: '#ffffff' } });
  return (
    <>
      <Cabecalho usuario={usuario.nome} evento={evento} atual="cartelas" />
      <TelaCartelas slug={evento.slug} nome={evento.nome} endereco={endereco} qrSvg={qr} />
    </>
  );
}
