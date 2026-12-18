import {
  bigserial,
  boolean,
  doublePrecision,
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
import type { Participante } from '@/domain/desempate';
import type { Partida } from '@/domain/partida';
import type { Premio, RegrasGravadas } from '@/domain/premios';
import type { Sala } from '@/domain/sala';

// Todas as tabelas com RLS ligado e nenhuma regra: no Supabase, a API pública dele (chave anon) não lê nem grava nada.
// O site entra como o dono das tabelas, que não passa pelo RLS.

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
  /** O último login. */
  ultimoAcesso: timestamp('ultimo_acesso', { withTimezone: true }),
  /** A última vez que usou o site, de minuto em minuto: é o "on-line" da administração. */
  vistoEm: timestamp('visto_em', { withTimezone: true }),
  /** O desenho escolhido no perfil (ver AVATARES em src/domain/avatares.ts). Sem ele, as iniciais. */
  avatar: text('avatar'),
}).enableRLS();

export const sessoes = pgTable('bingo_sessoes', {
  /** SHA-256 do token do cookie (o token em si nunca vai para o banco). */
  id: text('id').primaryKey(),
  usuarioId: integer('usuario_id')
    .notNull()
    .references(() => usuarios.id, { onDelete: 'cascade' }),
  criadaEm: timestamp('criada_em', { withTimezone: true }).notNull().defaultNow(),
  expiraEm: timestamp('expira_em', { withTimezone: true }).notNull(),
}).enableRLS();

/** Contadores de limite de tentativas (login, marcação). Uma linha por chave, com janela de tempo. */
export const limites = pgTable('bingo_limites', {
  chave: text('chave').primaryKey(),
  contagem: integer('contagem').notNull(),
  reiniciaEm: timestamp('reinicia_em', { withTimezone: true }).notNull(),
}).enableRLS();

/** Ajustes do site inteiro, um por linha: 'tema' e 'desligados' (ver src/domain/site.ts). Sem a linha, vale o padrão. */
export const ajustes = pgTable('bingo_ajustes', {
  chave: text('chave').primaryKey(),
  valor: jsonb('valor').notNull(),
  mudadoEm: timestamp('mudado_em', { withTimezone: true }).notNull().defaultNow(),
}).enableRLS();

/**
 * Convites para entrar na central (ver src/domain/convites.ts). Quem administra põe só o nome; quem abre o link
 * /invite/<código> escolhe o usuário e a senha. O código fica guardado como está, para o link poder ser copiado de novo na
 * aba Convites: vale uma vez só e vence em alguns dias.
 */
export const convites = pgTable(
  'bingo_convites',
  {
    id: serial('id').primaryKey(),
    codigo: text('codigo').notNull().unique(),
    /** Para quem é: aparece no convite e vira o nome do usuário. */
    nome: text('nome').notNull(),
    /** O que a pessoa vai poder fazer (ver PAPEIS em src/domain/papeis.ts). */
    papel: text('papel').notNull().default('jogador'),
    criadoPor: integer('criado_por').references(() => usuarios.id, { onDelete: 'set null' }),
    criadoEm: timestamp('criado_em', { withTimezone: true }).notNull().defaultNow(),
    expiraEm: timestamp('expira_em', { withTimezone: true }).notNull(),
    /** Quando a pessoa aceitou, e o usuário que nasceu dele. */
    usadoEm: timestamp('usado_em', { withTimezone: true }),
    usuarioId: integer('usuario_id').references(() => usuarios.id, { onDelete: 'set null' }),
    canceladoEm: timestamp('cancelado_em', { withTimezone: true }),
  },
  (t) => [index('bingo_convites_criado').on(t.criadoEm)],
).enableRLS();

/**
 * O que cada um fez no site: entrar, sair, trocar a senha, mexer em usuários, convites e ajustes. Só acrescentada; quem e o
 * alvo vão com o nome de agora, para a linha continuar legível depois de alguém ser excluído. Ver src/domain/auditoria.ts.
 */
