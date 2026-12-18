'use client';

import { useRouter } from 'next/navigation';
import { Icone } from './icones';

/** Sair: na barra, só o ícone da porta (o nome fica para o leitor de tela e para a dica do mouse). */
export function BotaoSair({ className = '', soIcone = false }: { className?: string; soIcone?: boolean }) {
  const router = useRouter();
  return (
    <button
      type="button"
      title="Sair"
      aria-label={soIcone ? 'Sair' : undefined}
      className={className}
      onClick={async () => {
        await fetch('/api/sair', { method: 'POST' }).catch(() => {});
        router.replace('/entrar');
      }}
    >
      <Icone nome="sair" className="size-5" />
      {!soIcone && 'Sair'}
    </button>
  );
}
