/**
 * A auditoria: o que cada um fez no site. Cada linha tem quem, a ação, o alvo (o nome de quem ou do quê) e um detalhe
 * curto; a frase de cada ação sai daqui, para a lista da administração e a "última ação" de cada usuário. O servidor grava
 * (src/server/auditoria.ts); o banco guarda só a chave da ação, então mudar uma frase muda o passado também.
 */

export const ACOES = {
  entrou: { grupo: 'acessos', frase: () => 'entrou no site' },
  saiu: { grupo: 'acessos', frase: () => 'saiu do site' },
  'senha-criada': { grupo: 'acessos', frase: () => 'criou a própria senha no primeiro acesso' },
  'senha-trocada': { grupo: 'acessos', frase: () => 'trocou a própria senha' },
  avatar: { grupo: 'acessos', frase: () => 'trocou o avatar' },
  'convite-aceito': { grupo: 'convites', frase: (_: string, d: string) => (d ? `entrou pelo convite, como ${d}` : 'entrou pelo convite') },
  'convite-criado': { grupo: 'convites', frase: (a: string, d: string) => `convidou ${a}${d ? ` como ${d}` : ''}` },
  'convite-cancelado': { grupo: 'convites', frase: (a: string) => `cancelou o convite de ${a}` },
  'convite-renovado': { grupo: 'convites', frase: (a: string) => `gerou um link novo para ${a}` },
  'convite-excluido': { grupo: 'convites', frase: (a: string) => `excluiu o convite de ${a}` },
  'usuario-criado': { grupo: 'usuarios', frase: (a: string, d: string) => `criou o usuário de ${a}${d ? ` (${d})` : ''}` },
  'usuario-mudado': { grupo: 'usuarios', frase: (a: string, d: string) => `mudou ${a}${d ? `: ${d}` : ''}` },
  'usuario-desligado': { grupo: 'usuarios', frase: (a: string) => `desligou o acesso de ${a}` },
  'usuario-religado': { grupo: 'usuarios', frase: (a: string) => `ligou de novo o acesso de ${a}` },
  'senha-zerada': { grupo: 'usuarios', frase: (a: string) => `gerou uma senha provisória para ${a}` },
  'sessoes-encerradas': { grupo: 'usuarios', frase: (a: string) => `tirou ${a} dos aparelhos conectados` },
  'usuario-excluido': { grupo: 'usuarios', frase: (a: string) => `excluiu o usuário de ${a}` },
  'tela-inicial': { grupo: 'site', frase: () => 'mudou a tela inicial' },
  'jogos-ligados': { grupo: 'site', frase: (_: string, d: string) => `mudou os jogos no ar${d ? `: ${d}` : ''}` },
  'jogo-renomeado': { grupo: 'site', frase: (a: string, d: string) => (d ? `mudou o nome de ${a} para ${d}` : `voltou ${a} ao nome de sempre`) },
  'jogo-resumo': { grupo: 'site', frase: (a: string) => `mudou o resumo de ${a}` },
  clima: { grupo: 'site', frase: (_: string, d: string) => `mudou o clima do site${d ? ` para ${d}` : ''}` },
  'evento-criado': { grupo: 'bingo', frase: (a: string) => `criou o bingo ${a}` },
  'evento-excluido': { grupo: 'bingo', frase: (a: string) => `excluiu o bingo ${a}` },
} as const satisfies Record<string, { grupo: Grupo; frase: (alvo: string, detalhe: string) => string }>;

export type Acao = keyof typeof ACOES;
export const ehAcao = (x: unknown): x is Acao => typeof x === 'string' && Object.hasOwn(ACOES, x);

export const GRUPOS = ['acessos', 'convites', 'usuarios', 'site', 'bingo'] as const;
export type Grupo = (typeof GRUPOS)[number];
export const NOME_GRUPO: Record<Grupo, string> = {
  acessos: 'Acessos',
  convites: 'Convites',
  usuarios: 'Usuários',
  site: 'Site',
  bingo: 'Bingo',
};
export const ehGrupo = (x: unknown): x is Grupo => typeof x === 'string' && (GRUPOS as readonly string[]).includes(x);

/** As ações de um grupo, para filtrar no banco. */
export const acoesDo = (g: Grupo) => (Object.keys(ACOES) as Acao[]).filter((a) => ACOES[a].grupo === g);

/** "criou o convite de Ana Prado". Uma ação que não existe mais (de uma versão antiga) ainda vira uma frase. */
export function fraseDa(acao: string, alvo: string | null, detalhe: string | null) {
  return ehAcao(acao) ? ACOES[acao].frase(alvo ?? 'alguém', detalhe ?? '') : acao.replace(/-/g, ' ');
}

/** Por quanto tempo a auditoria é guardada. */
export const GUARDA_DIAS = 365;

/* ─────────────── On-line ─────────────── */

/** Usou o site há menos disso: está on-line. O "visto" é gravado de minuto em minuto. */
export const ONLINE_MS = 5 * 60 * 1000;
/** De quanto em quanto tempo o "visto" é gravado. */
export const VISTO_A_CADA_MS = 60 * 1000;

export type Presenca = 'online' | 'hoje' | 'semana' | 'antes' | 'nunca';

/** Em que pé está a pessoa, pela última vez que usou o site (ou, sem isso, pelo último login). */
export function presencaDe(visto: string | Date | null, agora: Date): Presenca {
  if (!visto) return 'nunca';
  const ms = agora.getTime() - new Date(visto).getTime();
  if (ms < ONLINE_MS) return 'online';
  if (ms < 24 * 3600 * 1000) return 'hoje';
  if (ms < 7 * 24 * 3600 * 1000) return 'semana';
  return 'antes';
}

export const NOME_PRESENCA: Record<Presenca, string> = {
  online: 'On-line agora',
  hoje: 'Usou hoje',
  semana: 'Nesta semana',
  antes: 'Há mais de uma semana',
  nunca: 'Nunca entrou',
};

/** Se já passou tempo bastante para gravar o "visto" de novo. */
export const gravarVisto = (visto: Date | null, agora: Date) => !visto || agora.getTime() - visto.getTime() >= VISTO_A_CADA_MS;
