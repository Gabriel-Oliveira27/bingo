import { NextResponse } from 'next/server';
import { COMO_GANHOU } from '@/domain/desempate';
import { dia, hora } from '@/domain/horario';
import { NOME_PREMIO } from '@/domain/premios';
import { descrever, planilha, quemFez } from '@/domain/registros';
import { eventoDoArquivo, todasAsRodadas } from '@/server/arquivo';
import { todosOsRegistros } from '@/server/registros';
import { usuarioDaApi } from '@/server/sessao';

export const dynamic = 'force-dynamic';

/**
 * GET /api/arquivo/:id?formato=diario|ganhadores|tudo: baixa o arquivo do evento. `diario` e `ganhadores` são planilhas;
 * `tudo` é um JSON com as rodadas inteiras e o diário.
 */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await usuarioDaApi('organizador');
  if (u instanceof NextResponse) return u;
  const evento = await eventoDoArquivo((await params).id, u);
  if (!evento) return NextResponse.json({ erro: 'Evento não encontrado.' }, { status: 404 });
  const formato = new URL(req.url).searchParams.get('formato');

  const baixar = (conteudo: string, tipo: string, nome: string) =>
    new NextResponse(conteudo, {
      headers: { 'content-type': `${tipo}; charset=utf-8`, 'content-disposition': `attachment; filename="${nome}"`, 'cache-control': 'no-store' },
    });

  if (formato === 'diario') {
    const linhas = await todosOsRegistros(evento.id);
    return baixar(
      planilha(
        ['Dia', 'Hora', 'Rodada', 'Quem', 'Cartela', 'Nome na cartela', 'O que aconteceu'],
        linhas.map((r) => [dia(r.em), hora(r.em), r.rodada, quemFez(r), r.cartela, r.nome, descrever(r, evento.totalBolas)]),
      ),
      'text/csv',
      `diario-${evento.slug}.csv`,
    );
  }

  const rodadas = await todasAsRodadas(evento);
  if (formato === 'ganhadores') {
    const linhas = rodadas.flatMap(({ rodada, partida }) =>
      partida.premios.map((p) => {
        const bola = partida.bolas.find((b) => b.ordem === p.bola);
        const quando = bola && new Date(bola.em);
        return [
          rodada,
          NOME_PREMIO[p.premio],
          partida.regras.brindes[p.premio] ?? '',
          p.ganhador ? p.ganhador.nome || 'Sem nome' : p.bola === null ? 'Ninguém' : 'Empate não decidido',
          p.ganhador?.codigo ?? null,
          p.bola,
          quando ? `${dia(quando)} ${hora(quando)}` : '',
          p.empatados.map((e) => e.nome).join(', '),
          p.ganhador && p.jogo ? `Ganhou ${COMO_GANHOU[p.jogo]}` : '',
        ];
      }),
    );
    return baixar(
      planilha(['Rodada', 'Prêmio', 'O que ganhou', 'Quem ganhou', 'Cartela', 'Bola', 'Quando', 'Empatou com', 'Desempate'], linhas),
      'text/csv',
      `ganhadores-${evento.slug}.csv`,
    );
  }
  if (formato === 'tudo') {
    const { id, slug, nome, modo, totalBolas, rodada, encerrado, criadoEm, excluidoEm } = evento;
    const tudo = { evento: { id, slug, nome, modo, totalBolas, rodada, encerrado, criadoEm, excluidoEm }, rodadas, diario: await todosOsRegistros(evento.id) };
    return baixar(JSON.stringify(tudo, null, 2), 'application/json', `bingo-${evento.slug}.json`);
  }
  return NextResponse.json({ erro: 'Escolha o formato: diario, ganhadores ou tudo.' }, { status: 400 });
}
