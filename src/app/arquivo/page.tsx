import type { Metadata } from 'next';
import { Cabecalho } from '@/components/cabecalho';
import { listarArquivo } from '@/server/arquivo';
import { exigirUsuario } from '@/server/sessao';
import { ajustesDoSite } from '@/server/site';
import { ListaEventos } from './lista-eventos';

export const metadata: Metadata = { title: 'Arquivo' };
export const dynamic = 'force-dynamic';

/** Os eventos que já existiram, inclusive os excluídos: para quem organiza, os seus; para quem administra, todos. */
export default async function PaginaArquivo() {
  const usuario = await exigirUsuario('organizador');
  const [eventos, site] = await Promise.all([listarArquivo(usuario), ajustesDoSite()]);
  const todos = usuario.papel === 'admin';
  return (
    <>
      <Cabecalho site={site} usuario={usuario} atual="arquivo" />
      <main className="conteudo pt-8 pb-16">
        <h1 className="text-3xl font-extrabold text-azul">Arquivo</h1>
        <p className="mt-1 max-w-2xl text-tinta/80">
          {todos ? 'Os jogos de todos os eventos' : 'Os jogos dos eventos que você criou'}, rodada por rodada: as bolas, as cartelas, o que cada pessoa
          marcou, quem ganhou e o diário do que aconteceu. Os eventos excluídos também ficam aqui.
        </p>
        {eventos.length === 0 ? (
          <p className="superficie mt-6 max-w-xl p-6">
            {todos ? 'Nenhum evento ainda. Assim que o primeiro for criado, ele aparece aqui.' : 'Você ainda não criou nenhum evento. Assim que criar o primeiro, ele aparece aqui.'}
          </p>
        ) : (
          <ListaEventos eventos={eventos} mostrarQuem={todos} />
        )}
      </main>
    </>
  );
}
