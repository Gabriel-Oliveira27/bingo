/**
 * Os avatares do perfil: mascotes, peças de fliperama e peças dos próprios jogos, cada um sobre uma cor da marca. O
 * desenho fica em src/components/avatar.tsx; aqui, só a lista, o nome de cada um (para o leitor de tela e para a
 * escolha no perfil) e os grupos da escolha. A chave fica gravada no banco: avatar novo entra no fim, e nenhuma chave muda.
 */
export const AVATARES = [
  'bola',
  'domino',
  'as',
  'coroa',
  'helicoptero',
  'bandeira',
  'casa',
  'trofeu',
  'estrela',
  'controle',
  'letra',
  'mina',
  'robo',
  'astronauta',
  'gato',
  'coruja',
  'tucano',
  'onca',
  'pinguim',
  'ficha',
  'fliperama',
  'joystick',
  'cartucho',
  'fita',
  'vida',
  'foguete',
  'capacete',
  'boia',
] as const;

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
  robo: 'Robô',
  astronauta: 'Astronauta',
  gato: 'Gato de fone',
  coruja: 'Coruja da madrugada',
  tucano: 'Tucano',
  onca: 'Onça',
  pinguim: 'Pinguim',
  ficha: 'Ficha do fliperama',
  fliperama: 'Fliperama',
  joystick: 'Joystick',
  cartucho: 'Cartucho',
  fita: 'Fita cassete',
  vida: 'Vida extra',
  foguete: 'Foguete',
  capacete: 'Capacete do piloto',
  boia: 'Boia salva-vidas',
};

/** A escolha no perfil, em grupos. Cada avatar está em um só, e a ordem alterna as cores de fundo. */
export const GRUPOS_AVATAR: readonly { titulo: string; avatares: readonly Avatar[] }[] = [
  { titulo: 'Mascotes', avatares: ['robo', 'astronauta', 'gato', 'coruja', 'tucano', 'onca', 'pinguim'] },
  { titulo: 'Arcade', avatares: ['ficha', 'fliperama', 'joystick', 'cartucho', 'fita', 'vida', 'foguete'] },
  {
    titulo: 'Dos jogos',
    avatares: ['bola', 'domino', 'as', 'coroa', 'helicoptero', 'capacete', 'boia', 'bandeira', 'casa', 'trofeu', 'estrela', 'controle', 'letra', 'mina'],
  },
];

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
