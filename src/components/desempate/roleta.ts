/** Roleta em fatias de pizza: gira, desacelera batendo nos pinos e para com a fatia de quem levou embaixo do ponteiro. */
import { aleatorioCom, DURACAO_MS, embaralhar } from '@/domain/desempate';
import { type Barulho, type Cena, clarear, corDe, type Elenco, escrever, LARGURA, parte, textoSobre, TINTA } from './cena';

const CENTRO = { x: LARGURA / 2, y: 486 };
const RAIO = 372;
const VOLTA = Math.PI * 2;
/** Com pouca gente, os nomes se repetem em volta: fatias demais grandes não dão suspense. */
const FATIAS_MINIMAS = 8;
/** Antes de girar ela recua um pouco, como quem toma impulso. */
const IMPULSO_MS = 420;

export function montarRoleta({ nomes, ganhador, semente }: Elenco) {
  const aleatorio = aleatorioCom(semente);
  const ordem = embaralhar(nomes.map((_, i) => i), aleatorio);
  // Todo mundo com o mesmo número de fatias, todas do mesmo tamanho.
  const voltas = Math.max(1, Math.ceil(FATIAS_MINIMAS / nomes.length));
  const fatias = Array.from({ length: voltas }, () => ordem).flat();
  const passo = VOLTA / fatias.length;
  const dela = fatias.flatMap((quem, i) => (quem === ganhador ? [i] : []));
  const parada = dela[Math.floor(aleatorio() * dela.length)];
  // Para em qualquer ponto da fatia, às vezes por um triz, mas nunca em cima da divisa.
  const dentro = 0.1 + aleatorio() * 0.8;
  const giro = VOLTA * (6 + Math.floor(aleatorio() * 2)) + VOLTA - (parada + dentro) * passo;
  const fim = DURACAO_MS.roleta;
  /** Quanto a roleta já girou, em radianos, no sentido do relógio. */
  const angulo = (t: number) => {
    if (t < IMPULSO_MS) return -0.16 * Math.sin((Math.PI / 2) * parte(t, 0, IMPULSO_MS * 0.8));
    const u = parte(t, IMPULSO_MS, fim);
    // Arranca de uma vez e vai morrendo devagar.
    return -0.16 + (giro + 0.16) * (1 - (1 - u) ** 3.4);
  };
  /** A fatia embaixo do ponteiro (que fica em cima). */
  const noPonteiro = (t: number) => Math.floor(((((-angulo(t)) % VOLTA) + VOLTA) % VOLTA) / passo);
  return { fatias, passo, angulo, noPonteiro, fim };
}

export function roleta(elenco: Elenco): Cena {
  const { nomes, ganhador } = elenco;
  const { fatias, passo, angulo, noPonteiro, fim } = montarRoleta(elenco);

  // Cada divisa que passa pelo ponteiro faz um tique.
  const divisas: number[] = [];
  for (let t = IMPULSO_MS, antes = noPonteiro(t); t <= fim; t += 4) {
    const agora = noPonteiro(t);
    if (agora !== antes) divisas.push(t);
    antes = agora;
  }
  const tiques = divisas.filter((t, i) => i === 0 || t - divisas[i - 1] > 45 || i % 2 === 0);
  const barulhos: Barulho[] = [
    { t: IMPULSO_MS * 0.7, som: 'sopro', forca: 0.7 },
    ...tiques.map((t): Barulho => ({ t, som: 'tique', forca: 0.5 + 0.5 * parte(t, IMPULSO_MS, fim) })),
  ];

  return {
    duracaoMs: fim,
    barulhos,
    desenhar(p, t) {
      const { c } = p;
      const giro = angulo(t);
      const parou = parte(t, fim, fim + 350);

      // Aro dourado com luzes que correm enquanto gira.
      c.beginPath();
      c.arc(CENTRO.x, CENTRO.y, RAIO + 26, 0, VOLTA);
      c.fillStyle = '#f2b705';
      c.fill();
      const luzes = 24;
      for (let i = 0; i < luzes; i++) {
        const a = (i / luzes) * VOLTA;
        const acesa = parou > 0 ? Math.floor(t / 160) % 2 === 0 : (i + Math.floor(t / 90)) % 3 === 0;
        c.beginPath();
        c.arc(CENTRO.x + Math.cos(a) * (RAIO + 13), CENTRO.y + Math.sin(a) * (RAIO + 13), 7, 0, VOLTA);
        c.fillStyle = acesa ? '#ffffff' : '#b98a00';
        c.fill();
      }

      // Fundo das fatias: no fim, as de quem não levou escurecem sobre ele, e não sobre o dourado.
      c.beginPath();
      c.arc(CENTRO.x, CENTRO.y, RAIO, 0, VOLTA);
      c.fillStyle = TINTA;
      c.fill();

      c.save();
      c.translate(CENTRO.x, CENTRO.y);
      // O zero das fatias fica em cima, embaixo do ponteiro.
      c.rotate(giro - Math.PI / 2);
      fatias.forEach((quem, i) => {
        const cor = corDe(quem);
        c.save();
        c.rotate(i * passo);
        c.beginPath();
        c.moveTo(0, 0);
        c.arc(0, 0, RAIO, 0, passo);
        c.closePath();
        c.globalAlpha = quem === ganhador ? 1 : 1 - 0.62 * parou;
        c.fillStyle = quem === ganhador && parou ? clarear(cor, 0.12 * parou) : cor;
        c.fill();
        c.globalAlpha = 1;
        c.lineWidth = 5;
        c.strokeStyle = '#ffffff';
        c.stroke();
        c.rotate(passo / 2);
        const altura = Math.min(64, 2 * Math.sin(Math.min(passo, Math.PI) / 2) * RAIO * 0.55);
        c.globalAlpha = quem === ganhador ? 1 : 1 - 0.5 * parou;
        escrever(p, nomes[quem], RAIO * 0.62, 0, RAIO * 0.6, altura, textoSobre(cor));
        c.globalAlpha = 1;
        c.restore();
      });
      c.restore();

      // O miolo.
      c.beginPath();
      c.arc(CENTRO.x, CENTRO.y, 62, 0, VOLTA);
      c.fillStyle = '#ffffff';
      c.fill();
      c.beginPath();
      c.arc(CENTRO.x, CENTRO.y, 44, 0, VOLTA);
      c.fillStyle = '#e30613';
      c.fill();

      // O ponteiro entorta a cada divisa e volta.
      const ultima = divisas.findLast((d) => d <= t);
      const entorta = ultima === undefined ? 0 : -0.42 * Math.exp(-(t - ultima) / 55);
      c.save();
      c.translate(CENTRO.x, CENTRO.y - RAIO - 58);
      c.rotate(entorta);
      c.beginPath();
      c.moveTo(-30, -14);
      c.quadraticCurveTo(0, -44, 30, -14);
      c.lineTo(0, 68);
      c.closePath();
      c.fillStyle = '#e30613';
      c.strokeStyle = '#ffffff';
      c.lineWidth = 7;
      c.lineJoin = 'round';
      c.stroke();
      c.fill();
      c.restore();
    },
  };
}
