import { FrenteCarta, VersoCarta } from '@/components/carta-baralho';
import { Bandeira, Mina, Produto } from '@/components/desenhos';
import { Telhado } from '@/components/telhado';
import { Titulo, TituloPixel } from '@/components/titulo';
import type { ChaveJogo } from '@/domain/catalogo';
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

const CAPAS: Record<ChaveJogo, { resumo: string; titulo: React.ReactNode; capa: React.ReactNode }> = {
  'jogo-pixel': {
    resumo: 'Resgate de helicóptero no meio da tempestade, em seis fases. Por Weslle Lacerda.',
    titulo: <TituloPixel altura="1.25rem" className="mt-0.5 mb-2.5" />,
    // eslint-disable-next-line @next/next/no-img-element -- arte em pixels ampliada sem suavizar: o otimizador borraria.
    capa: <img src={capaPixel.src} alt="" className="capa object-cover [image-rendering:pixelated]" />,
  },
  'campo-minado': {
    resumo: 'Abra o campo sem tocar nas minas.',
    titulo: <Titulo nome="campo-minado" altura="1.75rem" />,
    capa: <CapaCampo />,
  },
  paciencia: {
    resumo: 'O baralho de sempre, com o rei na poltrona.',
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
  'casa-cheia': {
    resumo: 'Junte produtos iguais até mobiliar a casa.',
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
