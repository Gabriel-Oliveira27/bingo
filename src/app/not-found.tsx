import type { Metadata } from 'next';
import Link from 'next/link';
import { Marca } from '@/components/marca';

export const metadata: Metadata = { title: 'Página não encontrada' };

export default function NaoEncontrada() {
  return (
    <main className="no-vermelho relative grid min-h-dvh place-items-center bg-azul px-5 py-10 text-center text-white">
      <div className="fita absolute inset-x-0 top-0" />
      <div className="max-w-md">
        <div className="mb-8 flex justify-center">
          <Marca altura={56} link={false} forma="bloco" />
        </div>
        <h1 className="text-3xl leading-tight font-extrabold">Esta página não existe</h1>
        <p className="mt-3 font-medium">
          O evento pode ter sido excluído ou o endereço veio incompleto. Se você veio pegar a cartela, escaneie o QR code de novo.
        </p>
        <Link href="/" className="botao botao-branco mt-8">
          Ir para o início
        </Link>
      </div>
    </main>
  );
}