export const auditoria = pgTable(
  'bingo_auditoria',
  {
    id: serial('id').primaryKey(),
    em: timestamp('em', { withTimezone: true }).notNull().defaultNow(),
    usuarioId: integer('usuario_id').references(() => usuarios.id, { onDelete: 'set null' }),
    quem: text('quem').notNull(),
    acao: text('acao').notNull(),
    alvo: text('alvo'),
    detalhe: text('detalhe'),
  },
  (t) => [index('bingo_auditoria_em').on(t.em), index('bingo_auditoria_usuario').on(t.usuarioId, t.em)],
).enableRLS();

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
  /**
   * O que vai no centro da cartela (ver Centro em src/domain/bingo.ts): o símbolo, um avatar, nada ou um número a
   * sortear. Trocar entre casa livre e número só enquanto não há cartelas; o desenho da casa livre muda a qualquer hora.
   */
  centro: text('centro').notNull().default('simbolo'),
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
  /** Excluído: some das telas e dos celulares, mas os jogos continuam no arquivo. */
  excluidoEm: timestamp('excluido_em', { withTimezone: true }),
}).enableRLS();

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
    /** Última rodada em que a própria pessoa mexeu nas marcações. O que o sorteador marca por ela não conta. */
    rodadaTocada: integer('rodada_tocada').notNull().default(0),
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
).enableRLS();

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
    /**
     * Se foi o sorteio automático, e não uma pessoa. Nulo nas bolas de antes do desempate no telão: nelas, o empate
     * continua decidido pela conta antiga (ver `antigas` em src/domain/premios.ts).
     */
    automatico: boolean('automatico'),
  },
  (t) => [
    uniqueIndex('bingo_sorteios_evento_numero').on(t.eventoId, t.rodada, t.numero),
    uniqueIndex('bingo_sorteios_evento_ordem').on(t.eventoId, t.rodada, t.ordem),
  ],
).enableRLS();

/** Cada empate decidido no telão. */
export const desempates = pgTable(
  'bingo_desempates',
  {
    id: serial('id').primaryKey(),
    eventoId: integer('evento_id')
      .notNull()
      .references(() => eventos.id, { onDelete: 'cascade' }),
    rodada: integer('rodada').notNull(),
    premio: text('premio').$type<Premio>().notNull(),
    /** Ordem da bola em que empataram. */
    bola: integer('bola').notNull(),
    /** Quem disputou, numa chave só: o mesmo empate não é sorteado duas vezes. */
    grupo: text('grupo').notNull(),
    /** As cartelas que empataram. Com cartelas impressas, os nomes digitados na conferência, com ids 1, 2, 3… */
    participantes: jsonb('participantes').$type<Participante[]>().notNull(),
    ganhador: text('ganhador').notNull(),
    /** A brincadeira escolhida (ver JOGOS em src/domain/desempate.ts) e a semente da animação dela. */
    jogo: text('jogo').notNull(),
    semente: integer('semente').notNull(),
    criadoEm: timestamp('criado_em', { withTimezone: true }).notNull().defaultNow(),
    /** Quando o telão já mostrou quem levou. Antes disso, os celulares e a central não ficam sabendo. */
    reveladoEm: timestamp('revelado_em', { withTimezone: true }).notNull(),
  },
  (t) => [uniqueIndex('bingo_desempates_empate').on(t.eventoId, t.rodada, t.premio, t.bola, t.grupo)],
).enableRLS();

/* ─────────────── Arquivo ─────────────── */

