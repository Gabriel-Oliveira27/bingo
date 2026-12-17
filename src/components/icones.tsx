/** Ícones de traço (grade de 24), todos com a mesma espessura. São decorativos: o texto ou o aria-label fica no botão. */
const DESENHOS = {
  cartela: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2M14 18v2M18 18h2v2h-2z',
  globo: 'M12 3a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15zM12 3c-3 2-4.2 4.5-4.2 7.5S9 16 12 18c3-2 4.2-4.5 4.2-7.5S15 5 12 3zM4.5 10.5h15M8 21h8M12 18v3',
  central: 'M4 20V10M10 20V4M16 20v-7M21 20H3',
  ajustes: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5',
  lapis: 'M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19zM14.5 6.5l3 3',
  lixeira: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5',
  sair: 'M14 4H6v16h8M11 12h10M17.5 8.5 21 12l-3.5 3.5',
  olho: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  olhoFechado: 'M4 4l16 16M9.5 6A9 9 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-3 3.7M6.3 7.7A17 17 0 0 0 2.5 12S6 18.5 12 18.5a9 9 0 0 0 4-.9M10 10a3 3 0 0 0 4 4',
  mais: 'M5 12h.01M12 12h.01M19 12h.01',
  telaCheia: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
  papel: 'M6 3h8l4 4v14H6zM14 3v4h4M9 11h6v6.5H9zM12 11v6.5M9 14.2h6',
  celular: 'M7 2.5h10v19H7zM11 18.5h2',
  pessoas: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-3.5 2.8-6 6.5-6s6.5 2.5 6.5 6M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14.5c2.2.8 3.5 2.8 3.5 5.5',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  fechar: 'M6 6l12 12M18 6L6 18',
  direita: 'M5 12h14M13 6l6 6-6 6',
  esquerda: 'M19 12H5M11 6l-6 6 6 6',
  som: 'M4 9.5v5h3.5L12 19V5L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11',
  mudo: 'M4 9.5v5h3.5L12 19V5L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5',
  relogio: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM12 7.5V12l3 2',
  jogar: 'M7 4.5v15l12-7.5z',
  helicoptero: 'M6 4.5h14M13 4.5v3M8 14c0-3.8 2-6.5 5.5-6.5S20 10 20 13c0 1.9-1 3-3 3h-6.5C8.7 16 8 15.3 8 14zM8 12.5 3 11V8.5M9.5 19.5h9.5M12 16v3.5M16 16v3.5M14.5 11v2H20',
  poltrona: 'M6 11V8a2.5 2.5 0 0 1 2.5-2.5h7A2.5 2.5 0 0 1 18 8v3M7 14.5v-2a2 2 0 1 0-3 1.7V18.5h16v-4.3a2 2 0 1 0-3-1.7v2zM6 18.5v2M18 18.5v2',
  administrar: 'M12 3l7.5 3v5.5c0 4.5-3 7.8-7.5 9.5-4.5-1.7-7.5-5-7.5-9.5V6zM8.8 12l2.3 2.3 4.2-4.5',
  usuarioNovo: 'M10 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3.5 20c0-3.5 2.8-6 6.5-6 1.3 0 2.5.3 3.5.9M18 14v6M15 17h6',
  chave: 'M8.5 19a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM11.4 12.2 19.5 4M16 7.5l2.5 2.5M13.5 10l2 2',
  copiar: 'M9 9h11v11H9zM5.5 15H4V4h11v1.5',
  pausa: 'M8 5v14M16 5v14',
  novaRodada: 'M20 12a8 8 0 1 1-2.5-5.8M20 3.5V8h-4.5',
  encerrar: 'M12 3v8M6.5 6.5a8 8 0 1 0 11 0',
  arquivo: 'M3.5 4.5h17v5h-17zM5 9.5V20h14V9.5M10 13h4',
  baixar: 'M12 4v11M7 10.5l5 5 5-5M4.5 20h15',
  bandeira: 'M6 21V3.5l12 5-12 5M3.5 21h5',
  baralho: 'M4.5 7.5l8-2.2 3.5 13-8 2.2zM13 6.5l1-3 7.5 2.2-3.2 11.8-1.5-.4M9.5 10.5v4',
  domino: 'M7 2.5h10v19H7zM7 12h10M12 7.2h.01M9.800 17.500h.01M14.200 15.500h.01',
  leque: 'M8.500 8.500l7-1.500 3 13-7 1.500zM8.700 9.500 4 11.500l4.500 10 3-1.300M15.700 8l2.800-.200 2.500 1.200-1.800 8.500',
  forca: 'M3.5 21h9M6.5 21V3h9.500v3M6.500 7.500 11 3M16 6a2.300 2.300 0 1 0 0 4.600 2.300 2.300 0 0 0 0-4.600zM16 10.600v5M12.800 12.800h6.400M16 15.600l-2.600 4M16 15.600l2.600 4',
  aranha: 'M12 9.500a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM10 9.700V8a2 2 0 1 1 4 0v1.700M8.200 12 4.500 10V6.500M8 14H3.500M8.800 16 5 18.500V21M15.800 12l3.700-2V6.500M16 14h4.500M15.200 16l3.800 2.500V21',
  menu: 'M4 7h16M4 12h16M4 17h16',
  abaixo: 'M6 9.500l6 6 6-6',
  convidar: 'M14 4h6v6M20 4l-8.500 8.500M18 14v5.500H4.500V6H10',
  apagar: 'M8.500 5.500H21v13H8.500L2.500 12zM12 9.500l5 5M17 9.500l-5 5',
  desfazer: 'M4 9h10a5.5 5.5 0 0 1 0 11H8M8.5 4.5 4 9l4.5 4.5',
  dica: 'M9.5 18h5M10.5 21h3M12 3a6.2 6.2 0 0 0-3.7 11.2c.8.6 1.2 1.3 1.2 2.3V15h5v1.5c0-1 .4-1.7 1.2-2.3A6.2 6.2 0 0 0 12 3z',
  inicio: 'M3.5 11.5 12 4l8.5 7.5M6 9.5V20h12V9.5M10 20v-6h4v6',
  passatempos:
    'M7 7.5h10a4.5 4.5 0 0 1 4.4 3.6l.8 4.4a2.4 2.4 0 0 1-4.1 2.100L16 15.500H8l-2.100 2.100a2.400 2.400 0 0 1-4.100-2.100l.8-4.400A4.500 4.500 0 0 1 7 7.500zM8 10v3M6.500 11.500h3M15 10.500h.01M17.500 12.700h.01',
  presente: 'M4 11h16v10H4zM3 7h18v4H3zM12 7v14M12 7C10 7 7 6.5 7 4.5S10.5 2.5 12 7c1.5-4.5 5-4.5 5-2.5S14 7 12 7z',
} as const;

export type NomeIcone = keyof typeof DESENHOS;

export function Icone({ nome, className = 'size-5' }: { nome: NomeIcone; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`flex-none ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={nome === 'mais' ? 3 : 2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={DESENHOS[nome]} />
    </svg>
  );
}
