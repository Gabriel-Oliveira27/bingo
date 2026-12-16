import { CHAVES_JOGOS, type ChaveJogo } from './catalogo';

/** O nome do site. Aparece nas abas do navegador, na marca e nos avisos. */
export const NOME_SITE = 'Central de Jogos';

/**
 * O clima do site. No 'natal' a fita vira papel de presente, o topo da cartela ganha o "de natal", as aberturas ficam
 * penduradas como enfeites e o BINGO toca "Jingle Bells". Os jogos de passar o tempo não mudam.
 */
export const TEMAS = ['normal', 'natal'] as const;
export type Tema = (typeof TEMAS)[number];
export const ehTema = (x: unknown): x is Tema => TEMAS.some((t) => t === x);

/** O que o administrador ajusta no site. */
export type Site = {
  tema: Tema;
  /** Jogos que não aparecem na central. */
  desligados: ChaveJogo[];
};
export const SITE_PADRAO: Site = { tema: 'normal', desligados: [] };

/** Confere um ajuste vindo do banco ou da tela. O que não serve é ignorado. */
export function lerSite(linhas: Partial<Record<keyof Site, unknown>>): Site {
  return {
    tema: ehTema(linhas.tema) ? linhas.tema : SITE_PADRAO.tema,
    desligados: Array.isArray(linhas.desligados) ? CHAVES_JOGOS.filter((c) => (linhas.desligados as unknown[]).includes(c)) : SITE_PADRAO.desligados,
  };
}
