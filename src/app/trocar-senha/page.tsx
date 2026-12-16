import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Marca } from '@/components/marca';
import { destinoSeguro } from '@/domain/destino';
import { usuarioAtual } from '@/server/sessao';
import { FormTrocarSenha } from './form-trocar-senha';

export const metadata: Metadata = { title: 'Trocar senha' };

export default async function PaginaTrocarSenha({ searchParams }: { searchParams: Promise<{ volta?: string }> }) {
  const u = await usuarioAtual();
  if (!u) redirect('/entrar');
  const { volta } = await searchParams;
  const destino = destinoSeguro(volta);

  return (
    <main className="no-vermelho relative grid min-h-dvh place-items-center bg-azul px-5 py-10 text-white">
      <div className="fita absolute inset-x-0 top-0" />
      <div className="w-full max-w-sm">
        <div className="mb-7 flex justify-center">
          <Marca altura={66} link={false} forma="bloco" />
        </div>
        <div className="no-claro rounded-[24px] bg-white p-7 text-tinta">
          <h1 className="text-2xl font-extrabold text-azul">{u.trocarSenha ? 'Crie sua senha' : 'Trocar senha'}</h1>
          <p className="mt-1.5 mb-5 text-sm text-tinta/80">
            {u.trocarSenha ? 'Você entrou com uma senha provisória. Escolha a sua para continuar.' : 'Digite a senha atual e a nova.'}
          </p>
          <FormTrocarSenha usuario={u.usuario} provisoria={u.trocarSenha} destino={destino} />
        </div>
      </div>
    </main>
  );
}
