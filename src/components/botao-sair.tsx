'use client';

import { useRouter } from 'next/navigation';
import { Icone } from './icones';

export function BotaoSair({ className = '' }: { className?: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      className={`inline-flex items-center gap-1.5 font-bold ${className}`}
      onClick={async () => {
        await fetch('/api/sair', { method: 'POST' }).catch(() => {});
        router.replace('/entrar');
      }}
    >
      Sair
      <Icone nome="sair" className="size-4" />
    </button>
  );
}
