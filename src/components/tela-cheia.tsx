'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icone } from './icones';

/** Liga e desliga o modo tela cheia: a marca em <html> esconde a barra do topo (ver .cabecalho-jogo em globals.css). */
function marcar(ligado: boolean) {
  if (ligado) document.documentElement.dataset.telaCheia = '';
  else delete document.documentElement.dataset.telaCheia;
}

/**
 * Tela cheia dentro de um jogo: a barra do topo some e o jogo ocupa a janela. Onde o navegador deixa (computador, Android),
 * a janela também vira tela cheia de verdade, e o Esc sai. No iPhone, que não deixa, só a barra some. Para voltar, o botão
 * pequeno no canto. Sair do jogo desliga tudo.
 */
export function BotaoTelaCheia({ className = '' }: { className?: string }) {
  const [cheia, setCheia] = useState(false);

  useEffect(() => {
    // O Esc (ou o gesto do sistema) tirou o navegador da tela cheia: a barra volta junto.
    const mudou = () => {
      if (!document.fullscreenElement) {
        marcar(false);
        setCheia(false);
      }
    };
    document.addEventListener('fullscreenchange', mudou);
    return () => {
      document.removeEventListener('fullscreenchange', mudou);
      marcar(false);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
  }, []);

  const entrar = () => {
    marcar(true);
    setCheia(true);
    document.documentElement.requestFullscreen?.().catch(() => {});
  };
  const sair = () => {
    marcar(false);
    setCheia(false);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  };

  return (
    <>
      <button type="button" onClick={entrar} title="Tela cheia" aria-label="Tela cheia" className={className}>
        <Icone nome="telaCheia" className="size-5" />
      </button>
      {cheia &&
        createPortal(
          <button type="button" onClick={sair} className="sair-tela-cheia surgir" aria-label="Sair da tela cheia" title="Sair da tela cheia">
            <Icone nome="fechar" className="size-5" />
          </button>,
          document.body,
        )}
    </>
  );
}
