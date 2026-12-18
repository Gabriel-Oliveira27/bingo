/*
 * As contas das conquistas e dos troféus do Jogo Pixel. O motor guarda as somas (estatísticas), as notas de cada fase e
 * as estrelas escondidas achadas; daqui sai quanto vale cada métrica, o nível de cada conquista e os troféus ganhos.
 */
import type { ChaveTrofeu, Conquista, Metrica } from './conteudo';

/** O que o motor soma partida a partida. O tempo de voo fica em segundos; a métrica é em minutos. */
export type Estatisticas = Partial<Record<Exclude<Metrica, 'minutosVoo' | DaNota> | 'segundosVoo', number>>;
type DaNota = 'capitulos' | 'estrelas' | 'perfeitas' | 'coletaveis';

export type Progresso = {
  stats: Estatisticas;
  /** As fases, na ordem da história. */
  fases: readonly { chave: string; coletaveis?: readonly unknown[] }[];
  /** A nota de cada fase vencida: quantas estrelas. */
  notas: Readonly<Record<string, { e: number } | undefined>>;
  /** As estrelas escondidas achadas em cada fase, um bit cada. */
  achadas: Readonly<Record<string, number | undefined>>;
};

export const contarBits = (n: number) => {
  let c = 0;
  for (let x = n >>> 0; x; x &= x - 1) c++;
  return c;
};

export const totalColetaveis = (fases: Progresso['fases']) => fases.reduce((n, f) => n + (f.coletaveis?.length ?? 0), 0);

export function valores({ stats, fases, notas, achadas }: Progresso): Record<Metrica, number> {
  const s = (m: keyof Estatisticas) => Math.max(0, Math.floor(stats[m] ?? 0));
  const vencidas = fases.filter((f) => notas[f.chave]);
  return {
    resgatados: s('resgatados'),
    pescados: s('pescados'),
    partidas: s('partidas'),
    vitorias: s('vitorias'),
    intactas: s('intactas'),
    semPerder: s('semPerder'),
    tornados: s('tornados'),
    cordaCheia: s('cordaCheia'),
    caixas: s('caixas'),
    minutosVoo: Math.floor(s('segundosVoo') / 60),
    missoes: s('missoes'),
    campanhas: s('campanhas'),
    arcadeRecorde: s('arcadeRecorde'),
    arcadeMapas: s('arcadeMapas'),
    capitulos: vencidas.length,
    estrelas: vencidas.reduce((n, f) => n + Math.min(3, notas[f.chave]!.e), 0),
    perfeitas: vencidas.filter((f) => notas[f.chave]!.e >= 3).length,
    // Só conta o que ainda existe no mapa: uma estrela tirada de uma fase não fica valendo.
    coletaveis: fases.reduce((n, f) => n + contarBits((achadas[f.chave] ?? 0) & ((1 << (f.coletaveis?.length ?? 0)) - 1)), 0),
  };
}

/** 0 sem nada; 1 bronze, 2 prata, 3 ouro. */
export function nivel(c: Conquista, valor: number): 0 | 1 | 2 | 3 {
  let n = 0;
  while (n < 3 && valor >= c.niveis[n]) n++;
  return n as 0 | 1 | 2 | 3;
}

export const NOME_NIVEL = ['', 'BRONZE', 'PRATA', 'OURO'] as const;

/** A descrição com o número do próximo nível (no ouro, o do ouro). */
export const descrever = (c: Conquista, valor: number) => c.descricao.replace('{n}', String(c.niveis[Math.min(2, nivel(c, valor))]));

export function trofeus(p: Progresso, conquistas: readonly Conquista[]): Set<ChaveTrofeu> {
  const v = valores(p);
  const n = p.fases.length;
  const total = totalColetaveis(p.fases);
  const ganhos = new Set<ChaveTrofeu>();
  if (n && v.capitulos >= n) ganhos.add('historia');
  if (n && v.estrelas >= 3 * n) ganhos.add('estrelas');
  if (total && v.coletaveis >= total) ganhos.add('coletaveis');
  if (v.campanhas >= 1) ganhos.add('campanha');
  if (v.arcadeMapas >= 6) ganhos.add('arcade');
  if (conquistas.length && conquistas.every((c) => nivel(c, v[c.metrica]) === 3)) ganhos.add('platina');
  return ganhos;
}

/** O que subiu de nível desde a última vez que o jogo olhou (`vistos`: o nível de cada conquista já avisado). */
export function novidades(p: Progresso, conquistas: readonly Conquista[], vistos: Readonly<Record<string, number>>, trofeusVistos: readonly string[]) {
  const v = valores(p);
  const subiram = conquistas.map((c) => ({ c, n: nivel(c, v[c.metrica]) })).filter(({ c, n }) => n > (vistos[c.chave] ?? 0));
  const novos = [...trofeus(p, conquistas)].filter((t) => !trofeusVistos.includes(t));
  return { subiram, novos };
}
