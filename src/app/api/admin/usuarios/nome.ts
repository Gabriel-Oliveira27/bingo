/** O nome da pessoa sem espaços sobrando, ou null se não serve. */
export function nomeLimpo(x: unknown) {
  const nome = typeof x === 'string' ? x.trim().replace(/\s+/g, ' ') : '';
  return nome.length >= 2 && nome.length <= 60 ? nome : null;
}
