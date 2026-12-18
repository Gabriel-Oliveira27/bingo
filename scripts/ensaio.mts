// Ensaio do bingo: monta no banco DESTE computador um evento com jogadores de mentira e um caso pronto para ver no
// telão, sem abrir uma aba para cada jogador. Cada vez cria um evento novo, "Ensaio: …".
//   npm run bingo:ensaio                       a próxima bola, seja qual for, empata duas cartelas na linha
//   npm run bingo:ensaio -- empate-triplo      o mesmo, com três cartelas
//   npm run bingo:ensaio -- papel              cartelas impressas e 20 bolas: confira, libere um prêmio ou empate
//   npm run bingo:ensaio -- lotado 300         300 cartelas e nenhuma bola, para sortear e acompanhar a central
//   npm run bingo:ensaio -- limpar             apaga os eventos de ensaio
// Os jogadores de mentira marcam sozinhos (marcação automática). O celular de verdade também entra, pelo QR code.
// Nunca mexe no banco da internet: recusa qualquer endereço que não seja deste computador.
import { createHash, randomBytes } from 'node:crypto';
import pg from 'pg';
import { assinaturaCartela } from '../src/domain/bingo';
import { cartelasAoAcaso, cenarioDeEmpate, nomeDeMentira } from '../src/domain/ensaio';
import { gravarRegras, type Premio } from '../src/domain/premios';
import { conexaoLocal } from './banco.mjs';

const CENARIOS = {
  empate: 'Empate na linha',
  'empate-triplo': 'Empate triplo na linha',
  papel: 'Cartelas impressas',
  lotado: 'Evento lotado',
  limpar: '',
} as const;
type Cenario = keyof typeof CENARIOS;

const argumentos = process.argv.slice(2).filter((a) => a !== '--local');
const cenario = (argumentos.find((a) => a in CENARIOS) ?? 'empate') as Cenario;
const desconhecido = argumentos.find((a) => !(a in CENARIOS) && !/^\d+$/.test(a));
if (desconhecido) {
  console.error(`Não conheço "${desconhecido}". Cenários: ${Object.keys(CENARIOS).join(', ')}.`);
  process.exit(1);
}
const quantas = Math.min(2000, Math.max(1, Number(argumentos.find((a) => /^\d+$/.test(a))) || 300));

const url = conexaoLocal();
if (!['127.0.0.1', 'localhost', '[::1]'].includes(new URL(url).hostname)) {
  console.error('O ensaio só roda no banco deste computador, e o DB_LOCAL aponta para outro lugar.');
  process.exit(1);
}
const banco = new pg.Pool({ connectionString: url, max: 2 });
const q = async <T = Record<string, unknown>>(texto: string, valores: unknown[] = []) => (await banco.query(texto, valores)).rows as T[];

const PREMIOS: Premio[] = ['linha', 'coluna', 'cheia'];
const BRINDES = { linha: 'Caixa de bombom', coluna: 'Panela', z: 'Chocotone', cheia: 'Fogão' };

try {
  if (cenario === 'limpar') {
    const r = await q(`delete from bingo_eventos where nome like 'Ensaio: %' returning id`);
    console.log(r.length ? `${r.length === 1 ? '1 evento de ensaio apagado' : `${r.length} eventos de ensaio apagados`}.` : 'Não há evento de ensaio.');
  } else {
    await montar(cenario);
  }
} finally {
  await banco.end();
}

