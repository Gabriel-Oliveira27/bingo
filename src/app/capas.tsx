import { Bola } from '@/components/bola';
import { Boneco } from '@/components/boneco';
import { FrenteCarta, VersoCarta } from '@/components/carta-baralho';
import { FrenteZas } from '@/components/carta-zas';
import { Bandeira, Mina, Produto } from '@/components/desenhos';
import { Pedra, VersoPedra } from '@/components/pedra';
import { Telhado } from '@/components/telhado';
import { Titulo, TituloPixel, TituloTexto } from '@/components/titulo';
import type { ChaveJogo } from '@/domain/catalogo';
import { NOMES_PADRAO, type ItemVitrine, type Nomes } from '@/domain/site';
import { vizinhas, type Campo } from '@/domain/jogos/campo-minado';
import { bordas, raioDe } from './jogos/campo-minado/bordas';
import capaPixel from './jogos/jogo-pixel/capa.png';

/* As capas são feitas do próprio material de cada jogo. Tudo em cqw: a capa é a mesma em qualquer tamanho. */

/** Um campo no meio da partida: `x` mina, `b` mina com bandeira, `.` fechada, espaço aberta. Os números saem da conta. */
const DESENHO = ['....  ..', '.b.   b.', '..b     ', '.x      ', '...   x.'];
const CAMPO: Campo = (() => {
  const letras = [...DESENHO.join('')];
  const formato = { colunas: 8, linhas: 5, minas: letras.filter((x) => 'xb'.includes(x)).length };
  return {
    ...formato,
    temMina: letras.map((x) => 'xb'.includes(x)),
    emVolta: letras.map((_, i) => vizinhas(formato, i).filter((v) => 'xb'.includes(letras[v])).length),
    casas: letras.map((x) => (x === 'b' ? 'bandeira' : x === '.' || x === 'x' ? 'fechada' : 'aberta')),
    situacao: 'jogando',
    explodiu: null,
  };
})();

function CapaCampo() {
  return (
    <div className="capa capa-campo">
      {CAMPO.casas.map((casa, i) => {
        const { cantos, beira, clara } = bordas(CAMPO, i);
        const fechada = casa !== 'aberta';
        // Uma mina aparece de enfeite na ponta, para o jogo se explicar sozinho.
        const mina = i === CAMPO.casas.length - 2;
        return (
          <span
            key={i}
            className="casinha"
            data-fechada={fechada && !mina}
            data-beira={fechada && !mina && beira}
            data-clara={clara}
            data-n={!fechada && CAMPO.emVolta[i] ? CAMPO.emVolta[i] : undefined}
            style={{ borderRadius: fechada ? raioDe(cantos) : undefined }}
          >
            {!fechada && CAMPO.emVolta[i] > 0 && <span>{CAMPO.emVolta[i]}</span>}
            {casa === 'bandeira' && <Bandeira className="casinha-desenho" />}
            {mina && <Mina className="casinha-desenho" />}
          </span>
        );
      })}
    </div>
  );
}

/** Verso, dama de paus, ás de espadas, rei de copas e valete de ouros (naipe × 13 + valor − 1). */
const LEQUE = [null, 37, 39, 12, 23];

/** 7 vermelho, 7 azul, +2 azul, coringa e +4: uma sequência que dá para jogar uma em cima da outra. */
const MAO_DO_ZAS = [7, 28, 40, 84, 88];
/** Três do mesmo número e três seguidas: os dois jeitos de fazer jogo no Pife. */
const JOGOS_DO_PIFE = [
  [6, 45, 32],
  [8, 9, 10],
];
/** Uma ponta de coluna do Spider, do rei ao nove, com as fechadas em cima. */
const COLUNAS_DO_SPIDER = [
  [null, null, 51, 50, 49],
  [null, 12, 11, 10, 9, 8],
  [null, null, null, 46],
  [null, 48, 47],
  [null, null, 7, 6],
];
/** Uma cobrinha de dominó: os dois números, o lugar e o giro de cada pedra, em larguras de pedra. */
const COBRINHA = [
  { lados: [6, 6], x: 1.15, y: 1.1, giro: 0 },
  { lados: [6, 4], x: 2.700, y: 1.1, giro: -90 },
  { lados: [4, 1], x: 4.750, y: 1.1, giro: -90 },
  { lados: [1, 1], x: 6.300, y: 1.1, giro: 0 },
  { lados: [1, 5], x: 6.300, y: 3.150, giro: 0 },
  { lados: [5, 3], x: 4.750, y: 3.650, giro: 90 },
];

