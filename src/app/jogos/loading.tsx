import { Esqueleto, Osso } from '@/components/esqueleto';

/** Um jogo abrindo: a barra fina, e no palco azul uma faixa que corre até ele chegar. */
export default function CarregandoJogo() {
  return (
    <div className="pagina-jogo no-vermelho">
      <div className="bg-azul">
        <div className="fita h-1.5" />
        <div className="conteudo barra">
          <Osso escuro className="h-5 w-20" />
          <Osso escuro className="ml-2 h-8 w-36 rounded-full" />
          <Osso escuro className="ml-auto size-8 rounded-full" />
        </div>
      </div>
      <Esqueleto texto="Abrindo o jogo…" className="grid flex-1 place-items-center">
        <span aria-hidden className="block h-1.5 w-40 overflow-hidden rounded-full bg-white/15">
          <span className="indeterminado block h-full w-1/3 rounded-full bg-ouro" />
        </span>
      </Esqueleto>
    </div>
  );
}
