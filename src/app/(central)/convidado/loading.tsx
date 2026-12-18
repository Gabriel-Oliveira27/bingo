import { Esqueleto, Osso, OssoCartoes } from '@/components/esqueleto';

/** O início chegando: o título, o destaque e o ranking, e uma fileira de jogos. */
export default function CarregandoConvidado() {
  return (
    <main className="conteudo pagina">
      <Esqueleto texto="Abrindo os jogos…">
        <Osso className="h-8 w-64" />
        <div className="inicio-topo" data-com-lado="true">
          <Osso className="h-[clamp(14rem,34vh,16.5rem)] rounded-[22px]" />
          <Osso className="h-[clamp(14rem,34vh,16.5rem)] rounded-[22px] max-lg:hidden" />
        </div>
        <div className="inicio-secao">
          <Osso className="mb-3 h-8 w-44" />
          <OssoCartoes quantos={5} />
        </div>
      </Esqueleto>
    </main>
  );
}
