import { TopoCartela } from './topo-cartela';

/**
 * O selo do bingo é o próprio topo da cartela do PDF, com as mesmas proporções, e não uma cópia redesenhada em cada
 * tela. Usado na abertura do telão e na entrada dos jogadores.
 */
export function SeloBingo({ largura, className = '' }: { largura: string; className?: string }) {
  return (
    <div className={`cartela ${className}`} style={{ width: largura }} role="img" aria-label="Bingo">
      <TopoCartela className="shadow-[0_24px_60px_-24px_rgb(0_0_0/0.55)]" />
    </div>
  );
}
