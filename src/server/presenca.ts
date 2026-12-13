import 'server-only';

/**
 * Quando cada cartela foi consultada pela última vez pelo celular do jogador (a tela dele consulta a cada 2 s enquanto
 * está aberta). Fica só na memória: é informação de agora, não vale uma gravação no banco a cada consulta.
 */
const guardado = globalThis as typeof globalThis & { __bingoPresenca?: Map<string, number> };
const visto = (guardado.__bingoPresenca ??= new Map());

/** Sem consulta há mais que isto, o celular conta como fechado (tela apagada, outra aba, fora do Wi-Fi). */
export const PRESENTE_MS = 12_000;
const UM_DIA = 24 * 60 * 60 * 1000;

export function marcarPresenca(cartelaId: string) {
  visto.set(cartelaId, Date.now());
  if (visto.size > 5000) for (const [id, t] of visto) if (t < Date.now() - UM_DIA) visto.delete(id);
}

export function estaPresente(cartelaId: string) {
  return (visto.get(cartelaId) ?? 0) > Date.now() - PRESENTE_MS;
}
