import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Cabecalho } from '@/components/cabecalho';
import { RodapeZenir } from '@/components/marca';
import { jogosDoConvidado } from '@/domain/site';
import { usuarioOuConvidado } from '@/server/sessao';
import { ajustesDoSite } from '@/server/site';
import { CartoesJogos } from '../cartoes-jogos';

export const metadata: Metadata = { title: 'Convidado' };
export const dynamic = 'force-dynamic';

/** O início de quem não tem usuário: só os jogos que a administração abriu. Nada de bingo aqui. */
export default async function PaginaConvidado() {
  const [usuario, site] = await Promise.all([usuarioOuConvidado(), ajustesDoSite()]);
  if (usuario) redirect('/');
  const jogos = jogosDoConvidado(site);
  if (jogos.length === 0) redirect('/entrar');

  return (
    <>
      <Cabecalho site={site} usuario={null} atual="jogos" />
      <main className="conteudo pagina">
        <h1 className="text-2xl font-extrabold text-azul">O que vamos jogar?</h1>
        <CartoesJogos jogos={jogos} className="mt-5" />
        <p className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
          <span className="max-w-xl">Você está como convidado. Os outros jogos pedem um usuário, criado por quem cuida do site.</span>
          <Link href="/entrar" className="botao botao-claro">
            Já tenho usuário
          </Link>
        </p>
        <RodapeZenir />
      </main>
    </>
  );
}
