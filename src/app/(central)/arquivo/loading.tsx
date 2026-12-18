import { Esqueleto, Osso, OssoLista } from '@/components/esqueleto';

export default function CarregandoArquivo() {
  return (
    <main className="conteudo respiro">
      <Esqueleto texto="Abrindo o arquivo…">
        <Osso className="h-9 w-40" />
        <OssoLista className="mt-6 max-w-4xl" quantas={6} />
      </Esqueleto>
    </main>
  );
}
