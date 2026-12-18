import type { Metadata } from 'next';
import { listarArquivo } from '@/server/arquivo';
import { exigirUsuario } from '@/server/sessao';
import { SubAbasAuditoria, TopoAdmin } from '../admin/abas';
import { ListaEventos } from './lista-eventos';

export const metadata: Metadata = { title: 'Arquivo' };
export const dynamic = 'force-dynamic';

/**
 * Os eventos que já existiram, inclusive os excluídos: para quem organiza, os seus; para quem administra, todos, dentro da
 * aba "Arquivo e auditoria" da administração.
 */
export default async function PaginaArquivo() {
  const usuario = await exigirUsuario('organizador');
  const eventos = await listarArquivo(usuario);
  const todos = usuario.papel === 'admin';
  return (
    <>
      <main className="conteudo respiro entrar-tela">
        {todos && <TopoAdmin />}
        {todos && <SubAbasAuditoria />}
        {todos ? <h2 className="mt-6 text-xl font-extrabold text-azul">Arquivo dos bingos</h2> : <h1 className="text-3xl font-extrabold text-azul">Arquivo</h1>}
        <p className="mt-1 max-w-2xl text-tinta/80">{todos ? 'Todos os eventos' : 'Os eventos que você criou'}, inclusive os excluídos.</p>
        {eventos.length === 0 ? (
          <p className="superficie mt-6 max-w-xl p-6">
            {todos ? 'Nenhum evento ainda.' : 'Você ainda não criou nenhum evento.'}
          </p>
        ) : (
          <ListaEventos eventos={eventos} mostrarQuem={todos} />
        )}
      </main>
    </>
  );
}
