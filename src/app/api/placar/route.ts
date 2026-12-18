import { NextResponse } from 'next/server';
import { ehPartidaEnviada, type PartidaEnviada } from '@/domain/placar';
import { contarTentativa } from '@/server/limites';
import { gravarPartidas } from '@/server/placar';
import { usuarioDaApi } from '@/server/sessao';

export const dynamic = 'force-dynamic';

/** Quantas partidas cabem num pedido, e quantos pedidos cada pessoa faz em 10 minutos (jogando de verdade, sobra). */
const POR_PEDIDO = 200;
const PEDIDOS = 30;
const JANELA_MS = 10 * 60_000;

/** POST /api/placar { partidas }: as partidas que o navegador de quem entrou terminou e ainda não tinham subido. */
export async function POST(req: Request) {
  const eu = await usuarioDaApi('jogador');
  if (eu instanceof NextResponse) return eu;
  const corpo = (await req.json().catch(() => ({}))) as { partidas?: unknown };
  const lista = corpo.partidas;
  if (!Array.isArray(lista) || lista.length === 0 || lista.length > POR_PEDIDO)
    return NextResponse.json({ erro: `Mande de 1 a ${POR_PEDIDO} partidas.` }, { status: 400 });
  const { contagem, restanteMs } = await contarTentativa(`placar:${eu.id}`, JANELA_MS);
  if (contagem > PEDIDOS)
    return NextResponse.json(
      { erro: 'Partidas demais de uma vez. Elas sobem daqui a pouco.' },
      { status: 429, headers: { 'Retry-After': String(Math.ceil(restanteMs / 1000)) } },
    );
  const agora = Date.now();
  const validas = lista.filter((p): p is PartidaEnviada => ehPartidaEnviada(p, agora));
  const gravadas = await gravarPartidas(eu.id, validas);
  // As recusadas não melhoram mandando de novo: o navegador tira da fila todas as que mandou.
  return NextResponse.json({ ok: true, gravadas, recusadas: lista.length - validas.length });
}
