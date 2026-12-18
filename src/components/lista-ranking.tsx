import { Avatar } from '@/components/avatar';
import { Icone } from '@/components/icones';
import type { Avatar as ChaveAvatar } from '@/domain/avatares';
import type { LinhaRanking } from '@/domain/placar';

const MEDALHA = [
  { fundo: '#f2b705', borda: '#c99400', letra: '#1f1960' },
  { fundo: '#d5d6e6', borda: '#a3a5c2', letra: '#1f1960' },
  { fundo: '#e39a5d', borda: '#b86d31', letra: '#ffffff' },
];

/** O número da posição; os três primeiros numa medalha. */
function Posicao({ n }: { n: number }) {
  const m = MEDALHA[n - 1];
  if (!m) return <span className="w-8 text-center font-black text-tinta/70 tabular-nums">{n}</span>;
  return (
    <svg viewBox="0 0 32 32" className="size-8 flex-none" role="img" aria-label={`${n}º lugar`}>
      <path d="M9 2h5l3 8h-5zM23 2h-5l-3 8h5z" fill={n === 1 ? '#e30613' : '#312783'} />
      <circle cx="16" cy="19" r="11" fill={m.borda} />
      <circle cx="16" cy="18" r="9.5" fill={m.fundo} />
      <text x="16" y="22.5" textAnchor="middle" fontSize="12" fontWeight="900" fill={m.letra} fontFamily="var(--font-montserrat), Arial, sans-serif">
        {n}
      </text>
    </svg>
  );
}

type Props = {
  linhas: LinhaRanking[];
  avatares: Record<number, ChaveAvatar>;
  /** A chave de quem está olhando, para marcar a linha. */
  minha?: string;
  limite?: number;
  /** Compacto: o cartão do início. */
  compacto?: boolean;
  className?: string;
};

/** As pessoas por vitórias: posição, avatar, nome e quantas ganhou. A primeira leva a coroa. */
export function ListaRanking({ linhas, avatares, minha, limite = linhas.length, compacto = false, className = '' }: Props) {
  return (
    <ol className={`grid grid-cols-[minmax(0,1fr)] ${className}`}>
      {linhas.slice(0, limite).map((l, i) => {
        const souEu = l.chave === minha;
        return (
          <li
            key={l.chave}
            className={`flex items-center gap-3 border-b-2 border-azul-claro last:border-b-0 ${compacto ? 'px-1 py-1.5' : 'px-2 py-2.5'} ${souEu ? 'rounded-[10px] bg-azul-claro' : ''}`}
          >
            <Posicao n={i + 1} />
            <Avatar avatar={l.jogador.id !== null ? (avatares[l.jogador.id] ?? null) : null} nome={l.jogador.nome} tamanho={compacto ? 30 : 38} />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-bold text-azul">
                {l.jogador.nome}
                {souEu && <span className="ml-1.5 text-xs font-extrabold text-vermelho">você</span>}
              </span>
              {!compacto && (
                <span className="block text-sm text-tinta/70">
                  {l.partidas} {l.partidas === 1 ? 'partida' : 'partidas'}
                  {l.jogador.id === null && ' · sem usuário'}
                </span>
              )}
            </span>
            {/* No cartão do início, numa linha só: a lista fica baixa. */}
            {/* No celular, um troféu pequeno no lugar da palavra: sobra espaço para o nome. */}
            <span className={compacto ? 'flex items-center gap-1 whitespace-nowrap' : 'text-right'}>
              {compacto && <Icone nome="trofeu" className="size-3.5 text-tinta/55 sm:hidden" />}
              <span className={`${compacto ? '' : 'block'} font-black text-azul tabular-nums`}>{l.vitorias}</span>
              <span className={`${compacto ? 'max-sm:sr-only' : 'block'} text-xs font-semibold text-tinta/70`}>{l.vitorias === 1 ? 'vitória' : 'vitórias'}</span>
            </span>
            {/* O mesmo espaço em todas as linhas, para os números ficarem alinhados. */}
            <span className="w-5 flex-none">{i === 0 && l.vitorias > 0 && <Icone nome="coroa" className="size-5 text-ouro" />}</span>
          </li>
        );
      })}
    </ol>
  );
}
