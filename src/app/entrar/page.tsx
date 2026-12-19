import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AcessoConvidado, MolduraEntrada } from '@/components/moldura-entrada';
import { destinoSeguro } from '@/domain/destino';
import { jogosDoConvidado, NOME_SITE, nomeDe } from '@/domain/site';
import { usuarioAtual } from '@/server/sessao';
import { ajustesDoSite } from '@/server/site';
import { FormEntrar } from './form-entrar';

export const metadata: Metadata = { title: 'Entrar' };

export default async function PaginaEntrar({ searchParams }: { searchParams: Promise<{ volta?: string }> }) {
  const u = await usuarioAtual();
  const { volta } = await searchParams;
  const destino = destinoSeguro(volta);
  if (u) redirect(u.trocarSenha ? '/trocar-senha' : destino);
  // Os jogos abertos a quem não tem usuário (Administrar › Tela inicial). Sem nenhum, o acesso como convidado some.
  const site = await ajustesDoSite();
  const abertos = jogosDoConvidado(site).map((c) => nomeDe(site, c));

  return (
    <MolduraEntrada
      titulo={`Entrar no ${NOME_SITE}`}
      depois={abertos.length > 0 && <AcessoConvidado href="/convidado" jogos={abertos} />}
    >
      <FormEntrar destino={destino} />
    </MolduraEntrada>
  );
}
