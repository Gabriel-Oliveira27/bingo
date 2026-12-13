import { Cabecalho } from '@/components/cabecalho';
import { exigirUsuario } from '@/server/sessao';
import type { ChaveJogo } from './catalogo';

/** A página de um jogo de passar o tempo: o mesmo login e a mesma barra do topo do resto do sistema. */
export async function PaginaJogo({ jogo, children }: { jogo: ChaveJogo; children: React.ReactNode }) {
  const usuario = await exigirUsuario();
  return (
    <div className="pagina-jogo no-vermelho">
      <Cabecalho usuario={usuario.nome} jogo={jogo} />
      {children}
    </div>
  );
}
