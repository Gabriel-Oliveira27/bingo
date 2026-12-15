import type { Metadata } from 'next';
import { Cabecalho } from '@/components/cabecalho';
import { exigirUsuario } from '@/server/sessao';
import { Passatempos } from './passatempos';

export const metadata: Metadata = { title: 'Passatempos' };
export const dynamic = 'force-dynamic';

export default async function PaginaPassatempos() {
  const usuario = await exigirUsuario();
  return (
    <div className="no-vermelho min-h-dvh bg-azul text-white">
      <Cabecalho usuario={usuario.nome} atual="passatempos" />
      <main className="conteudo pt-8 pb-16">
        <h1 className="text-3xl font-extrabold">Passatempos</h1>
        <p className="mt-1 mb-7 text-white/90">Para jogar enquanto o bingo não começa.</p>
        <Passatempos />
      </main>
    </div>
  );
}
