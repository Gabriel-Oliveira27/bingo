/*
 * O formato do que o Jogo Pixel conta e premia: as cenas da história e da campanha (roteiro.ts) e as conquistas e troféus
 * (conquistas.ts). O motor só lê; as regras ficam em progresso.ts e campanha.ts.
 *
 * Os textos aparecem com as letras do jogo, que só têm A a Z, 0 a 9 e ! ? . , : - ' / + %, com acento agudo, grave,
 * circunflexo, til e cedilha. Sem aspas, parênteses, ponto e vírgula, travessão ou reticências num caractere só (use ...).
 */

/** Um retrato de 16 × 16, uma linha por texto: '.' vazio, 'k' quase preto, '+' creme apagado, '#' creme, 'r' vermelho. */
export type Retrato = readonly string[];

export type Personagem = { nome: string; retrato: Retrato };

/** Uma fala de cena. `quem` é a chave de PERSONAGENS em roteiro.ts. */
export type Fala = { quem: string; texto: string };

/** Um capítulo do modo história: a fase, o título e as cenas antes e depois dela. */
export type Capitulo = { fase: string; titulo: string; abertura: readonly Fala[]; fim: readonly Fala[] };

/**
 * O que deixa uma missão da campanha mais difícil:
 * - noite: escuro, só a luz do helicóptero e o clarão dos raios;
 * - neblina: a névoa fecha a vista ao longe;
 * - vento: rajadas de lado, que mudam de direção;
 * - tornado: o tornado chega cedo e mais forte (também em mapas sem tornado);
 * - relogio: o tempo da fase vira limite, e acabou, perdeu;
 * - fragil: o casco sofre metade a mais.
 */
export type Modificador = 'noite' | 'neblina' | 'vento' | 'tornado' | 'relogio' | 'fragil';

export type Missao = {
  fase: string;
  nome: string;
  briefing: readonly Fala[];
  modificadores: readonly Modificador[];
  /** Quantas pessoas entregar. Sem isso, a meta da fase. */
  meta?: number;
};

export type Campanha = { nome: string; abertura: readonly Fala[]; missoes: readonly Missao[]; fim: readonly Fala[] };

/**
 * O que o jogo conta, guardado no aparelho. Somas de todas as partidas, menos as marcadas como "melhor" (a maior de uma
 * partida só) e as tiradas do progresso (com o máximo entre colchetes).
 */
export type Metrica =
  | 'resgatados' // pessoas entregues na base
  | 'pescados' // pessoas pegas de volta na água com a corda
  | 'partidas' // partidas começadas
  | 'vitorias' // fases vencidas, em qualquer modo
  | 'intactas' // fases vencidas sem sofrer dano nenhum
  | 'semPerder' // fases vencidas sem ninguém cair da corda
  | 'tornados' // tornados que passaram com o helicóptero inteiro
  | 'cordaCheia' // vezes que a corda ficou cheia
  | 'caixas' // caixas de suprimento pegas
  | 'minutosVoo' // minutos de voo
  | 'missoes' // missões cumpridas na campanha
  | 'campanhas' // campanhas concluídas
  | 'arcadeRecorde' // melhor: resgatados numa partida do arcade
  | 'arcadeMapas' // melhor: mapas atravessados numa partida do arcade
  | 'capitulos' // capítulos vencidos [9]
  | 'estrelas' // estrelas de nota da história [27]
  | 'perfeitas' // capítulos com as três estrelas [9]
  | 'coletaveis'; // estrelas escondidas achadas [o total dos mapas]

/** Três níveis: bronze, prata e ouro. `descricao` usa {n} para o número do próximo nível. */
export type Conquista = { chave: string; nome: string; descricao: string; metrica: Metrica; niveis: readonly [number, number, number] };

/** Os troféus são fixos; o texto é de conquistas.ts. */
export type ChaveTrofeu = 'historia' | 'estrelas' | 'coletaveis' | 'campanha' | 'arcade' | 'platina';
export type Trofeu = { chave: ChaveTrofeu; nome: string; descricao: string };
