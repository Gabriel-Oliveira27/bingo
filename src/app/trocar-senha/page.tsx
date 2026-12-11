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
    <main className="min-h-dvh">
      <div className="no-vermelho bg-azul">
        <div className="fita" />
        <div className="mx-auto max-w-md px-5 py-3">
          <Marca altura={26} selo link={false} />
        </div>
      </div>
      <div className="mx-auto max-w-md px-5 py-10">
        <h1 className="text-3xl font-extrabold text-azul">{u.trocarSenha ? 'Crie sua senha' : 'Trocar senha'}</h1>
        <p className="mt-2 text-tinta/75">
          {u.trocarSenha
            ? `Olá, ${u.nome}. Você entrou com uma senha provisória; antes de continuar, escolha a sua.`
            : 'Digite a senha atual e a nova.'}
        </p>
        <FormTrocarSenha usuario={u.usuario} provisoria={u.trocarSenha} destino={destino} />
      </div>
    </main>
  );
}