async function montar(qual: Exclude<Cenario, 'limpar'>) {
  const impressa = qual === 'papel';
  const premios: Premio[] = impressa ? ['linha', 'z', 'cheia'] : PREMIOS;
  let bolas: number[] = [];
  let cartelas: number[][] = [];
  let aviso = '';
  if (qual === 'empate' || qual === 'empate-triplo') {
    const juntas = qual === 'empate' ? 2 : 3;
    const c = cenarioDeEmpate({ juntas, premios });
    ({ bolas, cartelas } = c);
    aviso = `Sorteie uma bola: qualquer uma que sair empata ${juntas} cartelas na linha.`;
  } else if (qual === 'papel') {
    const todas = Array.from({ length: 50 }, (_, i) => i + 1);
    for (let i = todas.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [todas[i], todas[j]] = [todas[j], todas[i]];
    }
    bolas = todas.slice(0, 20);
    aviso = 'No telão, "Gritaram BINGO" abre a conferência. "Outra pessoa fechou na mesma bola" faz um empate.';
  } else {
    cartelas = cartelasAoAcaso(quantas);
    aviso = 'Sorteie no telão e acompanhe pela central.';
  }

  const [admin] = await q<{ id: number; nome: string }>(`select id, nome from bingo_usuarios where papel = 'admin' order by id limit 1`);
  const hora = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const nome = `Ensaio: ${CENARIOS[qual]} ${hora}`.slice(0, 60);
  const slug = `ensaio-${qual}-${randomBytes(5).toString('hex')}`;
  const regras = gravarRegras({ premios, brindes: BRINDES, repetir: 'pode' });

  const cliente = await banco.connect();
  try {
    await cliente.query('begin');
    const {
      rows: [evento],
    } = await cliente.query<{ id: number }>(
      `insert into bingo_eventos (slug, nome, modo, inscricoes_abertas, cartelas_emitidas, padroes, criado_por)
       values ($1, $2, $3, $4, $5, $6::jsonb, $7) returning id`,
      [slug, nome, impressa ? 'impressa' : 'celular', !impressa, cartelas.length, JSON.stringify(regras), admin?.id ?? null],
    );
    const registro = (tipo: string, em: Date, dados: object, extra: { cartelaId?: string; cartela?: number; nome?: string } = {}) =>
      cliente.query(
        `insert into bingo_registros (evento_id, rodada, tipo, em, usuario_id, usuario, cartela_id, cartela, nome, dados)
         values ($1, 1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb)`,
        [evento.id, tipo, em, extra.cartelaId ? null : (admin?.id ?? null), extra.cartelaId ? null : (admin?.nome ?? null), extra.cartelaId ?? null, extra.cartela ?? null, extra.nome ?? null, JSON.stringify(dados)],
      );
    // As cartelas foram pegas antes da primeira bola: valem para a rodada inteira.
    const antes = new Date(Date.now() - 30 * 60_000);
    await registro('evento-criado', antes, { nome });
    for (const [i, numeros] of cartelas.entries()) {
      const {
        rows: [c],
      } = await cliente.query<{ id: string }>(
        `insert into bingo_cartelas (evento_id, codigo, nome, numeros, assinatura, token_hash, automarcacao, criada_em)
         values ($1, $2, $3, $4::jsonb, $5, $6, true, $7) returning id`,
        [evento.id, i + 1, nomeDeMentira(i), JSON.stringify(numeros), assinaturaCartela(numeros), createHash('sha256').update(randomBytes(32)).digest('base64url'), antes],
      );
      await registro('cartela-entregue', antes, { numeros }, { cartelaId: c.id, cartela: i + 1, nome: nomeDeMentira(i) });
    }
    // As bolas, uma a cada 20 segundos, todas já no histórico.
    const inicio = Date.now() - (bolas.length + 1) * 20_000;
    for (const [i, numero] of bolas.entries()) {
      const em = new Date(inicio + i * 20_000);
      await cliente.query(
        `insert into bingo_sorteios (evento_id, rodada, numero, ordem, criado_em, liberada_em, automatico) values ($1, 1, $2, $3, $4, $5, false)`,
        [evento.id, numero, i + 1, em, new Date(em.getTime() + 5_000)],
      );
      await registro('bola', em, { numero, ordem: i + 1, automatico: false });
    }
    await cliente.query('commit');
  } catch (e) {
    await cliente.query('rollback');
    throw e;
  } finally {
    cliente.release();
  }

  const site = `http://localhost:${process.env.PORT ?? 3500}`;
  console.log(`"${nome}" pronto no banco deste computador: ${cartelas.length} cartelas, ${bolas.length} bolas.`);
  console.log(`  Telão:   ${site}/eventos/${slug}/sorteio`);
  console.log(`  Central: ${site}/eventos/${slug}/central`);
  if (!impressa) console.log(`  Celular: ${site}/jogar/${slug}`);
  console.log(aviso);
}
