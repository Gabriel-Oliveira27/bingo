import { creme, CREME, type Fase } from './tipos';

/** O mapa do jogo original, com uma meta. */
export const marAberto: Fase = {
  chave: 'mar-aberto',
  nome: 'MAR ABERTO',
  meta: 8,
  tempo: 150,
  base: { nome: 'PORTA-AVIÕES', ao: 'AO PORTA-AVIÕES' },
  aviso: 'VÁ ATÉ OS NÁUFRAGOS',
  historia:
    'Comandante, temos uma emergência! Uma tempestade gigantesca atingiu o mar e afundou várias embarcações. Há náufragos à deriva em jangadas, espalhados a milhas daqui. Seu helicóptero está no convés do porta-aviões, pronto para decolar. Desça a corda, segure-os com firmeza e traga todos em segurança. Mas cuidado: quanto mais longe você for, mais fechado fica o céu... e a tempestade está voltando. Boa sorte, piloto!',
  falas: [],
  mini(g) {
    g.fillStyle = creme(0.5);
    for (let x = 0; x < 46; x++) g.fillRect(x, Math.round(20 - 4 * Math.sin(x * 0.17 + 1)), 1, 1);
    g.fillStyle = '#1c1c1a';
    for (let x = 0; x < 46; x++) g.fillRect(x, Math.round(21 - 4 * Math.sin(x * 0.17 + 1)), 1, 12);
    g.fillStyle = creme(0.8); // a jangada e quem está nela
    g.fillRect(29, 23, 10, 1);
    g.fillRect(33, 18, 1, 4);
    g.fillRect(32, 17, 3, 1);
    g.fillStyle = creme(0.35); // o tornado
    for (let i = 0; i < 9; i++) g.fillRect(5 + (i >> 1) + (i % 3), 2 + i * 2, 13 - i, 1);
    g.fillStyle = CREME; // o helicóptero
    g.fillRect(28, 6, 8, 3);
    g.fillRect(24, 6, 4, 1);
    g.fillRect(26, 4, 13, 1);
    g.fillRect(33, 9, 1, 5);
  },
  criar: (k) => ({
    grupos: [320, 600, 880, 1180].map((x, i) => ({ x: x + k.rnd(-20, 20), pessoas: i === 0 ? 3 : 2 + Math.floor(k.rnd(2)) })),
    fim: Infinity,
    repor: true,
    tornado: { em: 50, nivel: 0 },
  }),
};
