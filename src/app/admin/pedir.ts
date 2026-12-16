/** Chama uma rota da administração. O que deu errado vira um Error com o texto certo para mostrar. */
export async function pedir<T = unknown>(url: string, method: 'POST' | 'PATCH' | 'DELETE', corpo?: object): Promise<T> {
  let r: Response;
  try {
    r = await fetch(url, { method, body: corpo && JSON.stringify(corpo) });
  } catch {
    throw new Error('Sem conexão com o servidor. Nada foi mudado.');
  }
  const dados = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(dados.erro ?? 'Não deu certo. Tente de novo.');
  return dados as T;
}

export const textoDoErro = (e: unknown) => (e instanceof Error ? e.message : 'Não deu certo. Tente de novo.');
