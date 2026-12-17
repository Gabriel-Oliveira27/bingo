'use client';

import { useRouter } from 'next/navigation';
import { Icone } from './icones';

export function BotaoSair({ className = '' }: { className?: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      title="Sair"
      className={className}
      onClick={async () => {
        await fetch('/api/sair', { method: 'POST' }).catch(() => {});
        router.replace('/entrar');
      }}
    >
      <Icone nome="sair" className="size-4.5" />
      Sair
    </button>
  );
}
