import { Esqueleto, OssoAbas, OssoLista } from '@/components/esqueleto';

/** Uma aba da administração chegando: o título e as abas ficam (estão no layout); só o conteúdo espera. */
export default function CarregandoAdmin() {
  return (
    <Esqueleto texto="Abrindo…" className="mt-6 max-w-5xl">
      <OssoAbas />
      <OssoLista className="mt-4" quantas={6} />
    </Esqueleto>
  );
}
