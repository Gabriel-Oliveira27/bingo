import type { Metadata } from 'next';
import { RodapeZenir } from '@/components/marca';
import { exigirUsuario } from '@/server/sessao';
import { FormTrocarSenha } from '@/app/trocar-senha/form-trocar-senha';
import { EscolhaAvatar } from './escolha-avatar';

export const metadata: Metadata = { title: 'Meu perfil' };
export const dynamic = 'force-dynamic';

/** A conta de quem está usando: o avatar, os dados e a troca de senha. */
export default async function PaginaPerfil() {
  const usuario = await exigirUsuario();
  return (
    <>
      <main className="conteudo pagina entrar-tela">
        <h1 className="text-3xl font-extrabold text-azul">Meu perfil</h1>
        <div className="mt-6 grid grid-cols-[minmax(0,1fr)] items-start gap-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(20rem,1fr)]">
          <EscolhaAvatar nome={usuario.nome} usuario={usuario.usuario} papel={usuario.papel} inicial={usuario.avatar} />
          <section id="senha" aria-labelledby="t-senha" className="scroll-mt-24 rounded-[24px] border-2 border-azul-claro p-6">
            <h2 id="t-senha" className="mb-4 text-xl font-extrabold text-azul">
              Trocar senha
            </h2>
            <FormTrocarSenha usuario={usuario.usuario} provisoria={false} />
          </section>
        </div>
        <RodapeZenir />
      </main>
    </>
  );
}
