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
  /** Jogos abertos a quem não tem usuário. Vazio: ninguém entra como convidado. */
  convidados: ChaveJogo[];
};
export const SITE_PADRAO: Site = { tema: 'normal', desligados: [], convidados: ['campo-minado', 'paciencia'] };

/** O que o convidado pode jogar agora: um jogo desligado não aparece para ninguém. */
export const jogosDoConvidado = (site: Site) => site.convidados.filter((c) => !site.desligados.includes(c));

/** Confere um ajuste vindo do banco ou da tela. O que não serve é ignorado. */
export function lerSite(linhas: Partial<Record<keyof Site, unknown>>): Site {
  const jogos = (qual: 'desligados' | 'convidados') => {
    const lista = linhas[qual];
    return Array.isArray(lista) ? CHAVES_JOGOS.filter((c) => lista.includes(c)) : SITE_PADRAO[qual];
  };
  return { tema: ehTema(linhas.tema) ? linhas.tema : SITE_PADRAO.tema, desligados: jogos('desligados'), convidados: jogos('convidados') };
}
