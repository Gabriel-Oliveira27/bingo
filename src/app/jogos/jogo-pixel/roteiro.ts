/*
 * O que se conta no Jogo Pixel: quem fala, o modo história (prólogo, nove capítulos e epílogo) e a campanha, a Operação
 * Mar Grosso. A tempestade da história ganha nome no prólogo: Teimosa, porque não vai embora.
 *
 * As letras do jogo são poucas: veja o comentário de conteudo.ts. roteiro.test.ts confere letras e tamanhos.
 */
import type { Campanha, Capitulo, Fala, Personagem } from './conteudo';

const ELENCO = {
  /** Quem manda na base e manda o helicóptero sair. */
  comandante: {
    nome: 'CMTE. DALVA',
    retrato: [
      '................',
      '.....kkkkkkk....',
      '...kk#######k...',
      '..k#########k...',
      '..kkkkkkkrkkk...',
      '..k+kkkkkkkkkkk.',
      '.k++k#######k...',
      '.k++k#####k#k...',
      '.k++k#########k.',
      '.k++k#######kk..',
      '..k+kk####k#k...',
      '..k+.k#####k....',
      '..kk..k###k.....',
      '.kkkkk#kkk#kkkk.',
      'k##++k#r#k++##k.',
      'k++++++krk+++++k',
    ],
  },
  /** Quem joga. Gaivota é o indicativo de chamada do helicóptero e de quem pilota. */
  piloto: {
    nome: 'GAIVOTA',
    retrato: [
      '................',
      '.....kkkkkkk....',
      '...kk#######kk..',
      '..k##rrr######k.',
      '.k############k.',
      '.k#+####kkkkkkkk',
      '.k#+###k+++kkkkk',
      '.k#++##kkkk++kkk',
      '.k#kkk#kkkkkkkk.',
      '.k#k+k#######k..',
      '.k#kkk######k...',
      '..k+kk###kk#k...',
      '..kk+kk####k....',
      '.kk++kkkkkk++k..',
      'k++++++r++++++k.',
      'k++++#++++#++++k',
    ],
  },
  /** A voz do rádio: lê o radar do tempo e dá as más notícias primeiro. */
  radar: {
    nome: 'ÍRIS',
    retrato: [
      '................',
      '....kkkkkkkk....',
      '..kk++++k+++kk..',
      '.k+++++k++++++k.',
      '.k++++k+++++++k.',
      'k++++k+#######k.',
      'k+++kkk######k..',
      'k+++krk###k##k..',
      'k+++kkk#######k.',
      'k++++kk######k..',
      '.k++++kkk+##k...',
      '.k++++k#####k...',
      '..k+++kk###k....',
      '..kkkkkk###kkk..',
      '.k+++++k#k+++++k',
      'k++++++++++++++k',
    ],
  },
  /** Cuida do hangar e da oficina da campanha. Conta cada parafuso. */
  oficina: {
    nome: 'BENTO',
    retrato: [
      '................',
      '...kkkkkkk......',
      '..k+++++++kk....',
      '.k++++r++++k....',
      '.k+++++++++kkkk.',
      '.kkkkkkkkkkkkkkk',
      '.k+k########k...',
      '.k+k#####kk#k...',
      '.k+k#####k####k.',
      '.k+k#########k..',
      '..k##+++++++k...',
      '..k#++kkk++k....',
      '...k#######k....',
      '.kkkk#####kkkk..',
      'k++k#kkkkk#k++k.',
      'k++#k+++++k#++k.',
    ],
  },
} satisfies Record<string, Personagem>;

export const PERSONAGENS: Record<string, Personagem> = ELENCO;

const fala =
  (quem: keyof typeof ELENCO) =>
  (texto: string): Fala => ({ quem, texto });
const comandante = fala('comandante');
const piloto = fala('piloto');
const radar = fala('radar');
const oficina = fala('oficina');

export const PROLOGO: Fala[] = [
  comandante('Gaivota, acorde. O mar virou de novo e tem gente na água.'),
  radar('Aqui é a Íris, no radar. A tempestade voltou e não dá sinal de ir embora. Vou chamar de Teimosa.'),
  oficina('Tanque cheio e rotor revisado. Devolva inteiro, que eu sou um só.'),
  piloto('Gaivota na escuta. Deixem o café passando.'),
];

