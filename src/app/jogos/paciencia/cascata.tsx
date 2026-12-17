'use client';

import { useEffect, useRef } from 'react';
import { DESENHO_NAIPE } from '@/components/carta-baralho';
import { letraDaCarta, naipeDe, vermelha, type Carta } from '@/domain/jogos/baralho';
import { PROPORCAO } from '../mesa-de-cartas';

/** Passos por segundo da física. Fixo, para a cascata ser igual em telas de 60 e de 144 Hz. */
const PASSO = 1 / 60;
/** De quantos em quantos passos sai uma carta. */
const ENTRE_CARTAS = 9;

type Voo = { carta: Carta; x: number; y: number; vx: number; vy: number };

export type Saida = { peca: number; carta: Carta; /** Canto da carta na janela. */ x: number; y: number };

type Props = {
  /** Cada carta, na ordem em que pula, e de onde. */
  fila: Saida[];
  /** Largura da carta. */
  c: number;
  /** A carta pulou: a da mesa some. */
  aoSair: (peca: number) => void;
};

/**
 * O fim clássico da paciência: as cartas pulam das pilhas e quicam pela tela, deixando rastro. O rastro é de propósito:
 * o canvas nunca é limpo entre um quadro e outro.
 */
export function Cascata({ fila: saidas, c, aoSair }: Props) {
  const tela = useRef<HTMLCanvasElement>(null);
  const sair = useRef(aoSair);
  useEffect(() => {
    sair.current = aoSair;
  });

  useEffect(() => {
    const canvas = tela.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const densidade = Math.min(2, window.devicePixelRatio || 1);
    const [largura, altura] = [window.innerWidth, window.innerHeight];
    canvas.width = largura * densidade;
    canvas.height = altura * densidade;
    ctx.scale(densidade, densidade);

    const alturaCarta = c * PROPORCAO;
    const familia = getComputedStyle(document.body).fontFamily;
    const prontas = new Map<Carta, HTMLCanvasElement>();
    /** Cada carta é desenhada uma vez só e depois carimbada. */
    function desenho(carta: Carta) {
      const feita = prontas.get(carta);
      if (feita) return feita;
      const nova = document.createElement('canvas');
      nova.width = Math.ceil((c + 2) * densidade);
      nova.height = Math.ceil((alturaCarta + 2) * densidade);
      const p = nova.getContext('2d')!;
      p.scale(densidade, densidade);
      p.translate(1, 1);
      p.beginPath();
      p.roundRect(0, 0, c, alturaCarta, c * 0.08);
      p.fillStyle = '#fff';
      p.fill();
      p.strokeStyle = '#8a84c0';
      p.lineWidth = 1;
      p.stroke();
      p.fillStyle = vermelha(carta) ? '#e30613' : '#1f1960';
      p.font = `900 ${c * 0.32}px ${familia}`;
      p.textBaseline = 'middle';
      const letra = letraDaCarta(carta);
      p.fillText(letra, c * 0.08, c * 0.235);
      const naipe = new Path2D(DESENHO_NAIPE[naipeDe(carta)]);
      const carimbar = (x: number, y: number, lado: number) => {
        p.save();
        p.translate(x, y);
        p.scale(lado / 24, lado / 24);
        p.fill(naipe);
        p.restore();
      };
      carimbar(c * 0.12 + p.measureText(letra).width, c * 0.115, c * 0.23);
      carimbar(c * 0.22, alturaCarta - c * 0.7, c * 0.56);
      prontas.set(carta, nova);
      return nova;
    }

    const fila = [...saidas];
    const voando: Voo[] = [];
    const escala = c / 100;
    let passo = 0;
    let antes = performance.now();
    let sobra = 0;
    let quadro = 0;

    function andar() {
      if (passo++ % ENTRE_CARTAS === 0 && fila.length) {
        const { peca, carta, x, y } = fila.shift()!;
        const lado = Math.random() < 0.72 ? -1 : 1;
        voando.push({ carta, x, y, vx: lado * (130 + Math.random() * 330) * escala, vy: -Math.random() * 260 * escala });
        sair.current(peca);
      }
      for (let i = voando.length - 1; i >= 0; i--) {
        const v = voando[i];
        v.vy += 1900 * escala * PASSO;
        v.x += v.vx * PASSO;
        v.y += v.vy * PASSO;
        if (v.y > altura - alturaCarta) {
          v.y = altura - alturaCarta;
          v.vy *= -0.82;
        }
        ctx!.drawImage(desenho(v.carta), v.x - 1, v.y - 1, c + 2, alturaCarta + 2);
        if (v.x < -c || v.x > largura) voando.splice(i, 1);
      }
    }

    function pintar(agora: number) {
      sobra += Math.min(0.1, (agora - antes) / 1000);
      antes = agora;
      for (; sobra >= PASSO; sobra -= PASSO) andar();
      if (fila.length || voando.length) quadro = requestAnimationFrame(pintar);
    }
    quadro = requestAnimationFrame(pintar);
    return () => cancelAnimationFrame(quadro);
    // A fila e o tamanho são os do momento em que a partida acabou.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <canvas ref={tela} className="pointer-events-none fixed inset-0 z-30 size-full" aria-hidden />;
}
