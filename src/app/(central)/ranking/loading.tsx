import { Esqueleto, Osso, OssoAbas, OssoLista } from '@/components/esqueleto';

export default function CarregandoRanking() {
  return (
    <main className="conteudo pagina">
      <Esqueleto texto="Abrindo o ranking…">
        <Osso className="h-9 w-48" />
        <Osso className="mt-8 h-6 w-40" />
        <OssoAbas className="mt-3" />
        <OssoLista className="mt-3 max-w-2xl" quantas={6} />
      </Esqueleto>
    </main>
  );
}
