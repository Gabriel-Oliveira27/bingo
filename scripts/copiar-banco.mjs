// Copia o banco inteiro da internet (PLAY_DB) para o PostgreSQL deste computador. É chamado pelo offline/preparar.sh.
//
// Lê pela mesma via do aplicativo, numa transação só de leitura: nada muda no banco de origem. Tudo é montado num
// banco novo e conferido tabela por tabela; só então ele toma o lugar do "bingo". O que estava aqui antes não é apagado:
// fica guardado com a data no nome (bingo_antes_AAAAMMDD_HHMMSS), porque pode ter uma festa que rodou off-line.
import 'dotenv/config';
import { neon } from '@neondatabase/serverless';
import pg from 'pg';
import { ehNeon, opcoesPg } from '../src/server/db/conexao.mjs';
import { conexaoInternet, conexaoLocal } from './banco.mjs';

const destino = new URL(conexaoLocal());
const BANCO = destino.pathname.slice(1);
const urlDo = (banco) => Object.assign(new URL(destino), { pathname: `/${banco}` }).href;

// Com o bingo aberto neste computador, nada é trocado. O servidor mantém uma conexão enquanto está ligado.
const admin = new pg.Client({ connectionString: urlDo('postgres') });
await admin.connect();
async function exigirFechado() {
  const { rows } = await admin.query('select count(*)::int as n from pg_stat_activity where datname = $1', [BANCO]);
  if (rows[0].n === 0) return;
  console.error('O bingo off-line está aberto neste computador. Feche (Ctrl+C na janela dele) e rode de novo.');
  process.exit(1);
}
await exigirFechado();
if (process.argv.includes('--so-conferir')) {
  await admin.end();
  process.exit(0);
}

let origem;
try {
  origem = conexaoInternet();
} catch {
  console.error('Falta o endereço do banco da internet: defina PLAY_DB no arquivo .env.');
  process.exit(1);
}
const q = (nome) => `"${String(nome).replaceAll('"', '""')}"`;
const texto = (v) => `'${String(v).replaceAll("'", "''")}'`;
const nomeDe = (o) => `${q(o.esquema)}.${q(o.nome)}`;

// Só o esquema public e os do bingo (bingo_v1, a primeira versão). Os do sistema, os de extensões e os do Supabase
// (auth, storage…) ficam de fora.
const DO_USUARIO = `(n.nspname = 'public' or n.nspname like 'bingo%')
  and not exists (select 1 from pg_depend x where x.classid = 'pg_namespace'::regclass and x.objid = n.oid and x.deptype = 'e')`;

/** Roda as consultas numa transação só de leitura e devolve as linhas de cada uma. */
async function abrirOrigem(url) {
  if (ehNeon(url)) {
    const sql = neon(url);
    const ler = (consultas) =>
      sql.transaction(
        consultas.map((c) => sql.query(c)),
        { isolationLevel: 'RepeatableRead', readOnly: true },
      );
    return { ler, fechar: async () => {} };
  }
  const cliente = new pg.Client(opcoesPg(url));
  await cliente.connect();
  const ler = async (consultas) => {
    await cliente.query('begin isolation level repeatable read read only');
    try {
      const resultados = [];
      for (const c of consultas) resultados.push((await cliente.query(c)).rows);
      await cliente.query('commit');
      return resultados;
    } catch (e) {
      await cliente.query('rollback').catch(() => {});
      throw e;
    }
  };
  return { ler, fechar: () => cliente.end() };
}
const { ler, fechar: fecharOrigem } = await abrirOrigem(origem);

/* ───────────── 1. Estrutura ───────────── */

