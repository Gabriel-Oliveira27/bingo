import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Marca } from '@/components/marca';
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
    <main className="no-vermelho relative grid min-h-dvh place-items-center bg-azul px-5 py-10">
      <div className="fita absolute inset-x-0 top-0" />
      <div className="w-full max-w-sm">
        <div className="mb-7 flex justify-center">
          <Marca altura={58} link={false} />
        </div>
        <div className="no-claro rounded-[24px] bg-white p-7">
          <h1 className="sr-only">Entrar no Bingo de Natal</h1>
          <FormEntrar destino={destino} />
        </div>
      </div>
    </main>
  );
}
