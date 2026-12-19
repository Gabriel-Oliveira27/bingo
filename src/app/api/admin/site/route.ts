import { NextResponse } from 'next/server';
import { CHAVES_JOGOS, ehJogo } from '@/domain/catalogo';
import { ehItemVitrine, ehTema, ITENS_VITRINE, lerNomes, lerResumos, lerSelos, lerVitrine, NOME_TEMA, NOMES_PADRAO, SECOES, type Site } from '@/domain/site';
import { auditar } from '@/server/auditoria';
import { usuarioDaApi } from '@/server/sessao';
import { ajustesDoSite, mudarSite } from '@/server/site';

export const dynamic = 'force-dynamic';

const ehTextos = (x: unknown) => typeof x === 'object' && x !== null && !Array.isArray(x);

/**
 * PATCH /api/admin/site { tema?, desligados?, convidados?, vitrine?, selos?, nomes?, resumos? }: vale para todo mundo na
 * próxima página aberta. `nomes` e `resumos` vêm inteiros: o jogo que não está neles volta ao de sempre.
 */
export async function PATCH(req: Request) {
  const eu = await usuarioDaApi('admin');
  if (eu instanceof NextResponse) return eu;
  const corpo = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const mudanca: Partial<Site> = {};
  if ('tema' in corpo) {
    if (!ehTema(corpo.tema)) return NextResponse.json({ erro: 'Esse clima não existe.' }, { status: 400 });
    mudanca.tema = corpo.tema;
  }
  for (const qual of ['desligados', 'convidados'] as const) {
    if (!(qual in corpo)) continue;
    const jogos = corpo[qual];
    if (!Array.isArray(jogos) || !jogos.every(ehJogo)) return NextResponse.json({ erro: 'Esse jogo não existe.' }, { status: 400 });
    mudanca[qual] = [...new Set(jogos)];
  }
  if ('vitrine' in corpo) {
    const v = corpo.vitrine as Record<string, unknown> | null;
    const serve = typeof v === 'object' && v !== null && SECOES.every((s) => Array.isArray(v[s]) && (v[s] as unknown[]).every(ehItemVitrine));
    if (!serve) return NextResponse.json({ erro: 'Essa tela inicial não serve.' }, { status: 400 });
    mudanca.vitrine = lerVitrine(v);
  }
  if ('selos' in corpo) {
    if (typeof corpo.selos !== 'object' || corpo.selos === null) return NextResponse.json({ erro: 'Esses selos não servem.' }, { status: 400 });
    mudanca.selos = lerSelos(corpo.selos);
  }
  if ('nomes' in corpo) {
    if (!ehTextos(corpo.nomes)) return NextResponse.json({ erro: 'Esses nomes não servem.' }, { status: 400 });
    mudanca.nomes = lerNomes(corpo.nomes);
  }
  if ('resumos' in corpo) {
    if (!ehTextos(corpo.resumos)) return NextResponse.json({ erro: 'Esses resumos não servem.' }, { status: 400 });
    mudanca.resumos = lerResumos(corpo.resumos);
  }
  if (Object.keys(mudanca).length === 0) return NextResponse.json({ erro: 'Nada para mudar.' }, { status: 400 });
  const antes = mudanca.nomes || mudanca.resumos ? await ajustesDoSite() : null;
  await mudarSite(mudanca);
  if (mudanca.tema) await auditar(eu, 'clima', null, NOME_TEMA[mudanca.tema]);
  if (mudanca.vitrine || mudanca.selos) await auditar(eu, 'tela-inicial');
  if (mudanca.desligados || mudanca.convidados)
    await auditar(eu, 'jogos-ligados', null, mudanca.desligados ? 'para todos' : 'para convidados');
  // Na auditoria, o jogo vai com o nome de sempre: é por ele que se acha o jogo depois de outra troca.
  if (antes && mudanca.nomes)
    for (const item of ITENS_VITRINE) if (antes.nomes[item] !== mudanca.nomes[item]) await auditar(eu, 'jogo-renomeado', NOMES_PADRAO[item], mudanca.nomes[item] ?? '');
  if (antes && mudanca.resumos)
    for (const jogo of CHAVES_JOGOS) if (antes.resumos[jogo] !== mudanca.resumos[jogo]) await auditar(eu, 'jogo-resumo', NOMES_PADRAO[jogo]);
  return NextResponse.json({ ok: true });
}