console.log('Lendo a estrutura do banco da internet…');
const [esquemas, enums, tabelas, colunas, sequencias, restricoes, indices, outros] = await ler([
  `select n.nspname as nome from pg_namespace n where ${DO_USUARIO} order by 1`,
  `select n.nspname as esquema, t.typname as nome, json_agg(e.enumlabel order by e.enumsortorder) as valores
     from pg_type t join pg_namespace n on n.oid = t.typnamespace join pg_enum e on e.enumtypid = t.oid
    where ${DO_USUARIO} group by 1, 2`,
  `select c.oid::text as id, n.nspname as esquema, c.relname as nome
     from pg_class c join pg_namespace n on n.oid = c.relnamespace where c.relkind = 'r' and ${DO_USUARIO} order by 2, 3`,
  `select a.attrelid::text as tabela, a.attname as nome, format_type(a.atttypid, a.atttypmod) as tipo, a.attnotnull as obrigatoria,
          a.attidentity::text as identidade, a.attgenerated::text as gerada, pg_get_expr(d.adbin, d.adrelid) as padrao
     from pg_attribute a join pg_class c on c.oid = a.attrelid join pg_namespace n on n.oid = c.relnamespace
     left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
    where c.relkind = 'r' and a.attnum > 0 and not a.attisdropped and ${DO_USUARIO} order by a.attrelid, a.attnum`,
  `select n.nspname as esquema, c.relname as nome, format_type(s.seqtypid, null) as tipo, s.seqstart::text as inicio,
          s.seqincrement::text as passo, s.seqmin::text as minimo, s.seqmax::text as maximo, s.seqcycle as ciclo,
          pg_sequence_last_value(c.oid)::text as valor, d.deptype::text as laco, d.refobjid::text as tabela, a.attname as coluna
     from pg_sequence s join pg_class c on c.oid = s.seqrelid join pg_namespace n on n.oid = c.relnamespace
     left join pg_depend d on d.classid = 'pg_class'::regclass and d.objid = c.oid and d.deptype in ('a', 'i') and d.refobjsubid > 0
     left join pg_attribute a on a.attrelid = d.refobjid and a.attnum = d.refobjsubid
    where ${DO_USUARIO}`,
  `select r.conrelid::text as tabela, r.conname as nome, r.contype::text as tipo, pg_get_constraintdef(r.oid) as definicao
     from pg_constraint r join pg_class c on c.oid = r.conrelid join pg_namespace n on n.oid = c.relnamespace
    where c.relkind = 'r' and r.contype in ('p', 'u', 'c', 'x', 'f') and ${DO_USUARIO}
    order by position(r.contype::text in 'pucxf'), r.conname`,
  `select pg_get_indexdef(i.indexrelid) as definicao
     from pg_index i join pg_class c on c.oid = i.indrelid join pg_namespace n on n.oid = c.relnamespace
    where c.relkind = 'r' and not exists (select 1 from pg_constraint r where r.conindid = i.indexrelid and r.contype in ('p', 'u', 'x'))
      and ${DO_USUARIO}`,
  `select (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace where c.relkind in ('v', 'm', 'p', 'f') and ${DO_USUARIO})
        + (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where ${DO_USUARIO}
            and not exists (select 1 from pg_event_trigger e where e.evtfoid = p.oid))
        + (select count(*) from pg_trigger t join pg_class c on c.oid = t.tgrelid join pg_namespace n on n.oid = c.relnamespace
            where not t.tgisinternal and ${DO_USUARIO}) as quantos`,
]);

const colunasDe = new Map(tabelas.map((t) => [t.id, colunas.filter((c) => c.tabela === t.id)]));

/* ───────────── 2. Linhas ───────────── */

console.log(`Copiando ${tabelas.length} tabelas…`);
// A soma de verificação sai junto com as linhas, no mesmo instante do banco.
const RESUMO = `count(*)::int as linhas, md5(coalesce(string_agg(t::text, E'\\n' order by t::text collate "C"), '')) as soma`;
const linhas = tabelas.length
  ? await ler(tabelas.map((t) => `select coalesce(json_agg(t), '[]')::text as dados, ${RESUMO} from ${nomeDe(t)} t`))
  : [];
await fecharOrigem();

/* ───────────── 3. Banco novo ───────────── */

const NOVO = `${BANCO}_novo`;
await admin.query(`drop database if exists ${q(NOVO)}`);
await admin.query(`create database ${q(NOVO)}`);

