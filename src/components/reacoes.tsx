import type { Cara } from '@/domain/reacoes';

/**
 * As carinhas das reações, desenhadas aqui (48 × 48), para ficarem iguais em todo aparelho: emoji muda de um sistema para
 * outro. As cores vêm das classes .rc-* (sala.css).
 */

const Rosto = () => <circle cx="24" cy="24" r="20.5" className="rc-pele" />;

const DESENHOS: Record<Cara, React.ReactNode> = {
  festa: (
    <>
      <path d="M6.5 41.5 14.5 21.5 26.5 33.5Z" className="rc-ouro" />
      <path d="M9.8 33.2 14.8 38.2M12.4 26.7 21.3 35.6" className="rc-listra" />
      <ellipse cx="20.5" cy="27.5" rx="8.5" ry="3" transform="rotate(45 20.5 27.5)" className="rc-borda-ouro" />
      <path d="M22 21c1.5-5.5 6.5-6 7.5-12.5" className="rc-fita rc-fita-vermelha" />
      <path d="M27.5 26.5c5-1.5 8 2.5 13-1.5" className="rc-fita rc-fita-azul" />
      <rect x="31" y="11" width="4.5" height="4.5" rx="1" transform="rotate(25 33 13)" className="rc-azul" />
      <rect x="35" y="30.5" width="4" height="4" rx="1" transform="rotate(-20 37 32.5)" className="rc-verde" />
      <circle cx="40" cy="17" r="2.4" className="rc-vermelho" />
      <circle cx="21" cy="8" r="2.1" className="rc-verde" />
      <circle cx="42" cy="38" r="1.9" className="rc-ouro" />
    </>
  ),
  rindo: (
    <>
      <Rosto />
      <path d="M12.5 20.5q4-5 8 0M27.5 20.5q4-5 8 0" className="rc-traco" />
      <path d="M12 26.5h24a12 12 0 0 1-24 0Z" className="rc-cheio" />
      <path d="M15.8 35.4c3-2.8 13.4-2.8 16.4 0A12 12 0 0 1 15.8 35.4Z" className="rc-vermelho" />
    </>
  ),
  amei: (
    <>
      <path
        d="M24 41.5C10.5 33 5.5 25.5 5.5 18.5 5.5 12.5 10 8 15.5 8c3.9 0 6.8 2.2 8.5 5.4C25.7 10.2 28.6 8 32.5 8 38 8 42.5 12.5 42.5 18.5c0 7-5 14.5-18.5 23Z"
        className="rc-vermelho"
      />
      <path d="M11.5 16.5q1-4.5 5.5-5" className="rc-brilho" />
    </>
  ),
  surpresa: (
    <>
      <Rosto />
      <path d="M12 13.5q4-3.5 8.5-1.5M27.5 12q4.5-2 8.5 1.5" className="rc-traco" />
      <circle cx="17" cy="20.5" r="3.2" className="rc-cheio" />
      <circle cx="31" cy="20.5" r="3.2" className="rc-cheio" />
      <ellipse cx="24" cy="33" rx="4.6" ry="5.8" className="rc-cheio" />
    </>
  ),
  triste: (
    <>
      <Rosto />
      <path d="M12 17.5 19.5 14M28.5 14 36 17.5" className="rc-traco" />
      <circle cx="17" cy="22.5" r="2.7" className="rc-cheio" />
      <circle cx="31" cy="22.5" r="2.7" className="rc-cheio" />
      <path d="M16 35.5q8-7 16 0" className="rc-traco" />
    </>
  ),
  chorando: (
    <>
      <Rosto />
      <path d="M12 16.5 19.5 13.5M28.5 13.5 36 16.5" className="rc-traco" />
      <path d="M12.5 21.5q4.5 3 9 0M26.5 21.5q4.5 3 9 0" className="rc-traco" />
      <path d="M15 37.5q9-12 18 0Z" className="rc-cheio" />
      <path d="M15 25.5v14M33 25.5v14" className="rc-lagrima" />
    </>
  ),
};

export function CaraReacao({ cara, className = '' }: { cara: Cara; className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={`cara-reacao ${className}`} aria-hidden>
      {DESENHOS[cara]}
    </svg>
  );
}
