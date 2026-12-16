/**
 * Corrida de bolinhas: caem juntas por pinos, rampas e cata-ventos, e leva quem cruzar a chegada primeiro. A queda é
 * simulada de verdade e só depois as bolinhas ganham nome: a que chega primeiro recebe o de quem o servidor sorteou, e
 * as outras, os demais, embaralhados. Com as posições de largada também sorteadas, dá no mesmo que torcer por uma delas.
 */
import { aleatorioCom, CONTAGEM_MS, CORRIDA_MAX_MS, embaralhar } from '@/domain/desempate';
import { ALTURA, bater, type Barra, type Barulho, bolinha, cabeNaBolinha, type Cena, contraBarra, contraPonto, type Corpo, corDe, type Elenco, escrever, fita, LARGURA, parte, PASSO, TINTA } from './cena';

const GRAVIDADE = 620;
const QUIQUE = 0.52;
const LARGADA = 150;
export const CHEGADA = 806;
const PAREDES = { esquerda: 270, direita: 1330 };
/** Na reta final o tempo corre mais devagar, para dar para ver quem chega. */
const CAMERA_LENTA = { antesMs: 320, ritmo: 0.45 };
/** Quanto a simulação segue depois da primeira chegada: as outras também terminam. */
const DEPOIS_S = 1.4;
const QUADRO_S = 1 / 60;
const PASSOS_POR_QUADRO = Math.round(QUADRO_S / PASSO);

type Pino = { x: number; y: number; r: number };
type Batida = { s: number; forca: number; pino?: number };
export type Queda = {
  r: number;
  /** Distância entre duas vizinhas na largada: é o espaço que o nome de cada uma tem. */
  vao: number;
  pinos: Pino[];
  barras: Barra[];
  /** quadros[q][i] = posição da bolinha i */
  quadros: { x: number; y: number }[][];
  batidas: Batida[];
  /** Segundos até a primeira chegada. Infinito: ninguém chegou. */
  chegou: number;
  primeira: number;
  /** Segundos entre a primeira e a segunda. */
  folga: number;
};

function montarPista(aleatorio: () => number) {
  const entre = (de: number, ate: number) => de + aleatorio() * (ate - de);
  const pinos: Pino[] = [];
  const fileira = (y: number, quantos: number) => {
    const vao = (PAREDES.direita - PAREDES.esquerda) / quantos;
    for (let i = 0; i < quantos; i++) pinos.push({ x: PAREDES.esquerda + vao * (i + 0.5) + entre(-14, 14), y: y + entre(-12, 12), r: 13 });
  };
  fileira(272, 8);
  fileira(372, 7);
  fileira(640, 8);
  const lado = aleatorio() < 0.5 ? 1 : -1;
  const barras: Barra[] = [
    { x: 545 + entre(-30, 30), y: 506, meia: 104, grossura: 20, angulo: entre(0, Math.PI), giro: 2.6 * lado },
    { x: 800 + entre(-20, 20), y: 486, meia: 62, grossura: 20, angulo: 0.45 * lado, giro: 0 },
    { x: 1055 + entre(-30, 30), y: 506, meia: 104, grossura: 20, angulo: entre(0, Math.PI), giro: -2.6 * lado },
  ];
  return { pinos, barras };
}

