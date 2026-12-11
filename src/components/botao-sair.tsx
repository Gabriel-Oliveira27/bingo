'use client';

import { useRouter } from 'next/navigation';

export function BotaoSair({ className = '' }: { className?: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      className={`text-sm font-bold underline-offset-4 hover:underline ${className}`}
      onClick={async () => {
        await fetch('/api/sair', { method: 'POST' });
        router.replace('/entrar');
      }}
    >
      Sair
    </button>
  );
}
