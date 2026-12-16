import Link from 'next/link';
import { FrenteCarta, VersoCarta } from '@/components/carta-baralho';
import { Bandeira, Enfeite, Produto } from '@/components/desenhos';
import { Titulo, TituloPixel } from '@/components/titulo';
import { CHAVES_JOGOS, type ChaveJogo } from './catalogo';
import capaPixel from './jogo-pixel/capa.png';

/** Um pedaço de campo: neve em volta, dois números e o enfeite que apareceu. */
const CAMPO = [
  { neve: true, raio: 'var(--raio) var(--raio) 0 0' },
  { neve: true, raio: '0 var(--raio) var(--raio) 0', bandeira: true },
  { n: 1 },
  { neve: true, raio: '0' },
  { n: 2 },
  { n: 1 },
  { neve: true, raio: '0 0 0 var(--raio)', beira: true },
  { neve: true, raio: 'var(--raio) var(--raio) var(--raio) 0', beira: true, enfeite: true },
  { n: 1 },
];
const REI_DE_COPAS = 12;
const AS_DE_ESPADAS = 39;

const CAPAS: Record<ChaveJogo, { resumo: string; capa: React.ReactNode }> = {
  'campo-minado': {
    resumo: 'Limpe a neve sem quebrar os enfeites escondidos.',
    capa: (
      <div className="capa capa-campo">
        {CAMPO.map((c, i) => (
          <span key={i} className="casinha" data-neve={!!c.neve} data-beira={!!c.beira} data-n={c.n} style={{ borderRadius: c.raio }}>
            {c.n && <span>{c.n}</span>}
            {c.bandeira && <Bandeira className="casinha-desenho" />}
            {c.enfeite && <Enfeite className="casinha-desenho" />}
          </span>
        ))}
      </div>
    ),
  },
  paciencia: {
    resumo: 'O baralho de sempre, com o rei na poltrona.',
    capa: (
      <div className="capa capa-cartas">
        <span className="carta" style={{ rotate: '-20deg' }}>
          <VersoCarta />
        </span>
        <span className="carta">
          <FrenteCarta carta={AS_DE_ESPADAS} />
        </span>
        <span className="carta" style={{ rotate: '20deg' }}>
          <FrenteCarta carta={REI_DE_COPAS} />
        </span>
      </div>
    ),
  },
  'casa-cheia': {
    resumo: 'Junte produtos iguais até mobiliar a casa.',
    capa: (
      <div className="capa capa-casa">
        {[
          [7, '#cfe8ff'],
          [5, '#f9adb1'],
          [4, '#bfb9e8'],
          [8, '#f2b705'],
        ].map(([nivel, fundo]) => (
          <span key={nivel} style={{ '--fundo': fundo } as React.CSSProperties}>
            <Produto nivel={Number(nivel)} className="size-8" />
          </span>
        ))}
      </div>
    ),
  },
  'jogo-pixel': {
    resumo: 'Resgate de helicóptero no meio da tempestade. Por Weslle Lacerda.',
    // eslint-disable-next-line @next/next/no-img-element -- arte em pixels ampliada sem suavizar: o otimizador borraria.
    capa: <img src={capaPixel.src} alt="" className="capa rounded-[7px] object-cover [image-rendering:pixelated]" />,
  },
};

/** Os jogos de uma pessoa só, para quem está esperando o bingo começar. */
export function Passatempos() {
  return (
    <ul className="grid gap-5 sm:grid-cols-[repeat(auto-fill,minmax(min(100%,19rem),1fr))]">
      {CHAVES_JOGOS.map((chave) => (
        <li key={chave}>
          <Link href={`/jogos/${chave}`} className="flex h-full flex-col rounded-[24px] bg-white/10 p-6 hover:bg-white/20">
            <div aria-hidden className="grid h-44 place-items-center">
              <div className="scale-[1.75]">{CAPAS[chave].capa}</div>
            </div>
            <div className="mt-4">
              {chave === 'jogo-pixel' ? <TituloPixel altura="1.400rem" className="mt-[0.3rem] mb-4" /> : <Titulo nome={chave} altura="2.200rem" />}
              <span className="mt-2 block leading-snug text-white/90">{CAPAS[chave].resumo}</span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
