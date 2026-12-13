import Link from 'next/link';
import { FrenteCarta, VersoCarta } from '@/components/carta-baralho';
import { Bandeira, Enfeite, Produto } from '@/components/desenhos';
import { Titulo } from '@/components/titulo';
import { CHAVES_JOGOS, type ChaveJogo } from './jogos/catalogo';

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
};

/** Os jogos de uma pessoa só, na tela inicial: para quem está esperando o bingo começar. */
export function Passatempos({ className = '' }: { className?: string }) {
  return (
    <section aria-labelledby="t-passatempos" className={className}>
      <h2 id="t-passatempos" className="text-xl font-extrabold text-azul">
        Para passar o tempo
      </h2>
      <ul className="mt-4 grid gap-3 sm:max-lg:grid-cols-2">
        {CHAVES_JOGOS.map((chave) => (
          <li key={chave}>
            <Link href={`/jogos/${chave}`} className="flex h-full items-center gap-4 rounded-[18px] bg-azul p-3.5 text-white hover:bg-[#2a2172]">
              <div aria-hidden>{CAPAS[chave].capa}</div>
              <div className="min-w-0">
                <Titulo nome={chave} altura="1.550rem" />
                <span className="mt-1 block text-sm leading-snug text-white/90">{CAPAS[chave].resumo}</span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
