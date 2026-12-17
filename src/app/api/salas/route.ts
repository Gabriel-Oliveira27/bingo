import { NextResponse } from 'next/server';
import { ehJogoDeSala } from '@/domain/sala';
import { jogosDoConvidado } from '@/domain/site';
import { abrirSala } from '@/server/salas';
import { usuarioAtual } from '@/server/sessao';
import { ajustesDoSite } from '@/server/site';

export const dynamic = 'force-dynamic';

/**
 * POST /api/salas { jogo, opcoes, nick, computador? }: abre uma sala. Abrir é de quem tem usuário, ou de convidado quando a
 * administração abriu o jogo a eles; entrar pelo convite é de qualquer um.
 */
export async function POST(req: Request) {
  const { jogo, opcoes, nick, computador } = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  if (!ehJogoDeSala(jogo)) return NextResponse.json({ erro: 'Esse jogo não existe.' }, { status: 400 });
  const [usuario, site] = await Promise.all([usuarioAtual(), ajustesDoSite()]);
  if (site.desligados.includes(jogo)) return NextResponse.json({ erro: 'Este jogo está desligado.' }, { status: 403 });
  if (!usuario && !jogosDoConvidado(site).includes(jogo)) return NextResponse.json({ erro: 'Entre com seu usuário para abrir uma sala.' }, { status: 401 });
  const r = await abrirSala(jogo, opcoes, nick, computador === true);
  return r.ok ? NextResponse.json(r.sala) : NextResponse.json({ erro: r.erro }, { status: r.status });
}
