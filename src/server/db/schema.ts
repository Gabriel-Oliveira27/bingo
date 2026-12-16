import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import type { RegrasGravadas } from '@/domain/premios';

/* ─────────────── Acessos ─────────────── */

/** Quem entra na central. Para jogar bingo não precisa de usuário: a cartela fica presa ao celular por um cookie. */
export const usuarios = pgTable('bingo_usuarios', {
  id: serial('id').primaryKey(),
  usuario: text('usuario').notNull().unique(),
  nome: text('nome').notNull(),
  /** scrypt$sal$hash (ver src/server/senha.ts). */
  senhaHash: text('senha_hash').notNull(),
  /** O que pode fazer: 'admin', 'organizador' ou 'jogador' (ver PAPEIS em src/domain/papeis.ts). */
  papel: text('papel').notNull().default('organizador'),
  /** Desligado não entra, mas o nome e os eventos dele continuam. */
  ativo: boolean('ativo').notNull().default(true),
  /** Senha provisória: o próximo acesso exige trocar. */
  trocarSenha: boolean('trocar_senha').notNull().default(true),
  criadoEm: timestamp('criado_em', { withTimezone: true }).notNull().defaultNow(),
  senhaTrocadaEm: timestamp('senha_trocada_em', { withTimezone: true }),
  ultimoAcesso: timestamp('ultimo_acesso', { withTimezone: true }),
});

export const sessoes = pgTable('bingo_sessoes', {
  /** SHA-256 do token do cookie (o token em si nunca vai para o banco). */
  id: text('id').primaryKey(),
  usuarioId: integer('usuario_id')
    .notNull()
    .references(() => usuarios.id, { onDelete: 'cascade' }),
  criadaEm: timestamp('criada_em', { withTimezone: true }).notNull().defaultNow(),
  expiraEm: timestamp('expira_em', { withTimezone: true }).notNull(),
});

/** Contadores de limite de tentativas (login, marcação). Uma linha por chave, com janela de tempo. */
export const limites = pgTable('bingo_limites', {
  chave: text('chave').primaryKey(),
  contagem: integer('contagem').notNull(),
  reiniciaEm: timestamp('reinicia_em', { withTimezone: true }).notNull(),
});

/** Ajustes do site inteiro, um por linha: 'tema' e 'desligados' (ver src/domain/site.ts). Sem a linha, vale o padrão. */
export const ajustes = pgTable('bingo_ajustes', {
  chave: text('chave').primaryKey(),
  valor: jsonb('valor').notNull(),
  mudadoEm: timestamp('mudado_em', { withTimezone: true }).notNull().defaultNow(),
});

/* ─────────────── Bingo ─────────────── */

/** Um evento é um bingo de um setor (ex.: "Bingo da T.I"). Cartelas, rodadas e configurações ficam presas a ele. */
export const eventos = pgTable('bingo_eventos', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  nome: text('nome').notNull(),
  rodada: integer('rodada').notNull().default(1),
  encerrado: boolean('encerrado').notNull().default(false),
  /** 'celular': cartelas pelo QR code. 'impressa': cartelas de papel, o sistema só sorteia (ver MODOS em domain). */
  modo: text('modo').notNull().default('celular'),
  /** Se novas cartelas podem ser pegas pelo QR code. Começa fechada: abrir é o "iniciar distribuição". */
  inscricoesAbertas: boolean('inscricoes_abertas').notNull().default(false),
  /** Quantas cartelas já foram entregues; dá o número de cada uma (Cartela 1, 2, 3…), mesmo que alguma seja removida. */
  cartelasEmitidas: integer('cartelas_emitidas').notNull().default(0),
  /** 50 a 100, de 5 em 5. Só muda enquanto não há cartelas. */
  totalBolas: integer('total_bolas').notNull().default(50),
  /** O que dá prêmio e o que se ganha (ver lerRegras em src/domain/premios.ts). */
  padroes: jsonb('padroes').$type<RegrasGravadas>().notNull().default(['cheia']),
  narrar: boolean('narrar').notNull().default(false),
  /** Quanto tempo o globo gira antes de mostrar a bola. */
  tempoGiroMs: integer('tempo_giro_ms').notNull().default(3000),
  /** 'calma' | 'normal' | 'rapida': rotação do globo durante o giro. */
  velocidadeGiro: text('velocidade_giro').notNull().default('normal'),
  /** Depois de mostrada, quanto tempo até a bola ir para o histórico (e aparecer para os jogadores). */
  tempoHistoricoMs: integer('tempo_historico_ms').notNull().default(1500),
  autoAtivo: boolean('auto_ativo').notNull().default(false),
  autoIntervaloS: integer('auto_intervalo_s').notNull().default(60),
  /** Teclas do telão (KeyboardEvent.code): sortear uma bola e ligar ou pausar o automático. */
  teclaSortear: text('tecla_sortear').notNull().default('Space'),
  teclaAuto: text('tecla_auto').notNull().default('KeyA'),
  revisaoAtiva: boolean('revisao_ativa').notNull().default(true),
  /** Quantas pessoas sem marcar disparam a sugestão de revisão. */
  limiteRevisao: integer('limite_revisao').notNull().default(3),
  /** 'revisao' enquanto o telão mostra a revisão; sorteio fica bloqueado. */
  pausa: text('pausa'),
  /** Quantas revisões já houve na rodada. Da segunda em diante, os celulares oferecem a marcação automática. */
  revisoes: integer('revisoes').notNull().default(0),
  criadoPor: integer('criado_por').references(() => usuarios.id, { onDelete: 'set null' }),
  criadoEm: timestamp('criado_em', { withTimezone: true }).notNull().defaultNow(),
  /** Primeira vez que alguém abriu uma tela do evento. Enquanto nulo, ele aparece como "Novo". */
  acessadoEm: timestamp('acessado_em', { withTimezone: true }),
});