const CAPAS: Record<ChaveJogo, { titulo: React.ReactNode; capa: React.ReactNode }> = {
  domino: {
    titulo: <Titulo nome="domino" altura="1.75rem" />,
    capa: (
      <div className="capa capa-domino">
        {COBRINHA.map(({ lados: [cima, baixo], x, y, giro }) => (
          <span key={`${cima}${baixo}`} style={{ left: `${x * 10.500 + 11}cqw`, top: `${y * 10.500 + 7}cqw`, rotate: `${giro}deg` }}>
            <Pedra cima={cima} baixo={baixo} />
          </span>
        ))}
        <span style={{ left: '20cqw', top: '48cqw', rotate: '-12deg' }}>
          <VersoPedra />
        </span>
        <span style={{ left: '35cqw', top: '49cqw', rotate: '7deg' }}>
          <VersoPedra />
        </span>
      </div>
    ),
  },
  pife: {
    titulo: <Titulo nome="pife" altura="1.75rem" />,
    capa: (
      <div className="capa capa-pife">
        {JOGOS_DO_PIFE.map((jogo) => (
          <div key={jogo[0]}>
            {jogo.map((carta, i) => (
              <span key={carta} className="carta" style={{ rotate: `${(i - 1) * 7}deg`, translate: `0 ${Math.abs(i - 1) * 4}%` }}>
                <FrenteCarta carta={carta} />
              </span>
            ))}
          </div>
        ))}
      </div>
    ),
  },
  forca: {
    titulo: <Titulo nome="forca" altura="1.75rem" />,
    capa: (
      <div className="capa capa-forca papel">
        <Boneco partes={[1, 2, 2, 3]} />
        <p>
          {[...'SOF_'].map((letra, i) => (
            <span key={letra}>{letra !== '_' && <b data-caneta={[3, 1, 2][i]}>{letra}</b>}</span>
          ))}
        </p>
      </div>
    ),
  },
  zas: {
    titulo: <Titulo nome="zas" altura="1.75rem" />,
    capa: (
      <div className="capa capa-zas">
        {MAO_DO_ZAS.map((ficha, i) => (
          <span key={ficha} className="carta" style={{ rotate: `${(i - 2) * 11}deg`, translate: `${(i - 2) * 56}%` }}>
            <FrenteZas ficha={ficha} />
          </span>
        ))}
      </div>
    ),
  },
  'jogo-pixel': {
    titulo: <TituloPixel altura="1.25rem" className="mt-0.5 mb-2.5" />,
    // eslint-disable-next-line @next/next/no-img-element -- arte em pixels ampliada sem suavizar: o otimizador borraria.
    capa: <img src={capaPixel.src} alt="" className="capa object-cover [image-rendering:pixelated]" />,
  },
  'campo-minado': {
    titulo: <Titulo nome="campo-minado" altura="1.75rem" />,
    capa: <CapaCampo />,
  },
  paciencia: {
    titulo: <Titulo nome="paciencia" altura="1.75rem" />,
    capa: (
      <div className="capa capa-cartas">
        {LEQUE.map((carta, i) => (
          <span key={i} className="carta" style={{ rotate: `${(i - 2) * 11}deg`, translate: `${(i - 2) * 56}%` }}>
            {carta === null ? <VersoCarta /> : <FrenteCarta carta={carta} />}
          </span>
        ))}
      </div>
    ),
  },
  spider: {
    titulo: <Titulo nome="spider" altura="1.75rem" />,
    capa: (
      <div className="capa capa-spider">
        {COLUNAS_DO_SPIDER.map((coluna, n) => (
          <div key={n}>
            {coluna.map((carta, i) => (
              <span key={i} className="carta" data-fechada={carta === null}>
                {carta === null ? <VersoCarta /> : <FrenteCarta carta={carta} />}
              </span>
            ))}
          </div>
        ))}
      </div>
    ),
  },
  'casa-cheia': {
    titulo: <Titulo nome="casa-cheia" altura="1.75rem" />,
    capa: (
      <div className="capa capa-casa">
        <div>
          <Telhado />
          <div className="casa-paredes">
            {[9, 6, 3, 1, 5, 7, 2, 4].map((nivel) => (
              <span key={nivel} className="peca-miolo" data-nivel={nivel}>
                <Produto nivel={nivel} className="size-[74%]" />
              </span>
            ))}
          </div>
        </div>
      </div>
    ),
  },
};

export const capaDe = (chave: ChaveJogo) => CAPAS[chave];

/** O título no cartão: o desenho do jogo ou, se quem administra deu outro nome a ele, o nome em texto. */
export function tituloDoCartao(item: ItemVitrine, nomes: Nomes) {
  const trocado = nomes[item];
  if (item === 'bingo') return <span className="block text-[1.6rem] leading-tight font-black">{trocado ?? NOMES_PADRAO.bingo}</span>;
  return trocado ? <TituloTexto texto={trocado} altura="1.75rem" /> : CAPAS[item].titulo;
}

/** O bingo fora do destaque, num cartão do tamanho dos outros: uma bola de cada letra. */
export const CAPA_BINGO = {
  capa: (
    <div className="capa capa-bingo">
      {[7, 24, 46].map((n, i) => (
        <Bola key={n} numero={n} tamanho={i === 1 ? '30cqw' : '23cqw'} />
      ))}
    </div>
  ),
};
