import type { Metadata } from 'next';
import Link from 'next/link';
import QRCode from 'qrcode';
import { Cabecalho } from '@/components/cabecalho';
import { Icone } from '@/components/icones';
import { modoValido } from '@/domain/jogo';
import { enderecoParaCelular } from '@/server/endereco';
import { carregarPaginaEvento } from '@/server/pagina-evento';
import { TelaCartelas } from './tela-cartelas';

export const metadata: Metadata = { title: 'Liberar cartelas' };
export const dynamic = 'force-dynamic';

export default async function PaginaCartelas({ params }: { params: Promise<{ slug: string }> }) {
  const { usuario, evento, site } = await carregarPaginaEvento(params);
  if (modoValido(evento.modo) === 'impressa')
    return (
      <>
        <Cabecalho site={site} usuario={usuario} evento={evento} />
        <main className="conteudo py-12">
          <h1 className="text-3xl font-extrabold text-azul">Este evento usa cartelas impressas</h1>
          <p className="mt-2 max-w-xl">Não há cartela para liberar no celular. Com as de papel entregues, é só abrir o telão.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={`/eventos/${evento.slug}/sorteio`} className="botao botao-vermelho">
              <Icone nome="globo" />
              Ir para o sorteio
            </Link>
            <Link href={`/eventos/${evento.slug}/configurar`} className="botao botao-claro">
              <Icone nome="ajustes" />
              Trocar o tipo de cartela
            </Link>
          </div>
        </main>
      </>
    );

  const endereco = await enderecoParaCelular(`/jogar/${evento.slug}`);
  const qr = await QRCode.toString(endereco, { type: 'svg', margin: 0, color: { dark: '#312783', light: '#ffffff' } });
  return (
    <>
      <Cabecalho site={site} usuario={usuario} evento={evento} atual="cartelas" />
      <TelaCartelas slug={evento.slug} nome={evento.nome} endereco={endereco} qrSvg={qr} abertaNoInicio={evento.inscricoesAbertas} />
    </>
  );
}
