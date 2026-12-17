/**
 * As palavras da forca, por assunto: o assunto é a dica que todos veem. Palavras de todo dia, escritas com acento. Para pôr
 * mais, basta acrescentar na lista: os testes conferem se cada uma cabe na folha e se nenhuma se repete.
 */
const ASSUNTOS: Record<string, string> = {
  'Coisa de casa':
    'geladeira, fogão, sofá, guarda-roupa, liquidificador, micro-ondas, ventilador, televisão, máquina de lavar, ar-condicionado, cafeteira, torradeira, batedeira, aspirador, ferro de passar, poltrona, colchão, mesa de cabeceira, estante, cômoda, penteadeira, escrivaninha, beliche, espelho, cortina, tapete, travesseiro, cadeira, fritadeira, sanduicheira, bebedouro, luminária',
  Fruta:
    'abacaxi, melancia, carambola, goiaba, maracujá, acerola, caju, seriguela, graviola, morango, tangerina, pitomba, sapoti, jabuticaba, mamão, laranja, pêssego, ameixa, framboesa, cupuaçu, açaí, romã, tamarindo, jaca, manga, limão, banana',
  Comida:
    'baião de dois, tapioca, cuscuz, paçoca, feijoada, vatapá, acarajé, moqueca, pamonha, canjica, pão de queijo, brigadeiro, coxinha, pastel, carne de sol, escondidinho, estrogonofe, lasanha, macarronada, farofa, panelada, sarapatel, rapadura, pudim, quindim, churrasco, maionese, panqueca, salpicão, pipoca',
  Bicho:
    'elefante, girafa, jacaré, tartaruga, papagaio, borboleta, caranguejo, hipopótamo, rinoceronte, capivara, tamanduá, tatu-bola, onça-pintada, golfinho, baleia, cachorro, galinha, bicho-preguiça, morcego, formiga, abelha, jumento, cavalo, camaleão, lagartixa, coruja, pinguim, canguru, esquilo, vaga-lume',
  Profissão:
    'vendedor, motorista, professora, enfermeiro, pedreiro, cozinheira, padeiro, carpinteiro, eletricista, programador, advogada, jornalista, bombeiro, dentista, costureira, mecânico, agricultor, veterinária, arquiteto, fotógrafo, pescador, carteiro, garçom, cabeleireiro, montador, entregador, secretária, psicóloga, bibliotecária, contador',
  'Cidade do Ceará':
    'Fortaleza, Iguatu, Sobral, Juazeiro do Norte, Crato, Barbalha, Quixadá, Quixeramobim, Crateús, Tianguá, Itapipoca, Aracati, Canindé, Russas, Limoeiro do Norte, Maracanaú, Caucaia, Maranguape, Guaramiranga, Camocim, Baturité, Pacatuba, Aquiraz, Eusébio, Horizonte, Tauá, Beberibe, Viçosa do Ceará, Icapuí, Mombaça, Senador Pompeu, Acopiara, Cedro',
  'Capital brasileira':
    'Salvador, Recife, Natal, Teresina, São Luís, Maceió, Aracaju, Brasília, Goiânia, Manaus, Belém, Curitiba, Florianópolis, Porto Alegre, Rio de Janeiro, São Paulo, Belo Horizonte, Vitória, Cuiabá, Campo Grande, Palmas, Macapá, Boa Vista, Rio Branco, Porto Velho, João Pessoa',
  'Esporte ou brincadeira':
    'futebol, voleibol, basquete, natação, capoeira, surfe, skate, atletismo, ginástica, handebol, ciclismo, xadrez, dominó, amarelinha, esconde-esconde, pega-pega, queimada, peteca, pião, bola de gude, cabra-cega, caça ao tesouro, dança das cadeiras, pingue-pongue, cabo de guerra, judô, boliche, sinuca, maratona, bingo',
  'No trabalho':
    'computador, teclado, impressora, reunião, planilha, caderno, calendário, crachá, armário, grampeador, cafezinho, projetor, telefone, internet, senha, relatório, estoque, cliente, vitrine, carregador, mochila, elevador, agenda, caneta, orçamento, nota fiscal, almoxarifado, calculadora, hora extra',
  Natureza:
    'cachoeira, montanha, arco-íris, trovoada, relâmpago, carnaúba, mandacaru, girassol, caatinga, floresta, oceano, vulcão, neblina, madrugada, lua cheia, pôr do sol, tempestade, deserto, coqueiro, planeta, estrela, cometa, lagoa, açude, sertão, orvalho, cajueiro, riacho, primavera',
  'De vestir ou usar':
    'camiseta, bermuda, chinelo, guarda-chuva, óculos escuros, relógio, pulseira, gravata, chapéu de couro, cachecol, sapato, vestido, pijama, jaqueta, cinto, brinco, colar, boné, sandália, macacão, biquíni, tênis, uniforme, capacete, aliança',
  Festa:
    'aniversário, casamento, carnaval, festa junina, quadrilha, fogueira, balão, presente, árvore de natal, papai noel, amigo secreto, réveillon, bolo de chocolate, confete, serpentina, fantasia, convidado, forró, vaquejada, panetone, lembrancinha, bandeirinha, brinde, parabéns',
  'Instrumento musical': 'violão, sanfona, pandeiro, bateria, cavaquinho, guitarra, trompete, saxofone, flauta, violino, berimbau, triângulo, zabumba, tamborim, clarinete, gaita, harpa, piano, maracas, chocalho',
};

export type PalavraComDica = { palavra: string; dica: string };

let todas: PalavraComDica[] | null = null;
/** Montada só quando alguém pede: quem não usa a lista (o navegador) não a carrega. */
export const palavras = () =>
  (todas ??= Object.entries(ASSUNTOS).flatMap(([dica, lista]) => lista.split(', ').map((p) => ({ palavra: p.toLocaleUpperCase('pt-BR'), dica }))));
