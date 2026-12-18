import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Icone } from '@/components/icones';
import { RodapeZenir } from '@/components/marca';
import { jogosDoConvidado } from '@/domain/site';
import { usuarioOuConvidado } from '@/server/sessao';
import { ajustesDoSite } from '@/server/site';
import { Vitrine } from '@/app/vitrine';

export const metadata: Metadata = { title: 'Convidado' };
export const dynamic = 'force-dynamic';

/** O início de quem não tem usuário: só os jogos que a administração abriu, nas mesmas seções do início. Nada de bingo aqui. */
export default async function PaginaConvidado() {
  const [usuario, site] = await Promise.all([usuarioOuConvidado(), ajustesDoSite()]);
  if (usuario) redirect('/');
  const jogos = jogosDoConvidado(site);
  if (jogos.length === 0) redirect('/entrar');

  return (
    <>
      <main className="conteudo pagina entrar-tela">
        <h1 className="inicio-titulo">
          <Icone nome="controle" className="size-8 flex-none text-vermelho" />
          O que vamos jogar?
        </h1>
        <Vitrine site={site} mostra={(i) => i !== 'bingo' && jogos.includes(i)} />
        <p className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
          <span className="max-w-xl">Você está como convidado. Os outros jogos pedem um usuário.</span>
          <Link href="/entrar" className="botao botao-claro">
            Já tenho usuário
          </Link>
        </p>
        <RodapeZenir />
      </main>
    </>
  );
}