export const CAPITULOS: Capitulo[] = [
  {
    fase: 'mar-aberto',
    titulo: 'A PRIMEIRA NOITE',
    abertura: [
      comandante('Três pesqueiros viraram a dez milhas daqui. O pessoal está em jangadas, espalhado pelo mar.'),
      radar('Perto do porta-aviões o mar é manso. Quanto mais longe, mais fecha o céu.'),
      radar('E olho no horizonte: a Teimosa gosta de soltar tornado.'),
      comandante('Desça a corda e traga todo mundo para o convés. Ninguém fica para trás.'),
    ],
    fim: [
      comandante('Todos a bordo, todos vivos. Bom começo, Gaivota.'),
      radar('Notícia ruim: a Teimosa entrou no continente. O rio da cidade já passou por cima da ponte.'),
    ],
  },
  {
    fase: 'cidade',
    titulo: 'A ÁGUA SÓ SOBE',
    abertura: [
      radar('Choveu um mês numa noite. O rio saiu do leito e engoliu a cidade.'),
      comandante('Tem gente nos telhados e em cima de carro boiando. O heliponto do hospital é a sua base.'),
      radar('A água não para de subir. Os telhados baixos somem primeiro: comece por eles.'),
      oficina('E fique longe dos fios entre os prédios. Quando faíscam, o choque vem no helicóptero.'),
      radar('Ah, e tem raio caindo no mar também. Torça para não acertar nada importante.'),
    ],
    fim: [
      comandante('Hospital lotado, e lotado de gente viva. É assim que eu gosto.'),
      radar('Lembra do raio? Acertou as plataformas de petróleo. Está tudo pegando fogo.'),
    ],
  },
  {
    fase: 'plataforma',
    titulo: 'O MAR PEGOU FOGO',
    abertura: [
      comandante('O raio acertou as plataformas. Os queimadores dispararam e tem equipe presa no convés.'),
      radar('Os jatos de fogo vêm de tempos em tempos. Bico ficou vermelho, saia de perto.'),
      oficina('Quem está na corda solta as mãos se passar pela chama. Contorne, não atravesse.'),
      piloto('Entre um jato e outro. Falando parece fácil.'),
      comandante('Tire todos antes que aquilo vá pelos ares.'),
    ],
    fim: [
      comandante('Plataforma vazia. Agora ela pode explodir à vontade.'),
      radar('Chamado novo, e vem de longe: um navio de expedição afundou no gelo, lá no norte.'),
      piloto('Gelo? Eu só trouxe a jaqueta fina.'),
    ],
  },
  {
    fase: 'gelo',
    titulo: 'FRIO DE RACHAR',
    abertura: [
      comandante('A expedição perdeu o navio e se espalhou pelos icebergs. E os icebergs não param de andar.'),
      radar('A Teimosa subiu para o norte e levou o vento junto. Segure firme nas rajadas.'),
      oficina('Longe da base, o gelo toma conta do rotor. Pouse no quebra-gelo para derreter, senão ele racha.'),
      radar('Outra coisa: os sismógrafos estão nervosos. Tem algo acordando no fundo do mar.'),
    ],
    fim: [
      comandante('Expedição completa. O quebra-gelo manda um abraço gelado.'),
      radar('Lembra dos sismógrafos? Um vulcão acordou numa ilha, bem no caminho da Teimosa.'),
    ],
  },
  {
    fase: 'vulcao',
    titulo: 'A ILHA ACORDOU',
    abertura: [
      comandante('O vulcão acordou no meio da tempestade. Tem gente nas praias e nas encostas, dos dois lados da cratera.'),
      radar('Pedra de lava cai em qualquer lugar. Se acertar a corda, quem está nela cai.'),
      radar('Quando a terra tremer, saia de perto da cratera. A explosão vem grande.'),
      comandante('O píer do farol é seguro. Traga todos para lá.'),
      piloto('E depois disso, folga?'),
      comandante('Depois disso a gente conversa.'),
    ],
    fim: [
      comandante('Ilha vazia e farol aceso. A Teimosa está perdendo força, Gaivota.'),
      radar('Mas ainda tem um navio no caminho dela: o Esperança, um transatlântico cheio de gente.'),
    ],
  },
  {
    fase: 'navio',
    titulo: 'O ÚLTIMO CHAMADO',
    abertura: [
      comandante('O Esperança bateu e está afundando de proa. Tem gente no convés inteiro.'),
      radar('A Teimosa juntou o fôlego que tinha. Os tornados voltaram, mais fortes do que nunca.'),
      comandante('Quem cair na água ainda dá para pegar com a corda. Comece pela proa, que afunda primeiro.'),
      comandante('É o último chamado, Gaivota. Depois dele, todo mundo volta para casa.'),
      piloto('Promessa é dívida, comandante.'),
    ],
    fim: [
      comandante('Esperança vazio, porta-aviões cheio. Pode desligar o rotor, Gaivota. Acabou.'),
      radar('Comandante... a Teimosa não morreu. Entrou em terra e rachou uma barragem.'),
      piloto('Religando o rotor.'),
    ],
  },
  {
    fase: 'represa',
    titulo: 'A BARRAGEM RACHOU',
    abertura: [
      radar('A chuva da Teimosa encheu a represa até a boca. A barragem rachou e não vai aguentar muito.'),
      comandante('Os operários estão na crista da barragem, e tem gente nas casas do vale, bem no caminho da água.'),
      radar("De tempos em tempos desce uma tromba d'água pelo vale. Quando ela passar, não esteja na frente."),
      oficina('Tocou a sirene, suba. Água não voa.'),
      radar('E toda essa água vai descer o rio. Não quero nem pensar onde ela vai parar.'),
    ],
    fim: [
      comandante('Vale vazio e barragem ainda de pé. Por pouco.'),
      radar('Já sei onde a água parou: no pantanal. Virou mar, e tem gente nas palafitas e até nas árvores.'),
    ],
  },
  {
    fase: 'pantanal',
    titulo: 'O PANTANAL VIROU MAR',
    abertura: [
      comandante('As palafitas estão com água na janela. Tem gente nos telhados e no alto das árvores.'),
      radar('A correnteza arrasta tronco inteiro. Não deixe a corda ir junto.'),
      radar('E os bandos de aves estão fugindo da Teimosa. Cruzam o céu sem olhar para os lados.'),
      oficina('Passarinho no rotor é ruim para os dois. Desvie.'),
      radar('Tem mais uma coisa no radar, comandante. A Teimosa voltou para o mar e começou a girar.'),
    ],
    fim: [
      comandante('Todo mundo no seco. Gaivota, volte para casa. Agora.'),
      radar('Não dá. A Teimosa virou furacão e está entre você e o porta-aviões. E tem um cargueiro preso nela.'),
      piloto('Então eu passo por dentro.'),
    ],
  },
  {
    fase: 'furacao',
    titulo: 'O OLHO DO FURACÃO',
    abertura: [
      radar('O vento gira em volta do olho e muda de lado sem avisar. Tem destroço voando para todo lado.'),
      comandante('O cargueiro soltou a carga. A tripulação está em cima dos contêineres, e o mar está levando tudo.'),
      radar('Um tornado ronda o cargueiro. No olho, o céu abre e fica calmo: respire lá dentro.'),
      oficina('É o último rotor bom que eu tenho. Traga ele de volta, e traga você junto.'),
      comandante('O porta-aviões está do outro lado. Traga todo mundo para casa, Gaivota.'),
      piloto('Gaivota entrando no olho. Deixem o café passando.'),
    ],
    fim: [
      radar('O furacão está se desfazendo... radar limpo. Nenhuma nuvem com nome.'),
      comandante('Pode pousar, Gaivota. Desta vez é verdade: acabou.'),
    ],
  },
];

