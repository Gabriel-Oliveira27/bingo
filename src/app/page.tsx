import { Abertura } from '@/components/abertura';
import { Cabecalho } from '@/components/cabecalho';
import { padroesValidos } from '@/domain/bingo';
import { listarEventos } from '@/server/eventos';
import { exigirUsuario } from '@/server/sessao';
import { ListaEventos } from './lista-eventos';

export const dynamic = 'force-dynamic';

export default async function Inicio() {
  const usuario = await exigirUsuario();
  const eventos = await listarEventos();

  return (
    <>
      <Abertura quando="login" />
      <Cabecalho usuario={usuario.nome} />
      <main className="mx-auto max-w-5xl px-4 pb-16 sm:px-6">
        <ListaEventos
          eventos={eventos.map((e) => ({ ...e, padroes: padroesValidos(e.padroes), criadoEm: e.criadoEm.toISOString() }))}
        />
      </main>
    </>
  );
}
