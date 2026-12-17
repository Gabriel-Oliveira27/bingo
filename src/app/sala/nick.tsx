'use client';

import { useEffect, useState } from 'react';
import { TAMANHO_NICK } from '@/domain/sala';
import { guardar, ler } from '../jogos/partida';

const ehTexto = (x: unknown): x is string => typeof x === 'string';

/** O nick guardado neste aparelho; na primeira vez, o sugerido (o primeiro nome de quem tem usuário). */
export function useNick(sugerido: string) {
  const [nick, setNick] = useState(sugerido);
  useEffect(() => {
    const guardado = ler('nick', ehTexto);
    if (guardado) setNick(guardado);
  }, []);
  return [nick, setNick, () => guardar('nick', nick.trim())] as const;
}

export function CampoNick({ nick, aoMudar, autoFocus }: { nick: string; aoMudar: (nick: string) => void; autoFocus?: boolean }) {
  return (
    <label className="grid gap-1.5 text-sm font-bold text-azul">
      Seu nick
      <input
        name="nick"
        className="campo text-base"
        value={nick}
        onChange={(e) => aoMudar(e.target.value)}
        maxLength={TAMANHO_NICK}
        placeholder="Como a turma te conhece"
        autoComplete="nickname"
        spellCheck={false}
        enterKeyHint="go"
        required
        autoFocus={autoFocus}
      />
    </label>
  );
}
