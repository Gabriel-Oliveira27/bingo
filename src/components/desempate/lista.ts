/** Os nomes descem depressa numa lista, vão desacelerando e o que parar no meio leva. */
import { aleatorioCom, DURACAO_MS, embaralhar } from '@/domain/desempate';
import { ALTURA, type Barulho, type Cena, corDe, type Elenco, escrever, LARGURA, parte, textoSobre, TINTA } from './cena';

const LINHA = 158;
const MEIO = ALTURA / 2;
const LARGA = 980;
/** Mais ou menos quantos nomes passam até parar. */
const PASSAM = 42;

export function montarLista({ nomes, ganhador, semente }: Elenco) {
  const aleatorio = aleatorioCom(semente);
  const ordem = embaralhar(nomes.map((_, i) => i), aleatorio);
  const lugar = ordem.indexOf(ganhador);
  const n = ordem.length;
  const parada = Math.ceil(PASSAM / n) * n + lugar;
  const fim = DURACAO_MS.lista;
  // Começa num nome qualquer, e não sempre no mesmo lugar em relação a quem leva.
  const comeco = Math.floor(aleatorio() * n);
  /** Em que linha a lista está: um número inteiro é um nome bem no meio. */
  const posicao = (t: number) => comeco + (parada - comeco) * (1 - (1 - parte(t, 250, fim)) ** 3.6);
  return { naLinha: (i: number) => ordem[((i % n) + n) % n], posicao, parada, fim };
}

export function lista(elenco: Elenco): Cena {
  const { nomes } = elenco;
  const { naLinha, posicao, parada, fim } = montarLista(elenco);

  const barulhos: Barulho[] = [{ t: 150, som: 'sopro', forca: 0.6 }];
  for (let t = 250, antes = Math.round(posicao(250)), ultimo = 0; t <= fim; t += 4) {
    const agora = Math.round(posicao(t));
    if (agora !== antes && t - ultimo > 45) {
      barulhos.push({ t, som: 'tique', forca: 0.45 + 0.55 * parte(t, 0, fim) });
      ultimo = t;
    }
    antes = agora;
  }

  return {
    duracaoMs: fim,
    barulhos,
    desenhar(p, t) {
      const { c } = p;
      const onde = posicao(t);
      const parou = parte(t, fim, fim + 350);
      const x = LARGURA / 2;

      c.save();
      c.beginPath();
      c.roundRect(x - LARGA / 2 - 30, 24, LARGA + 60, ALTURA - 48, 48);
      c.fillStyle = 'rgb(255 255 255 / 0.08)';
      c.fill();
      c.clip();
      // As linhas descem: a próxima vem de cima.
      for (let i = Math.floor(onde) - 4; i <= Math.ceil(onde) + 4; i++) {
        const d = i - onde;
        const perto = Math.max(0, 1 - Math.abs(d));
        const y = MEIO - d * LINHA;
        const cor = corDe(naLinha(i));
        const escala = 0.82 + 0.18 * perto + (i === parada ? 0.1 * parou : 0);
        c.globalAlpha = Math.max(0, 0.95 - Math.abs(d) * 0.24) * (i === parada ? 1 : 1 - 0.7 * parou);
        c.beginPath();
        c.roundRect(x - (LARGA / 2) * escala, y - 66 * escala, LARGA * escala, 132 * escala, 66 * escala);
        c.fillStyle = cor;
        c.fill();
        escrever(p, nomes[naLinha(i)], x, y, LARGA * 0.82 * escala, 92 * escala, textoSobre(cor));
        c.globalAlpha = 1;
      }
      c.restore();

      // A moldura do meio, com uma seta de cada lado.
      const folga = 14 + 10 * parou;
      c.beginPath();
      c.roundRect(x - LARGA / 2 - folga, MEIO - 66 - folga, LARGA + 2 * folga, 132 + 2 * folga, 66 + folga);
      c.lineWidth = 10;
      c.strokeStyle = '#ffffff';
      c.stroke();
      for (const lado of [-1, 1]) {
        const ponta = x + lado * (LARGA / 2 + 44 + Math.sin(t / 130) * 5 * (1 - parou));
        c.beginPath();
        c.moveTo(ponta, MEIO);
        c.lineTo(ponta + lado * 74, MEIO - 50);
        c.lineTo(ponta + lado * 74, MEIO + 50);
        c.closePath();
        c.lineJoin = 'round';
        c.lineWidth = 12;
        c.strokeStyle = c.fillStyle = '#e30613';
        c.stroke();
        c.fill();
      }
      // Some nas pontas, para os nomes entrarem e saírem sem corte.
      for (const [y0, y1] of [
        [24, 200],
        [ALTURA - 24, ALTURA - 200],
      ]) {
        const sombra = c.createLinearGradient(0, y0, 0, y1);
        sombra.addColorStop(0, TINTA);
        sombra.addColorStop(1, 'rgb(31 25 96 / 0)');
        c.fillStyle = sombra;
        c.beginPath();
        c.roundRect(x - LARGA / 2 - 30, Math.min(y0, y1), LARGA + 60, 176, y0 < MEIO ? [48, 48, 0, 0] : [0, 0, 48, 48]);
        c.fill();
      }
    },
  };
}
