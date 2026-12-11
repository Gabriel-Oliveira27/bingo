/**
 * Para onde voltar depois do login. Só aceita caminhos deste site: barra `//host`, `/\host`, caracteres de controle
 * (o navegador transforma `/<TAB>/host` em `//host`) e qualquer coisa que resolva para outra origem.
 */
export function destinoSeguro(volta: unknown): string {
  if (typeof volta !== 'string' || !volta.startsWith('/') || volta.startsWith('//')) return '/';
  if (/[\\\u0000-\u001f\u007f]/.test(volta)) return '/';
  try {
    const base = 'http://bingo.invalid';
    const u = new URL(volta, base);
    return u.origin === base ? u.pathname + u.search + u.hash : '/';
  } catch {
    return '/';
  }
}
