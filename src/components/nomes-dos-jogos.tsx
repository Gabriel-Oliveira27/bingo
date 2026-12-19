'use client';

import { createContext, use } from 'react';
import type { ChaveJogo } from '@/domain/catalogo';
import { NOMES_PADRAO, type ItemVitrine, type Nomes } from '@/domain/site';
import { Titulo, TituloPixel, TituloTexto, type NomeTitulo } from './titulo';

/**
 * Os nomes que quem administra deu aos jogos (Administrar › Jogos), para as telas que rodam no navegador. O layout de cima
 * põe; quem não está debaixo dele vê os de sempre.
 */
const NomesTrocados = createContext<Nomes>({});

export function NomesDosJogos({ nomes, children }: { nomes: Nomes; children: React.ReactNode }) {
  return <NomesTrocados value={nomes}>{children}</NomesTrocados>;
}

/** O nome de cada jogo, trocado ou o de sempre. */
export function useNomes() {
  const nomes = use(NomesTrocados);
  return (item: ItemVitrine) => nomes[item] ?? NOMES_PADRAO[item];
}

/** Só o nome, para pôr no meio de uma tela feita no servidor. */
export function NomeDoJogo({ item }: { item: ItemVitrine }) {
  return useNomes()(item);
}

/** O título do jogo na letra do logotipo; com outro nome, em texto, porque a letra só existe nos desenhos prontos. */
export function TituloJogo({ jogo, altura, className = '' }: { jogo: ChaveJogo; altura: string; className?: string }) {
  const trocado = use(NomesTrocados)[jogo];
  if (trocado) return <TituloTexto texto={trocado} altura={altura} className={className} />;
  if (jogo === 'jogo-pixel') return <TituloPixel altura={`calc(${altura} * 0.7)`} className={className} />;
  return <Titulo nome={jogo as NomeTitulo} altura={altura} className={className} />;
}
