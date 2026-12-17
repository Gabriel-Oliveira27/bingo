import { BATIDAS } from '@/domain/jogos/domino';
import { FORMATOS_DE_SALA, type JogoDeSala } from '@/domain/sala';

/** Como se joga, em poucas linhas. O que está aqui é o que o código faz (src/domain/jogos). */
const REGRAS: Record<JogoDeSala, React.ReactNode[]> = {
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
    'São dois baralhos, sem curinga. Cada um recebe nove cartas.',
    <>
      <b>Trinca:</b> três ou quatro cartas do mesmo número, todas de naipes diferentes. <b>Sequência:</b> três ou mais seguidas do mesmo naipe. O ás vem antes do 2 ou depois
      do rei.
    </>,
    'Na sua vez, compre uma carta, do monte ou a última do lixo, e depois descarte uma.',
    'Bate quem arrumar as nove cartas em trincas e sequências: 1 ponto. Com as dez, sem descartar: 2 pontos.',
    'Se a carta que alguém jogou no lixo fecha o seu jogo, dá para bater com ela mesmo fora da sua vez, até o próximo comprar.',
    'Quando o monte acaba, o lixo é embaralhado e vira monte.',
  ],
};

export function Regras({ jogo }: { jogo: JogoDeSala }) {
  return (
    <ul className="grid list-disc gap-2 pl-5 leading-snug marker:text-current">
      {REGRAS[jogo].map((r, i) => (
        <li key={i}>{r}</li>
      ))}
      <li>
        Com mais de uma pessoa na mesa, cada um tem {FORMATOS_DE_SALA[jogo].vezMs / 1000} segundos por jogada. Quem demora mais fica como ausente, e o computador joga por ele até
        voltar.
      </li>
    </ul>
  );
}
