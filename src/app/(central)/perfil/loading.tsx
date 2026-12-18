import { Esqueleto, Osso } from '@/components/esqueleto';

export default function CarregandoPerfil() {
  return (
    <main className="conteudo pagina">
      <Esqueleto texto="Abrindo o perfil…">
        <Osso className="h-9 w-48" />
        <div className="mt-6 grid grid-cols-[minmax(0,1fr)] items-start gap-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(20rem,1fr)]">
          <div className="grid gap-4">
            <div className="flex items-center gap-4">
              <Osso className="size-20 rounded-full" />
              <div className="grid flex-1 gap-2">
                <Osso className="h-6 w-48" />
                <Osso className="h-4 w-32" />
              </div>
            </div>
            <div className="grid grid-cols-4 gap-3 sm:grid-cols-6">
              {Array.from({ length: 12 }, (_, i) => (
                <Osso key={i} className="aspect-square rounded-full" />
              ))}
            </div>
          </div>
          <Osso className="h-72 rounded-[24px]" />
        </div>
      </Esqueleto>
    </main>
  );
}
