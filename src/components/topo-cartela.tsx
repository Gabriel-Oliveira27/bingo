/** O topo vermelho da cartela. O "de natal" do PDF só aparece no clima de Natal; no resto do ano fica só o "Bingo". */
export function TopoCartela({ className = '' }: { className?: string }) {
  return (
    <div className={`cartela-topo ${className}`} aria-hidden>
      <div className="cartela-titulo">Bingo</div>
      <div className="cartela-subtitulo so-natal">de natal</div>
    </div>
  );
}