/** A rodada inteira, como terminou: regras, bolas, cartelas com as marcações e quem ganhou. Gravada ao começar outra. */
export const partidas = pgTable(
  'bingo_partidas',
  {
    id: serial('id').primaryKey(),
    eventoId: integer('evento_id')
      .notNull()
      .references(() => eventos.id, { onDelete: 'cascade' }),
    rodada: integer('rodada').notNull(),
    /** Ids das cartelas que ganharam: quem já ganhou no evento, para as regras da rodada seguinte. */
    ganhadores: jsonb('ganhadores').$type<string[]>().notNull().default([]),
    dados: jsonb('dados').$type<Partida>().notNull(),
    criadaEm: timestamp('criada_em', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('bingo_partidas_evento_rodada').on(t.eventoId, t.rodada)],
).enableRLS();

/**
 * O diário: uma linha para cada coisa que acontece num evento, só acrescentada, nunca mudada. Nomes e códigos vão
 * copiados, para continuarem legíveis depois que a cartela ou o usuário saírem do sistema.
 */
export const registros = pgTable(
  'bingo_registros',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    eventoId: integer('evento_id')
      .notNull()
      .references(() => eventos.id, { onDelete: 'cascade' }),
    rodada: integer('rodada').notNull(),
    /** O que aconteceu (ver TIPOS em src/domain/registros.ts). */
    tipo: text('tipo').notNull(),
    em: timestamp('em', { withTimezone: true }).notNull().defaultNow(),
    /** Quem da operação fez. Nulo: foi a pessoa da cartela ou o próprio sistema. */
    usuarioId: integer('usuario_id'),
    usuario: text('usuario'),
    /** A cartela de quem fez, ou em que mexeram. */
    cartelaId: uuid('cartela_id'),
    cartela: integer('cartela'),
    nome: text('nome'),
    dados: jsonb('dados').$type<Record<string, unknown>>().notNull().default({}),
    /** Para o que só pode ser anotado uma vez, como um prêmio que saiu. */
    chave: text('chave'),
  },
  (t) => [
    index('bingo_registros_evento').on(t.eventoId, t.rodada, t.id),
    uniqueIndex('bingo_registros_chave').on(t.eventoId, t.chave),
  ],
).enableRLS();

/* ─────────────── Salas ao vivo ─────────────── */

/**
 * As salas de dominó, de Pife e de forca. A partida inteira cabe no `estado`, com as mãos de todos e a palavra escondida: ele
 * nunca sai do servidor, cada aparelho recebe só o que pode ver (ver verSala em src/domain/sala.ts). Duram um dia.
 */
export const salas = pgTable(
  'bingo_salas',
  {
    /** As cinco letras do convite. */
    codigo: text('codigo').primaryKey(),
    estado: jsonb('estado').$type<Sala>().notNull(),
    /** Sobe a cada mudança. Só grava quem leu a última: dois lances ao mesmo tempo não se atropelam. */
    versao: integer('versao').notNull().default(1),
    criadaEm: timestamp('criada_em', { withTimezone: true }).notNull().defaultNow(),
    mudadaEm: timestamp('mudada_em', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('bingo_salas_mudada').on(t.mudadaEm)],
).enableRLS();

/* ─────────────── Placar dos jogos ─────────────── */

/**
 * Cada partida terminada de quem entrou com usuário: é daqui que saem o ranking e os recordes (ver src/server/placar.ts).
 * O navegador manda (src/app/jogos/partida.ts) e guarda até o servidor confirmar; a `chave` é a que ele deu à partida, para
 * a mesma não entrar duas vezes.
 */
export const placar = pgTable(
  'bingo_placar',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    usuarioId: integer('usuario_id')
      .notNull()
      .references(() => usuarios.id, { onDelete: 'cascade' }),
    chave: text('chave').notNull(),
    /** O jogo do catálogo (ver src/domain/catalogo.ts) e a variação com placar próprio; vazio, se o jogo só tem uma. */
    jogo: text('jogo').notNull(),
    modo: text('modo').notNull().default(''),
    nomeModo: text('nome_modo').notNull().default(''),
    venceu: boolean('venceu').notNull(),
    pontos: doublePrecision('pontos'),
    segundos: doublePrecision('segundos'),
    /** Quando terminou, pelo relógio do aparelho (pode ter subido depois). */
    em: timestamp('em', { withTimezone: true }).notNull(),
    gravadaEm: timestamp('gravada_em', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('bingo_placar_chave').on(t.usuarioId, t.chave),
    index('bingo_placar_jogo').on(t.jogo, t.modo),
    index('bingo_placar_usuario').on(t.usuarioId, t.em),
  ],
).enableRLS();

export type Usuario = typeof usuarios.$inferSelect;
export type Convite = typeof convites.$inferSelect;
export type LinhaAuditoria = typeof auditoria.$inferSelect;
export type Evento = typeof eventos.$inferSelect;
export type Cartela = typeof cartelas.$inferSelect;
export type Sorteio = typeof sorteios.$inferSelect;