export const EPILOGO: Fala[] = [
  comandante('Nove chamados, uma tempestade e ninguém deixado para trás.'),
  oficina('E o helicóptero voltou inteiro. Quase. Alguém viu a minha antena?'),
  radar('O sol saiu. Vou aposentar o nome Teimosa. Ninguém merece outra igual.'),
  piloto('O café ainda está quente?'),
  comandante('Acabei de passar. Desce, que a gente toma junto.'),
];

/** Uma temporada de tempestades, sem ligação com a Teimosa: dá para jogar antes ou depois da história. */
export const CAMPANHA: Campanha = {
  nome: 'OPERAÇÃO MAR GROSSO',
  abertura: [
    comandante('Começou a temporada de tempestades. Oito chamados no mapa e três helicópteros no hangar.'),
    oficina('Três. Se faltar, eu até monto um reserva, mas não prometo.'),
    oficina('Entre uma saída e outra, passe na oficina. Deixo três serviços prontos, mas só dá tempo de fazer um.'),
    radar('E eu leio o tempo antes de cada saída. Nem sempre vai ser notícia boa.'),
    comandante('Operação Mar Grosso, valendo.'),
  ],
  missoes: [
    {
      fase: 'mar-aberto',
      nome: 'PRIMEIRA SAÍDA',
      modificadores: [],
      meta: 10,
      briefing: [
        comandante('Um pesqueiro virou perto da costa. Serviço simples, para esquentar o motor.'),
        radar('Nada de estranho no radar por enquanto. Aproveite enquanto dura.'),
      ],
    },
    {
      fase: 'cidade',
      nome: 'CIDADE NA NÉVOA',
      modificadores: ['neblina'],
      briefing: [
        radar('A neblina baixou na cidade alagada. Você só vai ver os telhados quando estiver em cima deles.'),
        comandante('Siga os gritos. Quem espera resgate grita alto.'),
        oficina('E os fios continuam lá. Na névoa, a faísca é a primeira coisa que aparece.'),
      ],
    },
    {
      fase: 'plataforma',
      nome: 'FOGO NO ESCURO',
      modificadores: ['noite'],
      briefing: [
        comandante('Outra plataforma em chamas, e desta vez de madrugada.'),
        radar('Sem lua e sem estrela. A luz que tem é a do seu farol e a dos jatos de fogo.'),
        oficina('Ou seja: dá para ver o fogo, mas não chegue perto dele.'),
      ],
    },
    {
      fase: 'gelo',
      nome: 'CASCO DE VIDRO',
      modificadores: ['fragil'],
      briefing: [
        oficina('Esse frio deixa o metal quebradiço. Lá em cima, qualquer pancada vale por uma e meia.'),
        comandante('Pesquisadores presos nos icebergs. Pouse no quebra-gelo sempre que der.'),
      ],
    },
    {
      fase: 'vulcao',
      nome: 'CHUVA DE CINZA',
      modificadores: ['neblina', 'vento'],
      briefing: [
        radar('O vulcão soltou uma nuvem de cinza. Vista curta e vento atravessado.'),
        comandante('A ilha precisa ser esvaziada hoje. O farol fica aceso para você.'),
        oficina('Cinza no filtro é comigo. Pedra de lava no casco é com você.'),
      ],
    },
    {
      fase: 'represa',
      nome: 'ANTES DO AMANHECER',
      modificadores: ['relogio', 'noite'],
      briefing: [
        radar('A barragem não segura até o sol nascer. Os engenheiros deram um prazo, e ele é curto.'),
        comandante('Tire o vale inteiro antes de ela ceder. Aqui não tem hora extra.'),
        piloto('De noite e contra o relógio. Adoro.'),
      ],
    },
    {
      fase: 'navio',
      nome: 'CORREDOR DE TORNADOS',
      modificadores: ['tornado', 'vento'],
      briefing: [
        comandante('Um navio de passageiros está afundando no corredor dos tornados.'),
        radar('O tornado chega cedo e forte, e a rajada empurra de lado. Escolha bem a hora de descer.'),
        oficina('Se for perder um helicóptero, que não seja este. Brincadeira. Não perca nenhum.'),
      ],
    },
    {
      fase: 'furacao',
      nome: 'A ÚLTIMA NOITE',
      modificadores: ['noite', 'fragil'],
      briefing: [
        radar('O último chamado da temporada é um furacão, e ele chega de noite.'),
        oficina('O casco apanhou a semana toda. Agora, cada pancada dói mais.'),
        comandante('Tem um cargueiro preso no olho. Tire todo mundo e feche a operação, Gaivota.'),
      ],
    },
  ],
  fim: [
    comandante('Oito chamados, oito vitórias. Operação Mar Grosso encerrada.'),
    oficina('Vou pintar oito gaivotas na porta do hangar. Uma para cada chamado.'),
    radar('Previsão para amanhã: sol. Desta vez eu juro.'),
  ],
};