const aqui = new pg.Client({ connectionString: urlDo(NOVO) });
await aqui.connect();
try {
  await aqui.query(`set timezone = 'UTC'`);
  await aqui.query('begin');
  for (const e of esquemas) await aqui.query(`create schema if not exists ${q(e.nome)}`);
  for (const e of enums) await aqui.query(`create type ${nomeDe(e)} as enum (${e.valores.map(texto).join(', ')})`);

  const opcoes = (s) =>
    `start with ${s.inicio} increment by ${s.passo} minvalue ${s.minimo} maxvalue ${s.maximo} ${s.ciclo ? 'cycle' : 'no cycle'}`;
  const daIdentidade = (t, c) => sequencias.find((s) => s.laco === 'i' && s.tabela === t.id && s.coluna === c.nome);
  for (const s of sequencias) if (s.laco !== 'i') await aqui.query(`create sequence ${nomeDe(s)} as ${s.tipo} ${opcoes(s)}`);

  for (const t of tabelas) {
    const partes = colunasDe.get(t.id).map((c) => {
      let d = `${q(c.nome)} ${c.tipo}`;
      if (c.gerada === 's') d += ` generated always as (${c.padrao}) stored`;
      else if (c.gerada === 'v') d += ` generated always as (${c.padrao}) virtual`;
      else if (c.identidade) {
        const s = daIdentidade(t, c);
        d += ` generated ${c.identidade === 'a' ? 'always' : 'by default'} as identity (sequence name ${nomeDe(s)} ${opcoes(s)})`;
      } else if (c.padrao) d += ` default ${c.padrao}`;
      return c.obrigatoria ? `${d} not null` : d;
    });
    await aqui.query(`create table ${nomeDe(t)} (${partes.join(', ')})`);
  }

  for (const [i, t] of tabelas.entries()) {
    const cols = colunasDe.get(t.id).filter((c) => !c.gerada).map((c) => q(c.nome)).join(', ');
    if (linhas[i][0].linhas > 0)
      await aqui.query(
        `insert into ${nomeDe(t)} (${cols}) overriding system value select ${cols} from json_populate_recordset(null::${nomeDe(t)}, $1::json)`,
        [linhas[i][0].dados],
      );
  }

  // Chaves e índices depois das linhas: a ordem das tabelas deixa de importar.
  for (const r of restricoes) {
    const t = tabelas.find((x) => x.id === r.tabela);
    await aqui.query(`alter table ${nomeDe(t)} add constraint ${q(r.nome)} ${r.definicao}`);
  }
  for (const i of indices) await aqui.query(i.definicao);
  for (const s of sequencias) {
    if (s.valor !== null) await aqui.query('select setval($1::regclass, $2::bigint)', [nomeDe(s), s.valor]);
    if (s.laco === 'a') {
      const t = tabelas.find((x) => x.id === s.tabela);
      await aqui.query(`alter sequence ${nomeDe(s)} owned by ${nomeDe(t)}.${q(s.coluna)}`);
    }
  }

  let total = 0;
  for (const [i, t] of tabelas.entries()) {
    const { rows } = await aqui.query(`select ${RESUMO} from ${nomeDe(t)} t`);
    const la = linhas[i][0];
    if (rows[0].linhas !== la.linhas || rows[0].soma !== la.soma) throw new Error(`A tabela ${nomeDe(t)} não ficou igual à original.`);
    total += la.linhas;
    console.log(`  ${`${t.esquema}.${t.nome}`.padEnd(34)} ${String(la.linhas).padStart(6)} linhas, iguais`);
  }
  await aqui.query('commit');
  console.log(`Conferido: ${total} linhas em ${tabelas.length} tabelas.`);
} catch (e) {
  await aqui.query('rollback').catch(() => {});
  await aqui.end();
  await admin.query(`drop database if exists ${q(NOVO)}`);
  await admin.end();
  console.error(`A cópia não foi concluída e o banco deste computador ficou como estava. Motivo: ${e.message}`);
  process.exit(1);
}
await aqui.end();

/* ───────────── 4. Troca ───────────── */

await exigirFechado();
const existe = await admin.query('select 1 from pg_database where datname = $1', [BANCO]);
if (existe.rowCount) {
  const agora = new Date(Date.now() - new Date().getTimezoneOffset() * 60_000).toISOString();
  const guardado = `${BANCO}_antes_${agora.slice(0, 10).replaceAll('-', '')}_${agora.slice(11, 19).replaceAll(':', '')}`;
  await admin.query(`alter database ${q(BANCO)} rename to ${q(guardado)}`);
  console.log(`O banco que estava aqui antes foi guardado como "${guardado}".`);
}
await admin.query(`alter database ${q(NOVO)} rename to ${q(BANCO)}`);
await admin.end();
if (Number(outros[0].quantos) > 0)
  console.log('Aviso: o banco da internet tem visões, funções ou gatilhos, que esta cópia não traz. O bingo não usa nada disso.');
