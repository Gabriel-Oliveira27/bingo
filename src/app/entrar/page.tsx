import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Marca } from '@/components/marca';
import { SeloBingo } from '@/components/selo-bingo';
import { destinoSeguro } from '@/domain/destino';
import { usuarioAtual } from '@/server/sessao';
import { FormEntrar } from './form-entrar';

export const metadata: Metadata = { title: 'Entrar' };

export default async function PaginaEntrar({ searchParams }: { searchParams: Promise<{ volta?: string }> }) {
  const u = await usuarioAtual();
  const { volta } = await searchParams;
  const destino = destinoSeguro(volta);
  if (u) redirect(u.trocarSenha ? '/trocar-senha' : destino);

  return (
    <main className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      <section className="no-vermelho relative hidden flex-col justify-between overflow-hidden bg-azul p-10 text-white lg:flex">
        <div className="fita absolute inset-x-0 top-0" />
        <Marca altura={34} selo link={false} />
        <SeloBingo largura="min(34rem, 100%)" />
        <p className="max-w-sm text-white">
          Área de quem conduz o sorteio. Os jogadores entram pelo QR code, sem senha.
        </p>
      </section>

      <section className="flex flex-col">
        <div className="no-vermelho bg-azul lg:hidden">
          <div className="fita" />
          <div className="px-5 py-3">
            <Marca altura={26} selo link={false} />
          </div>
        </div>
        <div className="flex flex-1 items-center justify-center px-5 py-10">
          <div className="w-full max-w-sm">
            <h1 className="text-3xl font-extrabold text-azul">Entrar</h1>
            <p className="mt-1 text-tinta/70">Use o usuário que recebeu para operar o bingo.</p>
            <FormEntrar destino={destino} />
          </div>
        </div>
      </section>
    </main>
  );
}
