/**
 * Os avatares do perfil: desenhos das peças dos próprios jogos, cada um sobre uma cor da marca. O desenho fica em
 * src/components/avatar.tsx; aqui, só a lista e o nome de cada um (para o leitor de tela e para a escolha no perfil).
 */
export const AVATARES = ['bola', 'domino', 'as', 'coroa', 'helicoptero', 'bandeira', 'casa', 'trofeu', 'estrela', 'controle', 'letra', 'mina'] as const;

export type Avatar = (typeof AVATARES)[number];

export const NOME_AVATAR: Record<Avatar, string> = {
  bola: 'Bola de bingo',
  domino: 'Pedra de dominó',
  as: 'Ás de espadas',
  coroa: 'Coroa do rei',
  helicoptero: 'Helicóptero',
  bandeira: 'Bandeira do campo minado',
  casa: 'Casa cheia',
  trofeu: 'Troféu',
  estrela: 'Estrela',
  controle: 'Controle',
  letra: 'Letra da forca',
  mina: 'Mina',
};

export const ehAvatar = (x: unknown): x is Avatar => typeof x === 'string' && (AVATARES as readonly string[]).includes(x);

/** As iniciais de quem ainda não escolheu: "Maria Clara Souza" → "MS". */
export function iniciais(nome: string) {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return '?';
  const primeira = partes[0][0];
  const ultima = partes.length > 1 ? partes[partes.length - 1][0] : '';
  return (primeira + ultima).toLocaleUpperCase('pt-BR');
}

/** A cor das iniciais, sempre a mesma para o mesmo nome. */
export function corDasIniciais(nome: string) {
  let h = 0;
  for (const c of nome) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return CORES_INICIAIS[h % CORES_INICIAIS.length];
}

const CORES_INICIAIS = [
  { fundo: '#312783', letra: '#ffffff' },
  { fundo: '#e30613', letra: '#ffffff' },
  { fundo: '#f2b705', letra: '#1f1960' },
  { fundo: '#ecebf6', letra: '#312783' },
  { fundo: '#1f1960', letra: '#f2b705' },
] as const;
