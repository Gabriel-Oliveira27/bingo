import { BATIDAS } from '@/domain/jogos/domino';
import { ESCONDIDAS_PARA_DOBRAR, PARTES, PARTES_DO_CHUTE } from '@/domain/jogos/forca';
import { lerRegras, type RegrasZas } from '@/domain/jogos/zas';
import { ESCREVER_MS, FORMATOS_DE_SALA, type JogoDeSala } from '@/domain/sala';

/** Como se joga, em poucas linhas. O que está aqui é o que o código faz (src/domain/jogos). */
const REGRAS: Record<Exclude<JogoDeSala, 'zas'>, React.ReactNode[]> = {
  domino: [
    'Cada um recebe sete pedras. A primeira rodada abre com a maior carroça; depois, abre quem ganhou.',
    'Na sua vez, encoste uma pedra numa das pontas, com o mesmo número.',
    'Quem não tem pedra que sirva compra até ter; sem monte, passa. Isso acontece sozinho.',
    <>
      Ganha quem ficar sem pedras. {BATIDAS.simples.nome}: {BATIDAS.simples.pontos} ponto. Com carroça: {BATIDAS.carroca.pontos}. Lá e lô, com uma pedra que servia nas duas
      pontas: {BATIDAS['la-e-lo'].pontos}. Cruzada, com carroça nas duas pontas: {BATIDAS.cruzada.pontos}.
    </>,
    'Se ninguém tem o que jogar, o jogo fecha: a mão com menos pontos leva 1. Se empatar, ninguém leva.',
    'Em duplas, quem senta de frente joga junto, e os pontos são dos dois.',
  ],
  pife: [
    'São dois baralhos, sem curinga (com mais de seis pessoas, três). Cada um recebe nove cartas.',
    <>
      <b>Trinca:</b> três ou quatro cartas do mesmo número, todas de naipes diferentes. <b>Sequência:</b> três ou mais seguidas do mesmo naipe. O ás vem antes do 2 ou depois
      do rei.
    </>,
    'Na sua vez, compre uma carta, do monte ou a última do lixo, e depois descarte uma.',
    'Bate quem arrumar as nove cartas em trincas e sequências: 1 ponto. Com as dez, sem descartar: 2 pontos.',
    'Se a carta que alguém jogou no lixo fecha o seu jogo, dá para bater com ela mesmo fora da sua vez, até o próximo comprar.',
    'Quando o monte acaba, o lixo é embaralhado e vira monte.',
  ],
  forca: [
    'A palavra e o boneco são de todos. Cada um risca com a caneta da sua cor, e a dica fica no alto da folha.',
    'Na sua vez, diga uma letra. Acertou, jogue de novo. Errou, o boneco ganha uma parte e a vez passa. Quem diz A acha também Á e Ã, e quem diz C acha Ç.',
    <>
      Quem completa a palavra leva 1 ponto. Dá para chutar a palavra inteira: com {ESCONDIDAS_PARA_DOBRAR} letras diferentes ou mais ainda escondidas, vale 2. Chute errado custa{' '}
      {PARTES_DO_CHUTE} partes do boneco.
    </>,
    `São ${PARTES} partes. Com o boneco pronto, a rodada acaba e ninguém leva.`,
    `Se a turma põe as palavras, cada rodada é de uma pessoa, que tem ${ESCREVER_MS / 1000} segundos para escrever. Se ninguém adivinhar, o ponto é dela.`,
  ],
};

/** O Zás muda com as regras que a sala escolheu (Configurar regras). */
function regrasDoZas(r: RegrasZas): React.ReactNode[] {
  return [
    'Em cada uma das quatro cores há cartas do 0 ao 9, o +2, o bloqueio e o inverte; além delas, o coringa e o +4. Cada um recebe sete.',
    'Na sua vez, jogue uma carta da cor que vale ou do mesmo número ou símbolo: +2 em cima de +2, bloqueio em cima de bloqueio.',
    'O coringa e o +4 vão em cima de qualquer carta, e quem joga escolhe a cor que passa a valer.',
    <>
      O <b>bloqueio</b> faz o próximo perder a vez. O <b>inverte</b> vira o sentido do jogo, que as setas em volta da mesa mostram; em dois, ele bloqueia.
    </>,
    r.acumula ? (
      <>
        O +2 e o +4 <b>acumulam</b>: o próximo responde com outro (+2 em cima de +2, +4 em cima de qualquer um) ou compra tudo e perde a vez.
      </>
    ) : (
      'O +2 e o +4 não acumulam: o próximo compra duas ou quatro e perde a vez.'
    ),
    ...(r.zeroRoda
      ? [
          <>
            Quem joga o <b>0</b> faz todas as mãos andarem uma casa, no sentido do jogo: cada um fica com a de quem jogava antes dele.
          </>,
        ]
      : []),
    ...(r.seteTroca
      ? [
          <>
            Quem joga o <b>7</b> troca de mão com quem escolher.
          </>,
        ]
      : []),
    'Sem o que jogar, compre uma. Se ela servir, dá para jogar na hora; senão, a vez passa.',
    'Ganha a rodada quem ficar sem cartas: 1 ponto. Quando o monte acaba, as cartas da mesa são embaralhadas e viram monte.',
  ];
}

/** `regras`: as do Zás, escolhidas na sala. Sem elas, as de sempre. */
export function Regras({ jogo, regras }: { jogo: JogoDeSala; regras?: RegrasZas }) {
  const lista = jogo === 'zas' ? regrasDoZas(lerRegras(regras)) : REGRAS[jogo];
  return (
    <ul className="grid list-disc gap-2 pl-5 leading-snug marker:text-current">
      {lista.map((r, i) => (
        <li key={i}>{r}</li>
      ))}
      <li>
        Com mais de uma pessoa na mesa, cada um tem {FORMATOS_DE_SALA[jogo].vezMs / 1000} segundos por jogada. Quem demora mais fica como ausente, e o computador joga por ele até
        voltar.
      </li>
    </ul>
  );
}
