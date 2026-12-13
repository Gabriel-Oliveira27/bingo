import { Abertura } from '@/components/abertura';
import { Cabecalho } from '@/components/cabecalho';
import { padroesValidos } from '@/domain/bingo';
import { listarEventos } from '@/server/eventos';
import { exigirUsuario } from '@/server/sessao';
import { TelaInicio } from './tela-inicio';

export const dynamic = 'force-dynamic';

export default async function Inicio() {
  const usuario = await exigirUsuario();
  const eventos = await listarEventos();

  return (
    <>
      <Abertura quando="login" />
      <Cabecalho usuario={usuario.nome} />
      <TelaInicio
        eventos={eventos.map((e) => ({
          slug: e.slug,
          nome: e.nome,
          rodada: e.rodada,
          modo: e.modo,
          etapa: e.etapa,
          fechado: e.fechado,
          totalBolas: e.totalBolas,
          padroes: padroesValidos(e.padroes),
          cartelas: e.cartelas,
          bolas: e.bolas,
        }))}
      />
    </>
  );
}