/** Uma queda inteira, do portão até um pouco depois da primeira chegada. */
export function simular(quantas: number, semente: number): Queda {
  const aleatorio = aleatorioCom(semente);
  const { pinos, barras } = montarPista(aleatorio);
  // Muita gente: bolinhas menores e duas alturas no portão.
  const filas = quantas > 12 ? 2 : 1;
  const porFila = Math.ceil(quantas / filas);
  const r = Math.min(42, Math.max(17, 470 / (porFila + 2)));
  const vao = Math.min(r * 4.4, 960 / porFila);
  const corpos: Corpo[] = Array.from({ length: quantas }, (_, i) => ({
    x: LARGURA / 2 + ((i % porFila) - (porFila - 1) / 2) * vao + (aleatorio() - 0.5) * 6,
    y: LARGADA - Math.floor(i / porFila) * r * 2.2,
    vx: (aleatorio() - 0.5) * 30,
    vy: 0,
    r,
  }));
  const quadros = [corpos.map(({ x, y }) => ({ x, y }))];
  const batidas: Batida[] = [];
  const chegadas: { i: number; s: number }[] = [];
  const passou = new Set<number>();
  const maximo = CORRIDA_MAX_MS / 1000 + DEPOIS_S;

  for (let n = 1; n * PASSO < maximo; n++) {
    const s = n * PASSO;
    for (const [i, a] of corpos.entries()) {
      a.vy += GRAVIDADE * PASSO;
      a.vx *= 1 - 0.12 * PASSO;
      a.x += a.vx * PASSO;
      a.y += a.vy * PASSO;
      if (a.x < PAREDES.esquerda + r || a.x > PAREDES.direita - r) {
        a.x = a.x < LARGURA / 2 ? PAREDES.esquerda + r : PAREDES.direita - r;
        a.vx *= -QUIQUE;
      }
      if (passou.has(i)) continue;
      for (const [k, p] of pinos.entries()) {
        const forca = contraPonto(a, p.x, p.y, p.r, QUIQUE);
        if (forca > 60) batidas.push({ s, forca: Math.min(1, forca / 500), pino: k });
      }
      for (const b of barras) {
        const forca = contraBarra(a, b, b.angulo + b.giro * s, QUIQUE);
        if (forca > 90) batidas.push({ s, forca: Math.min(1, forca / 600) });
      }
    }
    for (let i = 0; i < quantas; i++)
      for (let j = i + 1; j < quantas; j++) {
        const forca = bater(corpos[i], corpos[j], QUIQUE);
        if (forca > 90) batidas.push({ s, forca: Math.min(1, forca / 600) });
      }
    // Duas no mesmo passo: chegou antes a que já passou mais da linha.
    corpos
      .map((a, i) => ({ i, y: a.y }))
      .filter(({ i, y }) => y >= CHEGADA && !passou.has(i))
      .sort((a, b) => b.y - a.y)
      .forEach(({ i }) => {
        passou.add(i);
        chegadas.push({ i, s });
      });
    if (n % PASSOS_POR_QUADRO === 0) quadros.push(corpos.map(({ x, y }) => ({ x, y })));
    if (chegadas.length && s > chegadas[0].s + DEPOIS_S) break;
  }
  return {
    r,
    vao,
    pinos,
    barras,
    quadros,
    batidas,
    chegou: chegadas[0]?.s ?? Infinity,
    primeira: chegadas[0]?.i ?? 0,
    folga: (chegadas[1]?.s ?? Infinity) - (chegadas[0]?.s ?? 0),
  };
}

/** Segundos de relógio até a primeira chegada, com a câmera lenta. */
const duracaoReal = (chegou: number) => chegou + (CAMERA_LENTA.antesMs / 1000) * (1 / CAMERA_LENTA.ritmo - 1);

/** Procura uma queda boa de assistir: nem curta nem comprida, e com uma primeira colocada clara. */
export function escolherQueda(quantas: number, semente: number): Queda {
  let melhor: { queda: Queda; nota: number } | null = null;
  for (let k = 0; k < 40; k++) {
    const queda = simular(quantas, (semente + k * 7919) >>> 0);
    const dura = duracaoReal(queda.chegou);
    if (dura * 1000 > CORRIDA_MAX_MS) continue;
    const nota = Math.max(0, 2.6 - dura) + Math.max(0, 0.05 - queda.folga) * 20;
    if (!melhor || nota < melhor.nota) melhor = { queda, nota };
    // A exigência cai a cada tentativa: com muita gente a primeira chega cedo, e o telão não pode ficar procurando.
    if (melhor && melhor.nota <= k * 0.03) break;
  }
  // Com as medidas da pista isto não acontece, mas uma queda sem obstáculo vale mais que o telão travado.
  return melhor?.queda ?? simular(quantas, semente);
}

