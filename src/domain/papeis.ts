/** O que cada pessoa pode fazer na central. Cada papel pode tudo o que o anterior pode. */
export const PAPEIS = ['jogador', 'organizador', 'admin'] as const;
export type Papel = (typeof PAPEIS)[number];

export const NOME_PAPEL: Record<Papel, string> = { jogador: 'Jogador', organizador: 'Organizador', admin: 'Administrador' };
export const SOBRE_PAPEL: Record<Papel, string> = {
  jogador: 'Joga todos os jogos do ArcadeZ.',
  organizador: 'Joga, cria e conduz os bingos.',
  admin: 'Faz tudo, e cuida dos usuários e do site.',
};

export const ehPapel = (x: unknown): x is Papel => PAPEIS.some((p) => p === x);
/** O que veio do banco; um valor estranho vira o papel que menos pode. */
export const papelValido = (x: unknown): Papel => (ehPapel(x) ? x : 'jogador');
export const podeComo = (papel: Papel, minimo: Papel) => PAPEIS.indexOf(papel) >= PAPEIS.indexOf(minimo);

/** O arquivo de um evento (cartelas, marcações e diário) é de quem o criou. O administrador vê o de todos. */
export const podeAuditar = (u: { id: number; papel: Papel }, criadoPor: number | null) =>
  u.papel === 'admin' || (podeComo(u.papel, 'organizador') && criadoPor === u.id);

/** Nome de entrada: minúsculas, números, ponto, _ ou -. O mesmo formato de scripts/acesso.mjs. */
export const USUARIO_VALIDO = /^[a-z0-9._-]{3,32}$/;

/** Sugestão a partir do nome da pessoa: "Ana Lúcia Prado" vira "ana.prado". */
export function sugerirUsuario(nome: string) {
  const partes = nome
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  const juntos = partes.length > 1 ? `${partes[0]}.${partes[partes.length - 1]}` : (partes[0] ?? '');
  return juntos.slice(0, 32);
}