export const cartelas = pgTable(
  'bingo_cartelas',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    eventoId: integer('evento_id')
      .notNull()
      .references(() => eventos.id, { onDelete: 'cascade' }),
    /** Número da cartela no evento (Cartela 1, 2, 3…): identifica a pessoa na central sem mostrar o nome. */
    codigo: integer('codigo').notNull().default(0),
    nome: text('nome').notNull(),
    /** 25 números em ordem de linha; o centro (índice 12) é 0, o espaço livre da Zenir. */
    numeros: jsonb('numeros').$type<number[]>().notNull(),
    /** Só números já sorteados e liberados (o servidor recusa o resto). Valem para `rodadaMarcada`. */
    marcados: jsonb('marcados').$type<number[]>().notNull().default([]),
    rodadaMarcada: integer('rodada_marcada').notNull().default(1),
    /** Ligada pela pessoa: todo número dela que sai conta como marcado, e `marcados` fica de lado (ver marcacoesDa). */
    automarcacao: boolean('automarcacao').notNull().default(false),
    /** Sobe a cada marcação: o celular descarta respostas mais velhas do que a última que já aplicou. */
    marcacoesVersao: integer('marcacoes_versao').notNull().default(0),
    /** Identificador aleatório do pedido, gerado no aparelho: repetir o pedido devolve a mesma cartela. */
    pedido: text('pedido'),
    /** Números ordenados: impede duas cartelas iguais no mesmo evento. */
    assinatura: text('assinatura').notNull(),
    /** SHA-256 do segredo guardado no cookie do aparelho do jogador. */
    tokenHash: text('token_hash').notNull(),
    criadaEm: timestamp('criada_em', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('bingo_cartelas_evento_assinatura').on(t.eventoId, t.assinatura),
    uniqueIndex('bingo_cartelas_evento_pedido').on(t.eventoId, t.pedido),
    index('bingo_cartelas_evento').on(t.eventoId),
  ],
);

export const sorteios = pgTable(
  'bingo_sorteios',
  {
    id: serial('id').primaryKey(),
    eventoId: integer('evento_id')
      .notNull()
      .references(() => eventos.id, { onDelete: 'cascade' }),
    rodada: integer('rodada').notNull(),
    numero: integer('numero').notNull(),
    /** Ordem da bola na rodada (1ª, 2ª…). */
    ordem: integer('ordem').notNull(),
    criadoEm: timestamp('criado_em', { withTimezone: true }).notNull().defaultNow(),
    /** Quando a bola vai para o histórico e passa a valer para os jogadores (giro + tempo até o histórico). */
    liberadaEm: timestamp('liberada_em', { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex('bingo_sorteios_evento_numero').on(t.eventoId, t.rodada, t.numero),
    uniqueIndex('bingo_sorteios_evento_ordem').on(t.eventoId, t.rodada, t.ordem),
  ],
);

export type Usuario = typeof usuarios.$inferSelect;
export type Evento = typeof eventos.$inferSelect;
export type Cartela = typeof cartelas.$inferSelect;
export type Sorteio = typeof sorteios.$inferSelect;
