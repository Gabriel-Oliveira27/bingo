import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { MolduraEntrada } from '@/components/moldura-entrada';
import { destinoSeguro } from '@/domain/destino';
import { usuarioAtual } from '@/server/sessao';
import { FormTrocarSenha } from './form-trocar-senha';

export const metadata: Metadata = { title: 'Crie sua senha' };

/**
 * O primeiro acesso de quem recebeu uma senha provisória: antes de entrar, escolhe a própria. Trocar a senha depois é no
 * perfil, dentro da central.
 */
export default async function PaginaTrocarSenha({ searchParams }: { searchParams: Promise<{ volta?: string }> }) {
  const u = await usuarioAtual();
  if (!u) redirect('/entrar');
  if (!u.trocarSenha) redirect('/perfil#senha');
  const destino = destinoSeguro((await searchParams).volta);
  const primeiro = u.nome.split(' ')[0];

  return (
    <MolduraEntrada titulo={`Olá, ${primeiro}!`} descricao="Você entrou com uma senha provisória. Escolha a sua para continuar: ela vale daqui em diante.">
      <FormTrocarSenha usuario={u.usuario} provisoria destino={destino} entrada />
    </MolduraEntrada>
  );
}
