import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { auditar } from '@/server/auditoria';
import { db, schema } from '@/server/db';
import { contarTentativa } from '@/server/limites';
import { conferirSenha, gerarHashSenha, problemaNaSenha } from '@/server/senha';
import { abrirSessao, usuarioAtual } from '@/server/sessao';

export const dynamic = 'force-dynamic';

/** POST /api/trocar-senha { atual, nova }: vale para a senha provisória e para trocas depois. */
export async function POST(req: Request) {
  const sessao = await usuarioAtual();
  if (!sessao) return NextResponse.json({ erro: 'Entre com seu usuário para continuar.' }, { status: 401 });

  const corpo = (await req.json().catch(() => ({}))) as { atual?: unknown; nova?: unknown };
  const atual = typeof corpo.atual === 'string' ? corpo.atual : '';
  const nova = typeof corpo.nova === 'string' ? corpo.nova : '';

  const t = await contarTentativa(`troca:${sessao.id}`, 5 * 60 * 1000);
  if (t.contagem > 5) return NextResponse.json({ erro: 'Muitas tentativas. Espere alguns minutos.' }, { status: 429 });

  const [u] = await db.select().from(schema.usuarios).where(eq(schema.usuarios.id, sessao.id)).limit(1);
  if (!(await conferirSenha(atual, u.senhaHash)))
    return NextResponse.json({ erro: 'A senha atual não confere.' }, { status: 400 });
  if (atual === nova) return NextResponse.json({ erro: 'A senha nova precisa ser diferente da atual.' }, { status: 400 });
  const problema = problemaNaSenha(nova, u.usuario);
  if (problema) return NextResponse.json({ erro: problema }, { status: 400 });

  await db
    .update(schema.usuarios)
    .set({ senhaHash: await gerarHashSenha(nova), trocarSenha: false, senhaTrocadaEm: new Date() })
    .where(eq(schema.usuarios.id, u.id));
  // Derruba as outras sessões e abre uma nova neste aparelho.
  await db.delete(schema.sessoes).where(eq(schema.sessoes.usuarioId, u.id));
  await abrirSessao(u.id);
  await auditar(u, u.trocarSenha ? 'senha-criada' : 'senha-trocada');
  return NextResponse.json({ ok: true });
}
