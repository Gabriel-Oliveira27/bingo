/**
 * O selo "Bingo / de natal" é o próprio topo da cartela do PDF, com as mesmas proporções, e não uma cópia redesenhada
 * em cada tela. Usado na abertura, nas entradas (operador e jogador) e no telão.
 */
export function SeloBingo({ largura, className = '' }: { largura: string; className?: string }) {
  return (
    <div className={`cartela ${className}`} style={{ width: largura }} role="img" aria-label="Bingo de Natal">
      <div className="cartela-topo shadow-[0_24px_60px_-24px_rgb(0_0_0/0.55)]" aria-hidden>
        <div className="cartela-titulo">Bingo</div>
        <div className="cartela-subtitulo">de natal</div>
      </div>
    </div>
  );
}
