import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Marca } from '@/components/marca';
import { JOGOS } from '@/domain/catalogo';
import { destinoSeguro } from '@/domain/destino';
import { jogosDoConvidado, NOME_SITE } from '@/domain/site';
import { usuarioAtual } from '@/server/sessao';
import { ajustesDoSite } from '@/server/site';
import { FormEntrar } from './form-entrar';

export const metadata: Metadata = { title: 'Entrar' };

export default async function PaginaEntrar({ searchParams }: { searchParams: Promise<{ volta?: string }> }) {
  const u = await usuarioAtual();
  const { volta } = await searchParams;
  const destino = destinoSeguro(volta);
  if (u) redirect(u.trocarSenha ? '/trocar-senha' : destino);
  const abertos = jogosDoConvidado(await ajustesDoSite()).map((c) => JOGOS[c].nome);

  return (
    <main className="no-vermelho relative grid min-h-dvh place-items-center bg-azul px-5 py-10 text-white">
      <div className="fita absolute inset-x-0 top-0" />
      <div className="w-full max-w-sm">
        <div className="mb-7 flex justify-center">
          <Marca altura={66} link={false} forma="bloco" />
        </div>
        <div className="no-claro rounded-[24px] bg-white p-7 text-tinta">
          <h1 className="sr-only">Entrar na {NOME_SITE}</h1>
          <FormEntrar destino={destino} />
        </div>
        {abertos.length > 0 && (
          <div className="mt-5 text-center">
            <Link href="/convidado" className="botao botao-vidro w-full">
              Jogar como convidado
            </Link>
            <p className="mt-2 text-sm text-white/85">{new Intl.ListFormat('pt-BR').format(abertos)}, sem precisar de usuário.</p>
          </div>
        )}
      </div>
    </main>
  );
}