export function corrida({ nomes, ganhador, semente }: Elenco): Cena {
  const queda = escolherQueda(nomes.length, semente);
  const { r, vao, pinos, barras, quadros, batidas } = queda;
  const chegou = Math.min(queda.chegou, (quadros.length - 1) * QUADRO_S);
  // Quem é cada bolinha: a primeira a chegar é a pessoa sorteada.
  const outros = embaralhar(nomes.map((_, i) => i).filter((i) => i !== ganhador), aleatorioCom(semente ^ 0x5bd1e995));
  const quem = quadros[0].map((_, i) => (i === queda.primeira ? ganhador : outros.pop()!));

  const virada = chegou - CAMERA_LENTA.antesMs / 1000;
  const chegadaReal = duracaoReal(chegou);
  /** Do relógio para o tempo da simulação, em segundos. */
  const simulado = (real: number) => {
    if (real <= virada) return real;
    if (real <= chegadaReal) return virada + (real - virada) * CAMERA_LENTA.ritmo;
    return chegou + (real - chegadaReal);
  };
  const relogio = (s: number) => (s <= virada ? s : s <= chegou ? virada + (s - virada) / CAMERA_LENTA.ritmo : chegadaReal + (s - chegou));
  const luzDoPino = pinos.map((_, k) => batidas.filter((b) => b.pino === k).map((b) => b.s));

  const barulhos: Barulho[] = [
    ...[0, 1, 2].map((i): Barulho => ({ t: (i * CONTAGEM_MS) / 3, som: 'contagem', forca: 0.6 + i * 0.2 })),
    { t: 250, som: 'rufo', forca: 0.5 },
    { t: CONTAGEM_MS, som: 'largada', forca: 1 },
    ...batidas.map((b): Barulho => ({ t: CONTAGEM_MS + relogio(b.s) * 1000, som: 'toque', forca: b.forca })),
  ];

  return {
    duracaoMs: CONTAGEM_MS + chegadaReal * 1000,
    barulhos: barulhos.sort((a, b) => a.t - b.t),
    desenhar(p, t) {
      const { c } = p;
      const s = Math.max(0, simulado((t - CONTAGEM_MS) / 1000));
      const aberto = parte(t, CONTAGEM_MS - 40, CONTAGEM_MS + 160);

      // A pista.
      const contorno = () => {
        c.beginPath();
        c.roundRect(PAREDES.esquerda - 14, 40, PAREDES.direita - PAREDES.esquerda + 28, ALTURA - 70, 34);
      };
      c.fillStyle = 'rgb(255 255 255 / 0.06)';
      contorno();
      c.fill();

      // A chegada, em xadrez.
      const casa = 22;
      for (let l = 0; l < 2; l++)
        for (let x = PAREDES.esquerda, i = 0; x < PAREDES.direita; x += casa, i++) {
          c.fillStyle = (i + l) % 2 ? '#ffffff' : TINTA;
          c.fillRect(x, CHEGADA + l * casa, Math.min(casa, PAREDES.direita - x), casa);
        }

      for (const b of barras) {
        c.save();
        c.translate(b.x, b.y);
        c.rotate(b.angulo + b.giro * s);
        fita(c, -b.meia - b.grossura / 2, -b.grossura / 2, b.meia * 2 + b.grossura, b.grossura);
        c.restore();
        if (!b.giro) continue;
        c.beginPath();
        c.arc(b.x, b.y, 9, 0, Math.PI * 2);
        c.fillStyle = '#f2b705';
        c.fill();
      }
      pinos.forEach((pino, k) => {
        const ha = luzDoPino[k].reduce((m, b) => (b <= s ? Math.min(m, s - b) : m), Infinity);
        const brilho = Math.max(0, 1 - ha / 0.35);
        if (brilho > 0) {
          c.beginPath();
          c.arc(pino.x, pino.y, pino.r + 16 * brilho, 0, Math.PI * 2);
          c.fillStyle = `rgb(242 183 5 / ${0.45 * brilho})`;
          c.fill();
        }
        c.beginPath();
        c.arc(pino.x, pino.y, pino.r, 0, Math.PI * 2);
        c.fillStyle = brilho > 0.1 ? '#f2b705' : '#8a84c0';
        c.fill();
      });

      // As bolinhas. Antes da largada, tremem de ansiedade em cima do portão.
      const q = Math.min(quadros.length - 1, s / QUADRO_S);
      const [a, b] = [quadros[Math.floor(q)], quadros[Math.min(quadros.length - 1, Math.floor(q) + 1)]];
      const fim = parte(t, CONTAGEM_MS + chegadaReal * 1000, CONTAGEM_MS + chegadaReal * 1000 + 300);
      const posicoes = a.map((de, i) => ({
        i,
        x: de.x + (b[i].x - de.x) * (q % 1) + (aberto ? 0 : Math.sin(t / 22 + i * 2) * 1.6 * parte(t, 0, CONTAGEM_MS)),
        y: de.y + (b[i].y - de.y) * (q % 1),
      }));
      // Nome comprido não dá para ler dentro da bolinha: aí os nomes de todas vão em cima delas, se houver espaço.
      const emCima = nomes.length <= 8 && !nomes.every((nome) => cabeNaBolinha(p, nome, r));
      // Quem passa da chegada cai para fora da pista, e não por cima da borda.
      c.save();
      contorno();
      c.clip();
      for (const { i, x, y } of posicoes) {
        if (i === queda.primeira && fim > 0) continue;
        c.globalAlpha = 1 - fim * 0.6;
        bolinha(p, nomes[quem[i]], corDe(quem[i]), x, y, r, emCima ? 0 : 1);
        c.globalAlpha = 1;
      }
      // Por cima de todas, para uma bolinha não tapar o nome da outra.
      if (emCima)
        for (const { i, x, y } of posicoes) {
          if (i === queda.primeira && fim > 0) continue;
          c.globalAlpha = 1 - fim;
          escrever(p, nomes[quem[i]], x, y - r - 20, vao - 10, 30, '#ffffff', TINTA);
          c.globalAlpha = 1;
        }
      c.restore();
      if (fim > 0) {
        const v = posicoes[queda.primeira];
        const cor = corDe(ganhador);
        c.beginPath();
        c.arc(v.x, Math.min(v.y, CHEGADA + 10), r + 14 + 26 * fim, 0, Math.PI * 2);
        c.fillStyle = `rgb(242 183 5 / ${0.5 * (1 - fim * 0.5)})`;
        c.fill();
        bolinha(p, nomes[ganhador], cor, v.x, Math.min(v.y, CHEGADA + 10), r * (1 + 0.35 * fim));
      }

      // O portão abre no meio.
      if (aberto < 1) {
        const meio = LARGURA / 2;
        const meia = ((PAREDES.direita - PAREDES.esquerda) / 2) * (1 - aberto);
        const y = LARGADA + r + 4;
        fita(c, PAREDES.esquerda, y, meia, 16);
        fita(c, meio + (PAREDES.direita - meio) - meia, y, meia, 16);
      }
      if (t < CONTAGEM_MS) {
        const n = Math.min(2, Math.floor((t * 3) / CONTAGEM_MS));
        const u = ((t * 3) / CONTAGEM_MS) % 1;
        c.globalAlpha = 1 - u ** 4;
        escrever(p, String(3 - n), LARGURA / 2, 500, 400, 340 * (1.25 - 0.25 * Math.min(1, u * 5)), '#ffffff', TINTA);
        c.globalAlpha = 1;
      }
    },
  };
}
