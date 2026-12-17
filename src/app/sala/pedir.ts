import type { EstadoSala } from '@/server/salas';

/** Manda um pedido às rotas das salas. Devolve a sala nova ou uma frase para mostrar. */
export async function pedirSala(url: string, corpo: object): Promise<{ sala: EstadoSala } | { erro: string }> {
  try {
    const r = await fetch(url, { method: 'POST', body: JSON.stringify(corpo) });
    const dados = (await r.json().catch(() => ({}))) as EstadoSala & { erro?: string };
    return r.ok ? { sala: dados } : { erro: dados.erro ?? 'Não deu certo agora. Tente de novo.' };
  } catch {
    return { erro: 'Sem conexão com o servidor. Tente de novo.' };
  }
}
