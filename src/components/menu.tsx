'use client';

import { Icone, type NomeIcone } from './icones';
import { useAberto } from './use-aberto';

type Props = {
  icone: NomeIcone;
  /** O que o botão diz. Com `soIcone`, fica só para o leitor de tela. */
  rotulo: string;
  soIcone?: boolean;
  /** De que lado do botão o painel se alinha. */
  lado?: 'esquerda' | 'direita';
  className?: string;
  /** Os itens: links e botões com a classe `menu-item`. */
  children: React.ReactNode;
};

/** Um botão da barra do topo que abre uma lista: os jogos, ou a conta nas telas em que a barra não tem espaço. */
export function Menu({ icone, rotulo, soIcone = false, lado = 'direita', className = '', children }: Props) {
  const { aberto, setAberto, caixa, botao } = useAberto();
  return (
    <div ref={caixa} className={`relative min-w-0 ${className}`}>
      <button
        ref={botao}
        type="button"
        aria-expanded={aberto}
        aria-label={soIcone ? rotulo : undefined}
        title={soIcone ? rotulo : undefined}
        onClick={() => setAberto(!aberto)}
        className={`barra-botao max-w-full ${aberto || !soIcone ? 'bg-white text-azul' : 'hover:bg-white/15'}`}
      >
        <Icone nome={icone} className="size-4.5" />
        {!soIcone && (
          <>
            <span className="truncate">{rotulo}</span>
            <Icone nome="abaixo" className={`size-3.5 transition-transform ${aberto ? 'rotate-180' : ''}`} />
          </>
        )}
      </button>
      {aberto && (
        <div
          className={`no-claro surgir menu-painel ${lado === 'direita' ? 'right-0' : 'left-0'}`}
          // Escolheu: o painel não fica aberto por cima da tela nova.
          onClick={(e) => (e.target as HTMLElement).closest('a') && setAberto(false)}
        >
          {children}
        </div>
      )}
    </div>
  );
}
