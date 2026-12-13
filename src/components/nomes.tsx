'use client';

import { useEffect, useState } from 'react';
import { Interruptor } from './interruptor';

const CHAVE = 'bingo:mostrar-nomes';

/**
 * Nomes das pessoas nas telas de operação: escondidos até alguém ligar. A escolha vale para esta aba do navegador,
 * então abrir o sistema de novo volta a esconder.
 */
export function useNomes() {
  const [mostrar, setMostrar] = useState(false);
  useEffect(() => {
    try {
      setMostrar(sessionStorage.getItem(CHAVE) === '1');
    } catch {}
  }, []);
  function mudar(v: boolean) {
    setMostrar(v);
    try {
      sessionStorage.setItem(CHAVE, v ? '1' : '0');
    } catch {}
  }
  return { mostrar, mudar, nomeDe: (j: { nome: string; codigo: number }) => (mostrar ? j.nome : `Cartela ${j.codigo}`) };
}

export function MostrarNomes({ mostrar, aoMudar }: { mostrar: boolean; aoMudar: (v: boolean) => void }) {
  return (
    <div className="flex items-center gap-3 text-sm font-bold text-azul">
      Mostrar nomes
      <Interruptor ligado={mostrar} aoMudar={aoMudar} rotulo="Mostrar nomes" />
    </div>
  );
}
