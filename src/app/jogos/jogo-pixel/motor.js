/* eslint-disable */
/*
 * Jogo Pixel Vertical, de Weslle Lacerda. Original: https://github.com/WeslleeeBR/Jogo-pixel (index.html, 13e3c30).
 *
 * É o jogo dele do jeito que está: arte, história, física, sons e dificuldade não mudaram, e em pé, no celular, a cena é a
 * mesma, pixel por pixel. O estilo do código também ficou, para dar para comparar com o original. Só mudou o que está
 * marcado com "central:":
 *   - vive dentro de uma página do site: desliga tudo ao sair e segue o volume do topo;
 *   - no computador, a cena abre para a largura da tela, os botões de toque somem, os textos falam em teclas, dá para usar
 *     os menus pelo teclado e trocar de janela pausa;
 *   - consertos: segurar Enter na abertura pulava a história; os menus saíam do lugar e o helicóptero podia cair na água
 *     quando a janela mudava de tamanho;
 *   - a abertura: a espera aparece como uma barra de carregamento e depois vêm JOGAR, CONFIGURAR TECLAS (teclas.ts) e
 *     CONQUISTAS (conquistas.ts, progresso.ts);
 *   - três modos. HISTÓRIA: as fases são capítulos, abertos um a um numa carta, com cenas de diálogo antes e depois
 *     (roteiro.ts). CAMPANHA: uma operação de missões seguidas com três helicópteros, condições (noite, neblina, vento...)
 *     e uma oficina de melhorias entre elas (campanha.ts). ARCADE: começa no "mar sem fim" do jogo original; a cada COTA resgatados abre um corredor no céu que, atravessado com a corda vazia, fecha a tela, troca o
 *     mapa e devolve parte do casco;
 *   - em todos os modos: caixas de suprimento (conserto, escudo, turbo) e estrelas escondidas em alguns mapas. Cada mapa
 *     vem da pasta fases/ e se encaixa aqui (ver fases/tipos.ts).
 */
import { FASES } from './fases';
import { ACOES, acaoDa, lerTeclas, nomeDaTecla, podeUsar, teclasPadrao, trocarTecla } from './teclas';
import { descrever, NOME_NIVEL, nivel, novidades, trofeus, valores } from './progresso';
import { efeitos, escolher as escolherMelhoria, lerOperacao, MELHORIAS, novaOperacao, sortearOferta } from './campanha';
import { CAMPANHA, CAPITULOS, EPILOGO, PERSONAGENS, PROLOGO } from './roteiro';
import { CONQUISTAS, TROFEUS } from './conquistas';

/**
 * Liga o jogo dentro de `palco` (um canvas e cinco botões, ver tela-jogo-pixel.tsx). Devolve como desligar.
 * @param {HTMLElement} palco
 * @param {{ volume: () => number, assinarVolume: (f: () => void) => () => void, aoTerminar?: (fim: { fase: string, nome: string, venceu: boolean, segundos: number, resgatados: number }) => void }} som volume do site, de 0 a 1; aoTerminar: o fim de cada partida, para o placar
 * @returns {() => void}
 */
export function iniciarJogoPixel(palco,{volume,assinarVolume,aoTerminar,ensaio}){
/* ================= básicos ================= */
const W0=270; // central: a largura original; deitada, a cena abre para os lados e W cresce (ver resize)
let W=W0, H=600, SCALE=4, Q=2;
const cv=palco.querySelector('canvas'), wrap=cv.parentElement;
const fim=new AbortController(), ouvir=(alvo,ev,f,op)=>alvo.addEventListener(ev,f,{...op,signal:fim.signal}); // central: tudo se desliga ao sair da página
let TOQUE=matchMedia('(hover: none) and (pointer: coarse)').matches; // central: sem toque, some com os botões e fala em teclas
const ctx=cv.getContext('2d',{alpha:false});
const TAU=Math.PI*2;
const CREAM='#ede6cf', DIM='#8f8b7a', RED='#cf2b2b', DARK='#0a0a09', SHADE='#b9b29a';
const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t;
const rnd=(a,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
const pick=a=>a[(Math.random()*a.length)|0];
const sstep=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const hash=n=>{n=Math.sin(n*127.1+311.7)*43758.5453;return n-Math.floor(n)};
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const STEP=1/60;
const ROPE_N=8, ROPE_SEG=7.5, RIDER_SEG=13, CAP=4;
const KC=-10; // centro do porta-aviões (x do mundo)
const SHIP_X=-135, SHW=250, SHDK=56, SHH=92; // sprite do navio: canto esquerdo no mundo, largura, linha do convés, altura
const HULL_L=-130, HULL_R=112, ISL0=-63, ISL1=-25, ISLH=32; // casco e ilha (torre) no mundo

/* ================= fonte pixel 5x7 ================= */
const GLY={};
(function(){
  const raw={
  A:'01110 10001 10001 11111 10001 10001 10001',B:'11110 10001 10001 11110 10001 10001 11110',
  C:'01110 10001 10000 10000 10000 10001 01110',D:'11110 10001 10001 10001 10001 10001 11110',
  E:'11111 10000 10000 11110 10000 10000 11111',F:'11111 10000 10000 11110 10000 10000 10000',
  G:'01110 10001 10000 10111 10001 10001 01111',H:'10001 10001 10001 11111 10001 10001 10001',
  I:'01110 00100 00100 00100 00100 00100 01110',J:'00111 00010 00010 00010 00010 10010 01100',
  K:'10001 10010 10100 11000 10100 10010 10001',L:'10000 10000 10000 10000 10000 10000 11111',
  M:'10001 11011 10101 10101 10001 10001 10001',N:'10001 11001 10101 10011 10001 10001 10001',
  O:'01110 10001 10001 10001 10001 10001 01110',P:'11110 10001 10001 11110 10000 10000 10000',
  Q:'01110 10001 10001 10001 10101 10010 01101',R:'11110 10001 10001 11110 10100 10010 10001',
  S:'01111 10000 10000 01110 00001 00001 11110',T:'11111 00100 00100 00100 00100 00100 00100',
  U:'10001 10001 10001 10001 10001 10001 01110',V:'10001 10001 10001 10001 10001 01010 00100',
  W:'10001 10001 10001 10101 10101 11011 10001',X:'10001 10001 01010 00100 01010 10001 10001',
  Y:'10001 10001 01010 00100 00100 00100 00100',Z:'11111 00001 00010 00100 01000 10000 11111',
  0:'01110 10001 10011 10101 11001 10001 01110',1:'00100 01100 00100 00100 00100 00100 01110',
  2:'01110 10001 00001 00010 00100 01000 11111',3:'11110 00001 00001 01110 00001 00001 11110',
  4:'00010 00110 01010 10010 11111 00010 00010',5:'11111 10000 11110 00001 00001 10001 01110',
  6:'00110 01000 10000 11110 10001 10001 01110',7:'11111 00001 00010 00100 01000 01000 01000',
  8:'01110 10001 10001 01110 10001 10001 01110',9:'01110 10001 10001 01111 00001 00010 01100',
  '!':'00100 00100 00100 00100 00100 00000 00100','?':'01110 10001 00001 00010 00100 00000 00100',
  '.':'00000 00000 00000 00000 00000 01100 01100',',':'00000 00000 00000 00000 01100 00100 01000',
  ':':'00000 01100 01100 00000 01100 01100 00000','-':'00000 00000 00000 11111 00000 00000 00000',
  "'":'00100 00100 01000 00000 00000 00000 00000','/':'00001 00010 00010 00100 01000 01000 10000',
  '+':'00000 00100 00100 11111 00100 00100 00000','%':'11001 11010 00010 00100 01000 01011 10011'};
  for(const k in raw) GLY[k]=raw[k].split(' ');
})();
const ACC={'̃':['01010','10100'],'́':['00010','00100'],'̀':['01000','00100'],'̂':['00100','01010']};
const TC=new Map();
function textCv(str,col){
  const key=col+'|'+str; let c=TC.get(key); if(c) return c;
  const s=str.toUpperCase().normalize('NFD'); const items=[];
  for(const ch of s){ if(ch>='̀'&&ch<='ͯ'){ if(items.length) items[items.length-1].m.push(ch); } else items.push({ch,m:[]}); }
  const w=Math.max(1,items.length*6-1); c=mk(w,10); const g=c.getContext('2d'); g.fillStyle=col;
  items.forEach((it,i)=>{
    const gl=GLY[it.ch], x0=i*6;
    if(gl) for(let r=0;r<7;r++) for(let q=0;q<5;q++) if(gl[r][q]==='1') g.fillRect(x0+q,2+r,1,1);
    for(const m of it.m){
      if(m==='̧') g.fillRect(x0+2,9,1,1);
      else { const a=ACC[m]; if(a) for(let r=0;r<2;r++) for(let q=0;q<5;q++) if(a[r][q]==='1') g.fillRect(x0+q,r,1,1); }
    }
  });
  if(TC.size>400) TC.clear();
  TC.set(key,c); return c;
}
function drawText(str,x,y,col,scale=1,align='left'){
  const c=textCv(str,col||CREAM); const w=c.width*scale;
  if(align==='center') x-=w/2; else if(align==='right') x-=w;
  ctx.drawImage(c,Math.round(x),Math.round(y),w,c.height*scale);
}
function wrapText(str,max){
  const words=str.split(' '), lines=[]; let cur='';
  for(const w of words){ if(!cur) cur=w; else if((cur+' '+w).length<=max) cur+=' '+w; else { lines.push(cur); cur=w; } }
  if(cur) lines.push(cur); return lines;
}
const BC=new Map();
function bubbleCv(str,max=15){
  let c=BC.get(str); if(c) return c;
  const lines=wrapText(str,max); let ml=0; lines.forEach(l=>{ml=Math.max(ml,l.length)});
  const w=ml*6-1+8, h=lines.length*10+4; c=mk(w,h); const g=c.getContext('2d');
  g.fillStyle='rgba(6,6,5,.92)'; g.fillRect(0,0,w,h);
  g.fillStyle='rgba(237,230,207,.14)'; g.fillRect(0,0,w,1); g.fillRect(0,h-1,w,1); g.fillRect(0,0,1,h); g.fillRect(w-1,0,1,h);
  lines.forEach((l,i)=>g.drawImage(textCv(l,CREAM),4,2+i*10));
  if(BC.size>120) BC.clear();
  BC.set(str,c); return c;
}

/* ================= sprites ================= */
/* Black Hawk do Jogo Pixel: desenhado em 128x44 com sombreamento, reduzido à metade e pintado com a paleta creme deste jogo */
const RAMP=[0.03,.2,.38,.55,.7,.84,.94,1];
const GK=RAMP.map(v=>'rgb('+Math.round(237*v)+','+Math.round(230*v)+','+Math.round(207*v)+')');
function bayerM(n){ if(n===1) return [[0]]; const m=bayerM(n/2), s=n/2, r=[];
  for(let y=0;y<n;y++){ r[y]=[]; for(let x=0;x<n;x++) r[y][x]=4*m[y%s][x%s]+[[0,2],[3,1]][(y/s)|0][(x/s)|0]; } return r; }
const BY8=bayerM(8);
const HW=128, HH=44;
const HR=["34.6#","36.2#","4.4#28.2#","4.5#27.2#","4.6#21.13#","5.6#18.17#","5.7#16.19#","6.43#","8.42#","9.44#","8.47#","12.44#","11.7#1.37#","12.6#1.1#8.27#","19.1#8.25#","19.1#10.21#","19.1#18.2#","19.1#18.2#"];
function buildBigHawk(){
  const c=mk(HW,HH), g=c.getContext('2d');
  const Q=(x,y,w,h,k)=>{ g.fillStyle=GK[k]; g.fillRect(x,y,w,h); };
  const M=[], ru=[], rd=[]; for(let y=0;y<HH;y++){ M.push(new Uint8Array(HW)); ru.push(new Uint8Array(HW)); rd.push(new Uint8Array(HW)); }
  HR.forEach((s,i)=>{ let x=0; s.replace(/(\d+)(.)/g,(m,n,ch)=>{ n=+n; if(ch==='#') for(let a=0;a<n*2;a++) for(let b=0;b<2;b++) M[(i+1)*2+b][x*2+a]=1; x+=n; }); });
  const at=(x,y)=>x>=0&&y>=0&&x<HW&&y<HH&&M[y][x]===1;
  const cut=[];
  for(let y=0;y<HH;y++) for(let x=0;x<HW;x++) if(M[y][x]&&(!at(x,y-1)||!at(x,y+1))&&(!at(x-1,y)||!at(x+1,y))) cut.push([x,y]);
  for(const q of cut) M[q[1]][q[0]]=0;
  for(let y=0;y<HH;y++) for(let x=0;x<HW;x++) if(M[y][x]) ru[y][x]=at(x,y-1)?ru[y-1][x]+1:0;
  for(let y=HH-1;y>=0;y--) for(let x=0;x<HW;x++) if(M[y][x]) rd[y][x]=at(x,y+1)?rd[y+1][x]+1:0;
  for(let y=0;y<HH;y++) for(let x=0;x<HW;x++) if(M[y][x]){
    let k;
    if(!at(x,y-1)) k=7; else if(!at(x,y+1)) k=2; else if(!at(x+1,y)) k=6; else if(!at(x-1,y)) k=3;
    else { const v=6.2-2.6*ru[y][x]/(ru[y][x]+rd[y][x]+1), lo=Math.floor(v); k=Math.min(7,lo+(v-lo>(BY8[y&7][x&7]+.5)/64?1:0)); }
    Q(x,y,1,1,k);
  }
  const win=(x,y,w,h)=>{ Q(x,y,w,h,1); Q(x,y,w,1,2); for(let i=0;i<Math.min(3,h-1);i++) Q(x+1+i*2,y+h-2-i,2,1,4); };
  win(86,21,8,5); win(96,21,8,4); win(104,22,4,3); win(62,21,18,4); Q(70,22,2,3,3);
  Q(58,19,1,13,2); Q(59,19,1,13,6); Q(82,19,1,13,2); Q(83,19,1,13,6); Q(59,31,23,1,3); Q(76,27,3,1,7);
  Q(30,20,26,1,3); Q(30,21,26,1,6);
  Q(64,11,6,4,1); Q(78,11,6,4,1); for(let i=0;i<3;i++){ Q(65+i*2,11,1,4,3); Q(79+i*2,11,1,4,3); }
  Q(57,14,3,2,1); Q(73,4,1,6,3);
  Q(14,7,1,9,3); Q(15,7,1,9,6); Q(9,6,2,1,7); Q(6,11,4,4,4); Q(6,11,4,1,6); Q(7,12,2,2,7);
  Q(24,28,10,1,3); Q(110,25,4,1,6); Q(100,34,5,3,3); Q(100,34,5,1,5);
  const disc=(cx,cy,r,k)=>{ for(let y=-r;y<=r;y++) for(let x=-r;x<=r;x++) if(x*x+y*y<=r*r+r*.6) Q(cx+x,cy+y,1,1,k); };
  disc(77,39,4,2); disc(77,39,3,1); disc(77,39,1,6); disc(39,40,3,2); disc(39,40,2,1); Q(39,40,1,1,6);
  return c;
}
let HB=11, HBW=64, HBH=22, HAX=0, HAY=0, HMX=0, HTX=0;
const HBLADE=[27,21,14,24], HTAIL=[[3,9],[4,8],[2,10],[5,7]];
function buildHawk(){
  const big=buildBigHawk(), bw=big.width, bh=big.height, src=big.getContext('2d').getImageData(0,0,bw,bh).data;
  const w=bw>>1, h=bh>>1, half=mk(w,h), hg=half.getContext('2d'), im=hg.createImageData(w,h), d=im.data;
  let x0=1e9, x1=-1;
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){
    let n=0,r=0,gg=0,b=0,mx=0;
    for(let dy=0;dy<2;dy++) for(let dx=0;dx<2;dx++){ const i=((2*y+dy)*bw+2*x+dx)*4; if(src[i+3]>0){ n++; r+=src[i]; gg+=src[i+1]; b+=src[i+2]; mx=Math.max(mx,src[i]); } }
    if(n>=2||(n>=1&&mx>200)){ const o=(y*w+x)*4; d[o]=r/n; d[o+1]=gg/n; d[o+2]=b/n; d[o+3]=255; if(x<x0) x0=x; if(x>x1) x1=x; }
  }
  hg.putImageData(im,0,0);
  x0=Math.max(0,x0-2); x1=Math.min(w-1,x1+1); let cw=x1-x0+1; if(cw&1){ cw++; if(x0>0) x0--; else x1++; }
  const base=mk(cw,h); base.getContext('2d').drawImage(half,x0,0,cw,h,0,0,cw,h);
  HBW=cw; HBH=h; HB=h>>1; HMX=37-x0; HTX=2-x0; HAX=29-x0; HAY=19;
  const out=[base];
  for(let lvl=1;lvl<=3;lvl++){
    const c=mk(cw,h), g=c.getContext('2d'); g.drawImage(base,0,0);
    const id=g.getImageData(0,0,cw,h), q=id.data;
    for(let y=0;y<h;y++) for(let x=0;x<cw;x++){
      const i=(y*cw+x)*4; if(!q[i+3]) continue;
      const u=x/cw, v=y/h; let p=0;
      if(u>0.82||u<0.2) p=0.55;
      if(lvl>=2&&v>0.62) p=Math.max(p,0.5);
      if(lvl>=2&&u>0.4&&u<0.7&&v<0.5) p=Math.max(p,0.35);
      if(lvl>=3) p=Math.max(p,0.45);
      const hv=hash(x*7.3+y*13.1+lvl*3.7);
      if(hv<p){ if(lvl>=3&&hv<p*0.28){ q[i]=42;q[i+1]=42;q[i+2]=40; } else { q[i]=207;q[i+1]=43;q[i+2]=43; } }
    }
    g.putImageData(id,0,0); out.push(c);
  }
  return out;
}
function buildFlash(base){
  const c=mk(base.width,base.height), g=c.getContext('2d'); g.drawImage(base,0,0);
  g.globalCompositeOperation='source-atop'; g.fillStyle='rgba(207,43,43,.6)'; g.fillRect(0,0,c.width,c.height); return c;
}
function ln(g,x0,y0,x1,y1){
  const dx=Math.abs(x1-x0), dy=Math.abs(y1-y0), sx=x0<x1?1:-1, sy=y0<y1?1:-1; let e=dx-dy;
  for(;;){ g.fillRect(x0,y0,1,1); if(x0===x1&&y0===y1) break; const e2=2*e; if(e2>-dy){e-=dy;x0+=sx;} if(e2<dx){e+=dx;y0+=sy;} }
}
function buildStick(kind,v){
  const c=mk(11,15), g=c.getContext('2d'); g.fillStyle=CREAM;
  const ring=(cx,cy)=>{[[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]].forEach(([a,b])=>g.fillRect(cx+a,cy+b,1,1));};
  if(kind==='stand'){
    ring(5,2); ln(g,5,4,5,9);
    if(v===0){ ln(g,5,5,1,2); ln(g,5,5,9,2); ln(g,5,9,3,13); ln(g,5,9,7,13); }
    else { ln(g,5,5,2,8); ln(g,5,5,9,3); ln(g,5,9,4,13); ln(g,5,9,8,12); }
  } else {
    ring(5,3); ln(g,5,5,5,10);
    ln(g,5,5,3,0); ln(g,5,5,7,0);
    if(v===0){ ln(g,5,10,3,14); ln(g,5,10,7,14); } else { ln(g,5,10,4,14); ln(g,5,10,8,13); }
  }
  return c;
}
/* Porta-aviões do Jogo Pixel (casco, torre, hangares, aviões estacionados) redesenhado uma única vez no estilo deste jogo:
   fundo escuro pontilhado + contorno creme. Em cada quadro é só um drawImage. */
let SHIP=null;
function buildShip(){
  const c=mk(SHW,SHH), g=c.getContext('2d'), DK=SHDK;
  const F=(x,y,w,h,col)=>{ g.fillStyle=col; g.fillRect(x,y,w,h); };
  const xl=y=>6+(y-DK)*0.35, xr=y=>248-(y-DK)*1.25;
  // casco
  for(let y=DK;y<SHH;y++){ const a=Math.round(xl(y)), b=Math.round(xr(y)); F(a,y,b-a,1,y<DK+15?'#242421':'#171715'); }
  for(let y=DK+1;y<SHH;y++){ const a=Math.round(xl(y)), b=Math.round(xr(y)); for(let x=a+1;x<b-1;x++){ const hv=hash(x*1.7+y*9.3); if(hv<0.09){ F(x,y,1,1,'rgba(237,230,207,'+(0.08+hv*2.4)+')'); } } }
  g.beginPath(); g.moveTo(6.5,DK); g.lineTo(248.5,DK); g.lineTo(xr(SHH-1)+.5,SHH-1); g.lineTo(xl(SHH-1)+.5,SHH-1); g.closePath();
  g.strokeStyle='rgba(237,230,207,.5)'; g.lineWidth=1; g.stroke();
  F(8,DK+14,230,1,'rgba(237,230,207,.16)');                           // faixa da linha d'água
  for(let x=14;x<236;x+=10) F(x,DK+9,1,1,'rgba(237,230,207,.65)');    // vigias
  // hangares (aberturas no casco)
  for(const x of [58,150]){ F(x,DK+4,26,8,'#040404'); F(x,DK+4,26,1,'rgba(237,230,207,.55)'); }
  // convés
  F(0,DK-2,SHW,3,'#b9b29a'); F(0,DK-3,SHW,1,CREAM); F(4,DK+1,242,1,'#0a0a09');
  for(let x=6;x<244;x+=9) F(x,DK-1,5,1,'rgba(10,10,9,.55)');           // marcas pintadas
  F(14,DK-2,46,1,CREAM);                                               // pista de pouso na popa
  F(30,DK-6,4,4,SHADE); F(33,DK-7,3,1,CREAM); F(230,DK-6,4,4,SHADE); F(233,DK-7,3,1,CREAM); // tratores
  // aviões estacionados
  for(const x of [128,156,184]){ F(x,DK-5,16,3,CREAM); F(x+16,DK-4,3,1,CREAM); F(x,DK-10,3,6,SHADE); F(x+11,DK-6,4,1,'#0a0a09'); F(x+3,DK-3,9,1,SHADE); }
  // torre de comando (ilha)
  g.beginPath(); g.moveTo(72,DK-2); g.lineTo(72,DK-20); g.lineTo(76,DK-20); g.lineTo(76,DK-30); g.lineTo(82,DK-30); g.lineTo(82,DK-35); g.lineTo(100,DK-35); g.lineTo(100,DK-30); g.lineTo(106,DK-30); g.lineTo(106,DK-20); g.lineTo(110,DK-20); g.lineTo(110,DK-2); g.closePath();
  g.fillStyle='#0d0d0c'; g.fill(); g.strokeStyle='rgba(237,230,207,.78)'; g.stroke();
  for(let x=79;x<=101;x+=4) F(x,DK-27,2,1,'rgba(237,230,207,.85)');   // janelas da ponte
  for(let x=75;x<=105;x+=5) F(x,DK-14,3,1,'rgba(237,230,207,.55)');
  F(83,DK-33,16,1,'#030303');
  F(92,DK-48,2,13,CREAM); F(86,DK-44,14,1,SHADE); F(88,DK-40,10,1,SHADE);   // mastro e antenas
  return c;
}
/* náufrago na água: só cabeça, ombros e braços batendo (o resto fica sob a onda) */
function buildSwimmer(v){
  const c=mk(13,9), g=c.getContext('2d'); g.fillStyle=CREAM;
  [[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]].forEach(([a,b])=>g.fillRect(6+a,2+b,1,1)); // cabeça
  ln(g,6,4,6,8);
  if(v===0){ ln(g,6,5,2,1); ln(g,6,5,10,4); g.fillRect(1,0,1,1); g.fillRect(11,3,1,1); }
  else { ln(g,6,5,10,1); ln(g,6,5,2,4); g.fillRect(11,0,1,1); g.fillRect(1,3,1,1); }
  return c;
}
/* Boia com a placa do desenvolvedor (a mesma do Jogo Pixel), repintada com a paleta deste jogo.
   Só aparece na tela inicial, boiando no ritmo das ondas. */
const BUOY_W=92, BUOY_H=63;
let BUOY=null;
function buildBuoy(){
  const c=mk(BUOY_W,70), g=c.getContext('2d');
  const Q=(x,y,w,h,k)=>{ g.fillStyle=GK[k]; g.fillRect(x,y,w,h); };
  const L=(x0,y0,x1,y1,k)=>{ g.fillStyle=GK[k]; ln(g,x0,y0,x1,y1); };
  const tg=(s,x,y,k)=>{ g.fillStyle=GK[k]; for(const ch of s){ if(ch!==' '){ const gl=GLY[ch]; if(gl) for(let r=0;r<7;r++) for(let q=0;q<5;q++) if(gl[r][q]==='1') g.fillRect(x+q,y+r,1,1); } x+=6; } };
  L(33,50,40,29,5); L(34,50,41,29,3); L(59,50,52,29,5); L(58,50,51,29,3); Q(37,40,19,1,4);   // torre
  Q(45,4,2,46,6); Q(47,4,1,46,3);                                                              // mastro
  Q(43,2,6,4,5); Q(44,1,4,1,7); Q(44,3,4,2,7);                                                 // farol
  Q(0,8,92,21,6); Q(1,9,90,19,3); Q(2,10,88,17,1); Q(1,29,90,1,2);                              // placa
  tg('DESENVOLVEDOR',8,11,7); tg('WESLLE LACERDA',5,19,7);
  Q(2,10,1,1,7); Q(89,10,1,1,7); Q(2,26,1,1,7); Q(89,26,1,1,7);
  for(let y=50;y<=62;y++){                                                                     // flutuador listrado
    const hw=Math.round(15-(y-50)*.22), x0=46-hw, w=hw*2;
    const k=y<52?5:y<57?6:y<62?2:6;
    Q(x0,y,w,1,k); Q(x0,y,2,1,Math.min(7,k+1)); Q(x0+w-3,y,3,1,Math.max(1,k-2));
  }
  Q(31,49,30,1,7); Q(31,50,30,1,4);
  return c;
}
let HELI=[], HELI_FLASH, STK={};
function buildSprites(){
  HELI=buildHawk(); HELI_FLASH=buildFlash(HELI[0]); SHIP=buildShip(); BUOY=buildBuoy();
  STK={stand:[buildStick('stand',0),buildStick('stand',1)],hang:[buildStick('hang',0),buildStick('hang',1)],swim:[buildSwimmer(0),buildSwimmer(1)]};
}

/* ================= texturas ================= */
const PAT={}; let SKY=null;
const BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
function makeTile(sz,base,specks,streaks,spA){
  const c=mk(sz,sz), g=c.getContext('2d'); g.fillStyle=base; g.fillRect(0,0,sz,sz);
  for(let i=0;i<specks;i++){ g.fillStyle='rgba(237,230,207,'+(0.04+Math.random()*spA)+')'; g.fillRect(Math.random()*sz|0,Math.random()*sz|0,1,1); }
  for(let i=0;i<streaks;i++){ g.fillStyle='rgba(237,230,207,.09)'; g.fillRect(Math.random()*sz|0,Math.random()*sz|0,2+(Math.random()*5|0),1); }
  return ctx.createPattern(c,'repeat');
}
function buildTextures(){
  PAT.far=makeTile(64,'#0b0b0a',100,6,.2);
  PAT.mid=makeTile(64,'#161615',200,22,.3);
  PAT.front=makeTile(64,'#0d0d0c',130,10,.22);
  PAT.hull=makeTile(64,'#10100f',70,10,.2);
  const w=512,h=260, c=mk(w,h), g=c.getContext('2d'), id=g.createImageData(w,h), d=id.data;
  for(let y=0;y<h;y++){ const fy=y/h, band=Math.pow(Math.sin(Math.PI*fy),1.15);
    for(let x=0;x<w;x++){
      const n=.5+.26*Math.sin(x*TAU*2/w+fy*5)+.16*Math.sin(x*TAU*5/w-fy*9+1.7)+.1*Math.sin(x*TAU*11/w+fy*17);
      const dens=clamp((n-.3)*1.25,0,1)*band;
      if(dens>BAYER[(y&3)*4+(x&3)]/16*0.9+0.04){ const i=(y*w+x)*4, v=48+dens*50; d[i]=v;d[i+1]=v;d[i+2]=v*0.97;d[i+3]=255; }
    }
  }
  g.putImageData(id,0,0); SKY=c;
  CLD1=buildCloud(512,120,1.3,0.36,34,80); CLD2=buildCloud(512,100,4.1,0.44,48,104);
}
/* camadas de nuvens de tempestade (aparecem aos poucos conforme o helicóptero se afasta do porta-aviões) */
let CLD1=null, CLD2=null;
function buildCloud(w,h,seed,thr,vmin,vmax){
  const c=mk(w,h), g=c.getContext('2d'), id=g.createImageData(w,h), d=id.data;
  for(let y=0;y<h;y++){ const fy=y/h, band=1-Math.pow(fy,1.5);
    for(let x=0;x<w;x++){
      const n=.5+.25*Math.sin(x*TAU*3/w+fy*4+seed)+.17*Math.sin(x*TAU*7/w-fy*8+seed*2)+.1*Math.sin(x*TAU*17/w+fy*14+seed*3)+.08*(hash(x*.31+y*1.7+seed)-.5);
      const dens=clamp((n-thr)*2.2,0,1)*band;
      if(dens>BAYER[(y&3)*4+(x&3)]/16*0.9+0.04){ const i=(y*w+x)*4, v=vmin+dens*(vmax-vmin); d[i]=v;d[i+1]=v;d[i+2]=v*0.96;d[i+3]=255; }
    }
  }
  g.putImageData(id,0,0); return c;
}

/* ================= mundo ================= */
function carrierEnv(x){ return 0.2+0.8*sstep(90,300,Math.abs(x-KC)); }
function ondaY(x,t){ return 34*Math.sin(x*0.0215+t*0.5)+12*Math.sin(x*0.047-t*0.75+1.3)+3*Math.sin(x*0.1+t*1.2); }
function midY(x,t){
  if(MAPA&&MAPA.mar) return H*0.64-MAPA.mar(x,t); // central: o mar da fase
  const o=34*Math.sin(x*0.0215+t*0.5)+12*Math.sin(x*0.047-t*0.75+1.3)+3*Math.sin(x*0.1+t*1.2);
  return H*0.64-o*carrierEnv(x);
}
function farY(sx,camX,t){ const x=sx+camX*0.3; return H*0.535-(7*Math.sin(x*0.034+t*0.3)+3*Math.sin(x*0.08-t*0.5)); }
function frontY(sx,camX,t){ const x=sx+camX*1.25; return H*0.86-(24*Math.sin(x*0.0165+t*0.4)+9*Math.sin(x*0.04-t*0.6+0.7)); }
/* central: o que é firme no mapa da fase (telhado, gelo, convés), a torre e o convés da base */
function firmeY(x){ return MAPA&&MAPA.chao?H*0.64-MAPA.chao(x):Infinity; }
function naAgua(x){ return !(x>=HULL_L&&x<=HULL_R)&&midY(x,G.t)<=firmeY(x); }
function torreH(){ return MAPA&&MAPA.torre||ISLH; }
function convesY(t){ return MAPA&&MAPA.conves!==undefined?H*0.64-MAPA.conves:midY(KC,t)-22; }
function floorY(x){
  if(x>=ISL0&&x<=ISL1) return G.deckY-torreH();
  if(x>=HULL_L&&x<=HULL_R) return G.deckY;
  return Math.min(midY(x,G.t),firmeY(x));
}

/* ================= estado ================= */
let state='title';
let TIT=0; // segundos com a tela inicial aberta ("toque para começar" só aparece após TIT_WAIT; central: até lá, uma barra de carregamento)
const TIT_WAIT=3;
/* história: aparece depois do toque na tela inicial; texto digitado, botão PULAR, depois o jogo começa */
let STT=0, SL=null;
const STORY_TXT='Comandante, temos uma emergência! Uma tempestade gigantesca atingiu o mar e afundou várias embarcações. Há náufragos à deriva em jangadas, espalhados a milhas daqui. Seu helicóptero está no convés do porta-aviões, pronto para decolar. Desça a corda, segure-os com firmeza e traga todos em segurança. Mas cuidado: quanto mais longe você for, mais fechado fica o céu... e a tempestade está voltando. Boa sorte, piloto!';
const STORY_LEAD=0.6, STORY_DUR=17, STORY_HOLD=1.5; // atraso antes de digitar, tempo digitando, pausa no fim
const SKIP={x:W0-78,y:10,w:70,h:24};
let G=null;
/* central: a fase escolhida e o mapa dela, montado a cada partida. Nulos: o jogo original */
let FASE=null, MAPA=null;
let MODO=null; // central: 'historia', 'campanha' ou 'arcade'. Diz aonde leva o fim da partida
let PROG={}; try{ PROG=JSON.parse(localStorage.getItem('jpv_fases'))||{}; }catch(e){} // por fase: {e: estrelas, t: melhor tempo}
let ACHADAS={}; try{ ACHADAS=JSON.parse(localStorage.getItem('jpv_achadas'))||{}; }catch(e){} // central: por fase, as estrelas escondidas já pegas (um bit cada)
/* central: o que fica guardado além das fases. Teclas, as somas das conquistas, o que já foi avisado e a campanha em andamento */
const lerGuardado=(k,v)=>{ try{ const x=JSON.parse(localStorage.getItem(k)); return x===null?v:x; }catch(e){ return v; } };
const guardar=(k,v)=>{ try{ if(v===null) localStorage.removeItem(k); else localStorage.setItem(k,JSON.stringify(v)); }catch(e){} };
let TECLAS=lerTeclas(lerGuardado('jpv_teclas',null));
let STATS=lerGuardado('jpv_stats',{}); if(!STATS||typeof STATS!=='object') STATS={};
let VISTOS=lerGuardado('jpv_vistos',null); if(!VISTOS||typeof VISTOS!=='object'||!VISTOS.niveis||!Array.isArray(VISTOS.trofeus)) VISTOS={niveis:{},trofeus:[]};
let OP=lerOperacao(lerGuardado('jpv_operacao',null),CAMPANHA.missoes.length); // a operação da campanha, para continuar depois
let MISSAO=null, MOD=null; // central: a missão da campanha em jogo e o que as melhorias mudam no voo
const ARC={mapa:0,total:0,trocas:0,volta:0,tempo:0}; // central: a partida do arcade, que atravessa mapas
const COTA=8, CURA=40; // a cada COTA resgatados abre o corredor; atravessá-lo conserta CURA% do casco
const somar=(m,n=1)=>{ if(state!=='play'&&state!=='troca') return; STATS[m]=(STATS[m]||0)+n; }; // só o voo de quem joga: o helicóptero da abertura e das cenas voa sozinho
const melhor=(m,v)=>{ if(v>(STATS[m]||0)) STATS[m]=v; };
const INP={left:0,right:0,up:0,down:0}, ZERO={left:0,right:0,up:0,down:0};
let menu=[];
const MENUS=['title','pause','over','win','modos','carta','operacao','oficina','teclas','conquistas']; // central: os estados parados num menu (setas, Enter, mouse)
let BEST=0; try{ BEST=+localStorage.getItem('jpv_best')||0; }catch(e){}
let MUTED=false; try{ MUTED=localStorage.getItem('jpv_mute')==='1'; }catch(e){}

const RAFT_LINES=['AJUDA! AQUI EMBAIXO!','NÃO AGUENTO MAIS!','AINDA ESTOU AQUI! AINDA VIVO!','AQUI! POR FAVOR!','A ONDA VIROU TUDO!'];
const RIDER_LINES=['MINHAS MÃOS ESTÃO ESCORREGANDO!','NÃO POSSO SEGURAR POR MUITO TEMPO!','NÃO OLHE PRA BAIXO!','SEGURA FIRME, PILOTO!'];
const FLING_LINES=['ESSA NÃO É A SAÍDA EXPRESSA!','NÃO! ESTAVA TÃO PERTO!','AAAAH!'];
const SAFE_LINES=['OBRIGADO!','ESTOU VIVO!','CHÃO FIRME!'];
const WET_LINES=['AAAH! A ÁGUA!','ESCORREGUEI!','NÃO! A ONDA ME PEGOU!'];
const SWIM_LINES=['GLUB! ME PEGA DE NOVO!','DESÇA A CORDA! RÁPIDO!','NÃO CONSIGO NADAR POR MUITO TEMPO!','AQUI EMBAIXO! SOCORRO!'];
const WET_MAX=0.28;   // segundos com os pés na água até o náufrago perder o aperto
const GRACE=1.0;      // folga logo após embarcar (ele ainda está saindo da água)

function newGroup(x,n){
  const people=[]; const span=9;
  for(let i=0;i<n;i++) people.push({ox:(i-(n-1)/2)*span,st:'raft',fr:(Math.random()*2)|0,ph:rnd(TAU),x:0,y:0});
  return {x,people,hw:7+n*5,pose:{y:0,rot:0}};
}
/* central: um grupo do mapa da fase: em cima de algo firme, ou boiando num carro ou numa placa de gelo */
function grupoDaFase(d){
  const g=newGroup(d.x,d.pessoas); g.x0=d.x; g.mover=d.mover; g.firme=!!d.firme; g.boia=d.boia;
  return g;
}
function newGame(){
  MAPA=FASE?FASE.criar(KIT):null;
  const g={
    t:0,fn:0,camX:0,shk:0,
    heli:{x:-100,y:0,px:-100,vx:0,vy:0,tilt:0,face:1,fa:1,hp:100,hurtT:0,water:0,landed:false,smokeT:0,dmgAcc:0},
    chain:[],riders:[],board:[],groups:[],safe:[],fly:[],swim:[],thunder:[],storm:0,lt:{next:rnd(5,8),t:0,big:false,amp:0,lx:0,pts:null},parts:[],bubs:[],
    saved:0,lost:0,tor:null,nextTor:MAPA?(MAPA.tornado?MAPA.tornado.em:Infinity):50,level:MAPA&&MAPA.tornado?MAPA.tornado.nivel:0,torInner:0,fimT:0,
    deckY:convesY(0),waterC:midY(KC,0),
    dead:false,deadT:0,hint:'',hintT:0,hinted:{},bubCool:0,chatT:3,drop:0,over:false
  };
  G=g;
  g.heli.y=g.deckY-66; g.camX=g.heli.x-W*0.5+g.heli.face*16; // câmera já assentada (a cena inicial não desliza)
  g.chain=newChain();
  const xs=MAPA?[]:[320,600,880,1180];
  if(MAPA) MAPA.grupos.forEach(d=>g.groups.push(grupoDaFase(d)));
  xs.forEach((x,i)=>g.groups.push(newGroup(x+rnd(-20,20),i===0?3:2+((Math.random()*2)|0))));
  g.brilhos=(FASE&&FASE.coletaveis||[]).map((c,i)=>({x:c.x,a:c.altura,i,velha:!!((ACHADAS[FASE.chave]|0)&(1<<i)),pega:false,ph:rnd(TAU)})); // central
  /* central: caixas de suprimento, os efeitos delas e os da campanha (melhorias e modificadores) */
  MOD=MODO==='campanha'&&OP?efeitos(OP.melhorias):null;
  g.mods=MODO==='campanha'&&MISSAO?MISSAO.modificadores:[];
  g.cap=MOD?MOD.corda:CAP; g.caixas=[]; g.caixaT=rnd(16,24); g.buff={regen:0,escudo:MOD?MOD.escudo:0,turbo:0};
  g.dano=0; g.caiu=0; g.corredor=null; g.vento={x:0,dir:rnd(1)<0.5?-1:1,t:rnd(3,5)};
  if(g.mods.includes('tornado')){ g.nextTor=Math.min(g.nextTor,24); g.level=Math.max(g.level,2); }
  if(MODO==='arcade'&&ARC.volta){ g.level=Math.min(4,g.level+ARC.volta); g.nextTor=Math.min(g.nextTor,60)-8*ARC.volta; } // a cada volta pelos mapas, tornado mais cedo e mais forte
  poseGroups();
}
const temMod=m=>G.mods.includes(m);
/* central: quantas pessoas a partida pede. No arcade não acaba: o que conta é o corredor */
function metaDaPartida(){ return MODO==='arcade'?Infinity:MISSAO&&MISSAO.meta||(FASE?FASE.meta:Infinity); }
/* central: as estrelas escondidas. Pegar uma vale na hora, mesmo perdendo a partida */
const temBrilho=b=>!b.velha&&!b.pega;
function pegarBrilhos(){
  const h=G.heli, tip=G.chain[G.chain.length-1];
  for(const b of G.brilhos){
    if(!temBrilho(b)) continue;
    const y=H*0.64-b.a;
    if(Math.hypot(b.x-h.x,(y-h.y)*1.5)>20&&Math.hypot(b.x-tip.x,y-tip.y)>11) continue;
    b.pega=true; G.achou=(G.achou||0)+1;
    ACHADAS[FASE.chave]=(ACHADAS[FASE.chave]|0)|(1<<b.i); try{ localStorage.setItem('jpv_achadas',JSON.stringify(ACHADAS)); }catch(e){}
    burst(b.x,y,14,CREAM,70,20,0.8,1); [880,1175,1568].forEach((f,k)=>setTimeout(()=>Snd.blip(f,f*1.01,0.09,'square',0.08),k*70));
    const n=G.brilhos.filter(x=>x.velha||x.pega).length; G.hint=''; G.hintT=0; hint('brilho'+b.i,'ESTRELA ESCONDIDA '+n+'/'+G.brilhos.length,2.6);
  }
}
function drawBrilhos(){
  for(const b of G.brilhos){
    if(b.pega) continue;
    const sx=Math.round(b.x-G.camX), y=Math.round(H*0.64-b.a+Math.sin(G.t*2+b.ph)*2); if(sx<-12||sx>W+12) continue;
    if(b.velha){ ctx.globalAlpha=0.3; estrela(sx-3,y-3,false); ctx.globalAlpha=1; continue; } // já é sua: só o contorno, para saber que achou
    const p=(Math.sin(G.t*5+b.ph)+1)/2, r=3+Math.round(p*2);
    ctx.fillStyle='rgba(237,230,207,'+(0.1+p*0.12)+')'; ctx.fillRect(sx-7,y-7,15,15);
    ctx.fillStyle=CREAM; ctx.fillRect(sx,y-3-r,1,r); ctx.fillRect(sx,y+4,1,r); ctx.fillRect(sx-3-r,y,r,1); ctx.fillRect(sx+4,y,r,1); // o brilho em cruz
    estrela(sx-3,y-3,true);
  }
}
function anchor(){
  const h=G.heli, lx=(HAX-HBW/2)*h.fa, ly=HAY-HBH/2+1, c=Math.cos(h.tilt), s=Math.sin(h.tilt);
  return {x:h.x+lx*c-ly*s, y:h.y+lx*s+ly*c};
}
function newChain(){
  const a=anchor(), c=[];
  for(let i=0;i<ROPE_N;i++) c.push({x:a.x,y:a.y+i*ROPE_SEG,px:a.x,py:a.y+i*ROPE_SEG});
  return c;
}
function poseGroups(){
  for(const g of G.groups){
    if(g.mover) g.x=g.x0+g.mover();
    if(g.firme){ g.pose.y=firmeY(g.x); g.pose.rot=0; continue; }
    const y=midY(g.x,G.t), s=(midY(g.x+12,G.t)-midY(g.x-12,G.t))/24;
    g.pose.y=y; g.pose.rot=Math.atan(s)*0.8;
  }
}
function personPos(g,p){
  if(g.firme){ const x=g.x+p.ox, y=firmeY(x); return {x,y:(y===Infinity?g.pose.y:y)+1}; }
  const r=g.pose, c=Math.cos(r.rot), s=Math.sin(r.rot); return {x:g.x+p.ox*c, y:r.y-3+p.ox*s-(g.boia?g.boia.altura:0)}; }
function riderPos(i){ const a=G.chain[ROPE_N-1+i], b=G.chain[ROPE_N+i]; return a&&b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2}:null; }
function say(text,getPos,dur=2.6){
  if(!G||G.bubs.length>=3||G.bubCool>0) return;
  G.bubs.push({text,getPos,t:0,dur}); G.bubCool=0.9;
}
function hint(key,text,dur=3.4){ if(G.hinted[key]) return; G.hinted[key]=1; G.hint=text; G.hintT=dur; }

/* ================= áudio ================= */
const Snd={ac:null,m:null,rotorG:null,torG:null,
  init(){
    try{
      if(this.ac){ if(this.ac.state==='suspended') this.ac.resume(); return; }
      const AC=window.AudioContext||window.webkitAudioContext; if(!AC) return;
      const ac=this.ac=new AC(); const m=this.m=ac.createGain(); m.gain.value=MUTED?0:0.55*volume(); m.connect(ac.destination);
      const nb=ac.createBuffer(1,ac.sampleRate*2.5,ac.sampleRate), d=nb.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1;
      this.nb=nb;
      const loop=(rate)=>{ const s=ac.createBufferSource(); s.buffer=nb; s.loop=true; s.playbackRate.value=rate; return s; };
      const rs=loop(1), hp=ac.createBiquadFilter(); hp.type='highpass'; hp.frequency.value=1600; const rg=ac.createGain(); rg.gain.value=0.07;
      rs.connect(hp); hp.connect(rg); rg.connect(m); rs.start();
      const ro=loop(0.5), lp=ac.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=380; const rog=ac.createGain(); rog.gain.value=0.06;
      ro.connect(lp); lp.connect(rog); rog.connect(m); ro.start();
      const lfo=ac.createOscillator(); lfo.type='square'; lfo.frequency.value=14; const lg=ac.createGain(); lg.gain.value=0.05; lfo.connect(lg); lg.connect(rog.gain); lfo.start();
      this.rotorG=rog;
      const ts=loop(0.35), tl=ac.createBiquadFilter(); tl.type='lowpass'; tl.frequency.value=260; const tg=ac.createGain(); tg.gain.value=0;
      ts.connect(tl); tl.connect(tg); tg.connect(m); ts.start(); this.torG=tg;
    }catch(e){}
  },
  suspend(){ try{ if(this.ac&&this.ac.state==='running') this.ac.suspend(); }catch(e){} },
  resume(){ try{ if(this.ac&&this.ac.state==='suspended') this.ac.resume(); }catch(e){} },
  setMute(v){ MUTED=v; try{ localStorage.setItem('jpv_mute',v?'1':'0'); }catch(e){} this.ajustar(); },
  ajustar(){ try{ if(this.m) this.m.gain.value=MUTED?0:0.55*volume(); }catch(e){} }, // central: segue o volume do site
  fechar(){ try{ if(this.ac) this.ac.close(); }catch(e){} this.ac=null; },
  tor(v){ try{ if(this.torG) this.torG.gain.value=v; }catch(e){} },
  blip(f1,f2,dur,type='square',vol=0.12){
    try{ if(!this.ac||MUTED) return; const ac=this.ac, o=ac.createOscillator(), g=ac.createGain(), t=ac.currentTime;
      o.type=type; o.frequency.setValueAtTime(f1,t); o.frequency.linearRampToValueAtTime(f2,t+dur);
      g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(0.001,t+dur); o.connect(g); g.connect(this.m); o.start(t); o.stop(t+dur+0.02); }catch(e){}
  },
  burst(dur,freq,vol=0.2){
    try{ if(!this.ac||MUTED) return; const ac=this.ac, s=ac.createBufferSource(), f=ac.createBiquadFilter(), g=ac.createGain(), t=ac.currentTime;
      s.buffer=this.nb; f.type='lowpass'; f.frequency.value=freq; g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(0.001,t+dur);
      s.connect(f); f.connect(g); g.connect(this.m); s.start(t,Math.random()); s.stop(t+dur+0.02); }catch(e){}
  }
};

/* ================= partículas ================= */
function burst(x,y,n,col,spd=60,up=30,life=0.8,size=1){
  const P=G.parts; for(let i=0;i<n&&P.length<140;i++) P.push({x,y,vx:rnd(-spd,spd),vy:rnd(-spd,spd)-up,t:0,life:life*rnd(.6,1.2),col,size,g:140});
}
function smokePuff(x,y){ if(G.parts.length<140) G.parts.push({x,y,vx:rnd(-8,8),vy:rnd(-22,-10),t:0,life:1.1,col:'#8d8a80',size:2,g:-4,smoke:1}); }

/* ================= dano / morte ================= */
function hurt(d){
  const h=G.heli; if(G.dead||state!=='play'||G.fimT>0) return;
  if(G.buff.escudo>0) return; // central: o escudo da caixa segura tudo
  d*=(MOD?MOD.dano:1)*(temMod('fragil')?1.5:1); G.dano+=d; // central: melhorias e modificadores da campanha
  h.hp-=d; h.hurtT=0.18; h.dmgAcc+=d; G.shk=Math.max(G.shk,1.2);
  if(h.dmgAcc>=1.2){ h.dmgAcc=0; burst(h.x+rnd(-14,14),h.y+rnd(-6,8),3,RED,50,10,0.7,1); burst(h.x+rnd(-16,16),h.y+rnd(-8,6),2,CREAM,40,20,0.6,1); Snd.burst(0.12,700,0.12); }
  if(h.hp<=0){ h.hp=0; die(); }
}
function die(){
  if(G.dead) return; G.dead=true; G.deadT=0;
  const rs=G.riders.slice(); G.riders.length=0; G.chain.length=ROPE_N;
  rs.forEach((p,i)=>{ const q=G.heli; G.fly.push({x:q.x+rnd(-8,8),y:q.y+30+i*8,vx:rnd(-50,50),vy:rnd(-40,20),rot:rnd(TAU),vr:rnd(-7,7),t:0}); });
  for(const b of G.board) b.p.st='raft'; G.board.length=0;
  burst(G.heli.x,G.heli.y,16,RED,80,30,1,2); burst(G.heli.x,G.heli.y,10,CREAM,70,10,1,1);
  Snd.burst(0.5,500,0.3); G.shk=4;
  if(rs.length){ say('AAAAH!',()=>({x:G.heli.x,y:G.heli.y+24}),1.8); }
}
function fling(){
  const p=G.riders.pop(); const n=G.chain.pop(), a=G.chain[G.chain.length-1];
  const mx=(a.x+n.x)/2, my=(a.y+n.y)/2, T=G.tor;
  const o={x:mx,y:my,vx:(Math.random()<.5?-1:1)*rnd(55,110),vy:rnd(-120,-40),rot:0,vr:rnd(-9,9),t:0};
  G.fly.push(o); G.lost++;
  const bubble=pick(FLING_LINES); G.bubCool=0; say(bubble,()=>({x:o.x,y:o.y}),2.2);
  Snd.blip(520,160,0.35,'sawtooth',0.1);
}

/* ================= atualização ================= */
function update(dt){
  G.t+=dt; G.fn++;
  if(state==='title') TIT+=dt;
  else if(state==='story'){ STT+=dt; if(STT>STORY_LEAD+storyDur()+STORY_HOLD) startGame(); }
  const h=G.heli, play=state==='play';
  G.waterC=midY(KC,G.t); G.deckY=convesY(G.t);
  poseGroups();
  G.shk=Math.max(0,G.shk-dt*6); G.bubCool=Math.max(0,G.bubCool-dt); h.hurtT=Math.max(0,h.hurtT-dt);

  /* helicóptero */
  const I=(play&&!G.dead)?INP:ZERO;
  const dx=I.right-I.left, dy=I.down-I.up;
  const vel=(MOD?MOD.velocidade:1)*(G.buff.turbo>0?1.4:1); // central: motor novo da campanha e turbo da caixa
  const ax=(dx?300:170)*dt*vel, ay=(dy?280:200)*dt*vel;
  h.vx+=clamp(dx*88*vel-h.vx,-ax,ax); h.vy+=clamp(dy*70*vel-h.vy,-ay,ay);
  if(play&&!G.dead&&temMod('vento')) soprar(dt); // central
  if(!play&&!G.dead){ h.vy+=clamp((G.deckY-66+Math.sin(G.t*0.9)*6-h.y)*1.2-h.vy,-30*dt,30*dt); } // paira na tela inicial
  if(G.dead){ h.vy+=300*dt; h.vx*=0.995; if(!G.over) h.tilt+=dt*2.2; }
  if(dx>0&&h.vx>18) h.face=1; else if(dx<0&&h.vx<-18) h.face=-1;
  h.fa+=(h.face-h.fa)*Math.min(1,dt*9);

  updTornado(dt);

  h.px=h.x; h.x+=h.vx*dt; h.y+=h.vy*dt+Math.sin(G.t*2.3)*0.06;
  if(h.x<-300){ h.x=-300; if(h.vx<0) h.vx=0; }
  if(h.y<30){ h.y=30; if(h.vy<0) h.vy=0; }
  if(MAPA){ // central
    if(h.x>MAPA.fim){ h.x=MAPA.fim; if(h.vx>0) h.vx=0; hint('fim','NÃO HÁ NINGUÉM PARA LÁ. VOLTE',3); }
    baterNaParede();
  }
  // ilha do porta-aviões: parede
  const top=G.deckY-torreH(), wl0=ISL0-HBW*0.55, wl1=ISL1+HBW*0.55;
  if(!G.dead&&h.y+HB>top+3&&h.y-HB<G.deckY&&h.x>wl0&&h.x<wl1){ h.x=(h.px<=(ISL0+ISL1)/2)?wl0:wl1; h.vx=0; }
  // chão
  h.landed=false;
  const gy=Math.min(floorY(h.x-10),floorY(h.x),floorY(h.x+10));
  if(h.y+HB>=gy-0.5){
    const water=MAPA?![h.x-10,h.x,h.x+10].some(x=>!naAgua(x)&&floorY(x)<=gy+3):gy>G.deckY+4&&!(h.x>=HULL_L&&h.x<=HULL_R);
    h.y=gy-HB;
    if(G.dead){ if(!G.over){ G.over=true; burst(h.x,gy,22,CREAM,70,70,0.9,1); Snd.burst(0.5,900,0.3); G.shk=3; } h.vy=0; h.vx=0; }
    else if(water){ h.vy=Math.min(h.vy,-34); hurt(13*dt); if(Math.random()<dt*14) burst(h.x+rnd(-12,12),gy,2,CREAM,30,50,0.6,1); if(!h.water){ Snd.burst(0.25,1400,0.18); } h.water=0.25; }
    else { h.vy=Math.min(h.vy,0); h.landed=true; }
  }
  h.water=Math.max(0,h.water-dt);
  if(h.landed&&play&&!G.dead&&(!MAPA||(h.x>=HULL_L-10&&h.x<=HULL_R+10))){ h.hp=Math.min(100,h.hp+9*dt); }
  if(play&&!G.dead){ // central: reparos da caixa e da oficina; o tempo de voo das conquistas
    if(G.buff.regen>0) h.hp=Math.min(100,h.hp+6*dt);
    if(MOD&&MOD.reparo&&!h.landed) h.hp=Math.min(100,h.hp+MOD.reparo*dt);
    somar('segundosVoo',dt);
  }
  for(const k in G.buff) G.buff[k]=Math.max(0,G.buff[k]-dt);
  const tt=clamp(h.vx/88,-1,1)*0.17+(G.torInner?Math.sin(G.t*9)*0.2:0);
  if(!G.dead) h.tilt+=(tt-h.tilt)*Math.min(1,dt*7);
  if(h.hp<45&&!G.dead){ h.smokeT-=dt; if(h.smokeT<=0){ h.smokeT=0.11; smokePuff(h.x-h.fa*24,h.y-2); } }
  if(G.dead){ G.deadT+=dt; h.smokeT-=dt; if(h.smokeT<=0){ h.smokeT=0.06; smokePuff(h.x,h.y-4); } if(G.over&&G.deadT>1.6&&state==='play') endGame(); }

  /* câmera */
  const tgt=h.x-W*0.5+h.face*16;
  G.camX+=(tgt-G.camX)*Math.min(1,dt*4);

  /* tempestade por distância: quanto mais longe do porta-aviões, mais nuvens e raios (volta a abrir ao se aproximar) */
  const stT=MAPA&&MAPA.tempestade!==undefined?MAPA.tempestade:sstep(200,1000,Math.abs(h.x-KC));
  G.storm+=(stT-G.storm)*Math.min(1,dt*(stT>G.storm?0.6:0.35));
  updLightning(dt);

  if(MAPA&&MAPA.passo) MAPA.passo(dt); // central: os perigos da fase
  stepChain(dt);
  if(MAPA) alagar();
  if(play&&!G.dead){ updBoard(dt); updWet(dt); updDeliver(dt); pegarBrilhos(); }
  updCaixas(dt); // central
  if(MODO==='arcade'&&play&&!G.dead) updCorredor(dt);
  updSwim(dt);
  updSafeFly(dt);
  updGroups();
  updChat(dt);

  for(let i=G.parts.length-1;i>=0;i--){ const p=G.parts[i]; p.t+=dt; p.vy+=p.g*dt; p.x+=p.vx*dt; p.y+=p.vy*dt; if(p.t>p.life) G.parts.splice(i,1); }
  for(let i=G.bubs.length-1;i>=0;i--){ const b=G.bubs[i]; b.t+=dt; if(b.t>b.dur) G.bubs.splice(i,1); }
  G.hintT=Math.max(0,G.hintT-dt);
  if(play&&!G.dead){
    if(G.fn%60===0&&G.t<9) hint('start',FASE?FASE.aviso:'VÁ ATÉ OS NÁUFRAGOS',4.5);
    if(G.fn%90===0) conferir(); // central: as conquistas que sobem no meio do voo
    if(G.saved>=metaDaPartida()){ if(!G.fimT) tocarVitoria(); G.fimT+=dt; if(G.fimT>1.8) vencer(); }
    else if(temMod('relogio')&&G.t>=FASE.tempo){ G.esgotou=true; endGame(); } // central: na campanha, o tempo vira limite
  }
}
/* central: o vento da campanha. Rajadas de lado, com aviso, que mudam de direção */
function soprar(dt){
  const V=G.vento; V.t-=dt;
  if(V.t<=0){ V.dir=-V.dir; V.t=rnd(7,11); G.hinted.vento=0; hint('vento',V.dir>0?'O VENTO VIROU: AGORA EMPURRA PARA A DIREITA':'O VENTO VIROU: AGORA EMPURRA PARA A ESQUERDA',2.6); Snd.burst(1.4,300,0.12); }
  V.x+=(V.dir*(V.t>1.2?1:0.25)-V.x)*Math.min(1,dt*1.5);
  G.heli.vx+=V.x*58*dt;
  if(Math.random()<dt*8) G.parts.length<140&&G.parts.push({x:G.camX+(V.x>0?-4:W+4),y:rnd(30,H*0.6),vx:V.x*rnd(160,240),vy:rnd(-6,6),t:0,life:rnd(1.4,2.2),col:'rgba(237,230,207,.5)',size:1,g:0});
}

/* central: caixas de suprimento. Caem de paraquedas na frente do helicóptero, boiam um tempo e dão um efeito curto */
const CAIXAS={regen:{nome:'REPAROS',seg:8},escudo:{nome:'ESCUDO',seg:8},turbo:{nome:'TURBO',seg:10}};
function soltarCaixa(){
  const h=G.heli, fim=MAPA&&MAPA.fim!==Infinity?MAPA.fim-30:Infinity;
  let x=h.x+(h.face||1)*rnd(70,190); if(x<HULL_R+40) x=HULL_R+40+rnd(60); x=Math.min(x,fim);
  const r=Math.random(), tipo=h.hp<55&&r<0.6?'regen':r<0.42?'regen':r<0.72?'escudo':'turbo';
  G.caixas.push({x,y:-12,tipo,pousou:false,vida:22,ph:rnd(TAU)});
}
function updCaixas(dt){
  if(state!=='play'||G.dead) return;
  G.caixaT-=dt; if(G.caixaT<=0){ G.caixaT=rnd(22,34)*(MODO==='arcade'?0.8:1); if(G.caixas.length<2) soltarCaixa(); }
  const h=G.heli, tip=G.chain[G.chain.length-1];
  for(let i=G.caixas.length-1;i>=0;i--){
    const c=G.caixas[i], chao=floorY(c.x)-5;
    if(!c.pousou){ c.y+=28*dt; c.x+=Math.sin(G.t*1.3+c.ph)*8*dt; if(c.y>=chao){ c.pousou=true; burst(c.x,chao+4,5,CREAM,30,30,0.5,1); } }
    else { c.y=chao+Math.sin(G.t*2.4+c.ph)*1.2; c.vida-=dt; if(c.vida<=0){ G.caixas.splice(i,1); continue; } }
    if(Math.hypot(c.x-h.x,(c.y-h.y)*1.4)<22||Math.hypot(c.x-tip.x,c.y-tip.y)<12){
      G.caixas.splice(i,1); G.buff[c.tipo]=CAIXAS[c.tipo].seg; somar('caixas');
      burst(c.x,c.y,12,CREAM,60,30,0.6,1); Snd.blip(600,1200,0.16,'triangle',0.13); setTimeout(()=>Snd.blip(900,1500,0.12,'triangle',0.1),110);
      G.hint=''; G.hintT=0; G.hinted.caixa=0; hint('caixa',CAIXAS[c.tipo].nome+'!',1.8);
    }
  }
}
/* central: no arcade, a cada COTA resgatados abre um corredor no céu. Atravessá-lo, com a corda vazia, leva ao próximo mapa */
function abrirCorredor(){
  const h=G.heli, fim=MAPA&&MAPA.fim!==Infinity?MAPA.fim-70:Infinity;
  let x=h.x+(h.x>400?-1:1)*rnd(320,420); x=clamp(x,HULL_R+120,fim);
  let topo=0; if(MAPA&&MAPA.chao) for(let d=-60;d<=60;d+=5){ const a=MAPA.chao(x+d); if(a>topo) topo=a; }
  G.corredor={x,a:clamp(topo+70,130,205),dentro:0};
  G.hint=''; G.hintT=0; hint('corredor','CORREDOR ABERTO! ATRAVESSE COM A CORDA VAZIA',4);
  [392,523,659].forEach((f,i)=>setTimeout(()=>Snd.blip(f,f*1.5,0.18,'triangle',0.09),i*140));
}
function updCorredor(dt){
  if(!G.corredor){ if(G.saved>=COTA) abrirCorredor(); return; }
  const C=G.corredor, h=G.heli, y=H*0.64-C.a;
  if(Math.abs(h.x-C.x)<26&&Math.abs(h.y-y)<22){
    if(G.riders.length||G.board.length){ C.dentro=0; hint('corda','ENTREGUE QUEM ESTÁ NA CORDA PRIMEIRO',3); return; }
    C.dentro+=dt; if(C.dentro>=0.7) comecarTroca();
  } else C.dentro=Math.max(0,C.dentro-dt*2);
}
/* a vinheta: fecha no helicóptero, troca o mapa no escuro e abre no novo, com o casco consertado */
let TROCA=null;
const T_FECHA=0.7, T_ESPERA=1.15, T_ABRE=0.75;
function comecarTroca(){
  const lista=FASES.filter(f=>f.chave!=='mar-aberto'), prox=lista[ARC.mapa%lista.length];
  TROCA={t:0,fase:prox,hp:G.heli.hp,cx:G.heli.x-G.camX,cy:G.heli.y,feito:false,n:ARC.trocas+2};
  ARC.trocas++; ARC.tempo+=G.t; melhor('arcadeMapas',ARC.trocas);
  state='troca'; setUI(); Snd.tor(0); Snd.burst(0.9,600,0.12); conferir();
}
function passoTroca(dt){
  const T=TROCA; T.t+=dt;
  if(!T.feito&&T.t>=T_FECHA){
    T.feito=true; ARC.mapa++; if(ARC.mapa%FASES.filter(f=>f.chave!=='mar-aberto').length===0) ARC.volta++;
    FASE=T.fase; newGame(); G.jogada=true; G.heli.hp=Math.min(100,T.hp+CURA); G.buff.regen=4; T.cx=G.heli.x-G.camX; T.cy=G.heli.y;
  }
  if(T.t>=T_FECHA+T_ESPERA+T_ABRE){ TROCA=null; state='play'; setUI(); }
}
function drawTroca(){
  const T=TROCA, R0=Math.hypot(W,H), e=x=>x*x*(3-2*x);
  let r=0; if(T.t<T_FECHA) r=R0*(1-e(T.t/T_FECHA)); else if(T.t>T_FECHA+T_ESPERA) r=R0*e(clamp((T.t-T_FECHA-T_ESPERA)/T_ABRE,0,1));
  const cx=Math.round(T.cx), cy=Math.round(T.cy);
  ctx.fillStyle='#000'; ctx.beginPath(); ctx.rect(0,0,W,H); if(r>1) ctx.arc(cx,cy,r,0,TAU,true); ctx.fill();
  if(r>1){ ctx.strokeStyle='rgba(237,230,207,.55)'; ctx.lineWidth=2; ctx.setLineDash([6,4]); ctx.beginPath(); ctx.arc(cx,cy,r,0,TAU); ctx.stroke(); ctx.setLineDash([]); }
  if(T.t>T_FECHA*0.8&&T.t<T_FECHA+T_ESPERA+0.2){
    const a=clamp(Math.min(T.t-T_FECHA*0.8,T_FECHA+T_ESPERA+0.2-T.t)*5,0,1); ctx.globalAlpha=a;
    drawText('MAPA '+T.n,W/2,H*0.42,DIM,1,'center'); drawText(T.fase.nome,W/2,H*0.42+14,CREAM,2,'center');
    drawText('CASCO +'+CURA+'%',W/2,H*0.42+44,CREAM,1,'center'); ctx.globalAlpha=1;
  }
}
/* central: encostar de lado num prédio, num iceberg ou na encosta segura o helicóptero; rápido demais, amassa o casco */
function baterNaParede(){
  const h=G.heli, dentro=x=>{ let m=Infinity; for(const d of [-20,-10,0,10,20]) m=Math.min(m,firmeY(x+d)); return h.y+HB-m; };
  const agora=dentro(h.x); if(agora<=6) return;
  if(agora>dentro(h.px)+0.01){
    if(!G.dead&&Math.abs(h.vx)>44){ hurt(Math.abs(h.vx)*0.09); G.shk=Math.max(G.shk,2); Snd.burst(0.2,480,0.22); burst(h.x+Math.sign(h.vx)*24,h.y,5,CREAM,50,10,0.5,1); }
    h.x=h.px; h.vx*=-0.3;
  }
  const preso=dentro(h.x); if(preso>6) h.x+=dentro(h.x-2)<dentro(h.x+2)?-0.8:0.8; // a parede é que andou
}
/* central: a água passou do telhado ou do convés: quem estava ali vai nadar */
function alagar(){
  for(const g of G.groups){
    if(!g.firme||midY(g.x,G.t)>g.pose.y-3) continue;
    for(const p of g.people) if(p.st==='raft'){
      const q=personPos(g,p); p.st='foi';
      G.swim.push({x:q.x,y:midY(q.x,G.t),vx:0,vy:0,rot:0,vr:0,t:0,ph:p.ph,st:'swim',armed:true,cry:rnd(0.5,4)});
    }
    g.people=g.people.filter(p=>p.st!=='foi');
  }
}

function stepChain(dt){
  const c=G.chain, a=anchor(), n=c.length;
  c[0].x=a.x; c[0].y=a.y; c[0].px=a.x; c[0].py=a.y;
  const gust=G.torInner?1:0;
  for(let i=1;i<n;i++){
    const p=c[i], vx=(p.x-p.px)*0.985, vy=(p.y-p.py)*0.985;
    p.px=p.x; p.py=p.y; p.x+=vx+(gust?Math.sin(G.t*13+i)*0.35:0)+G.vento.x*0.035*i/n; p.y+=vy+520*dt*dt; // central: o vento da campanha leva a corda
  }
  for(let it=0;it<8;it++){
    for(let i=1;i<n;i++){
      const A=c[i-1], B=c[i], r=i<ROPE_N?ROPE_SEG:RIDER_SEG;
      let ddx=B.x-A.x, ddy=B.y-A.y, d=Math.hypot(ddx,ddy)||0.0001, f=(d-r)/d;
      if(i===1){ B.x-=ddx*f; B.y-=ddy*f; } else { A.x+=ddx*f*0.5; A.y+=ddy*f*0.5; B.x-=ddx*f*0.5; B.y-=ddy*f*0.5; }
    }
  }
  for(let i=1;i<n;i++){ const p=c[i], fy=floorY(p.x); if(p.y>fy){
    if(MAPA&&p.y-fy>6&&floorY(p.px)>p.y-1) p.x=p.px; // central: encostou de lado numa parede, em vez de saltar para cima dela
    else { p.y=fy; p.py=fy+(p.y-p.py)*0; }
  } }
}

function updBoard(dt){
  const h=G.heli, tip=G.chain[G.chain.length-1];
  if(G.riders.length+G.board.length<G.cap){ // central: o guincho da campanha leva mais
    let go=false;
    outer: for(const g of G.groups){
      if(Math.abs(g.x-h.x)>80) continue;
      for(const p of g.people){
        if(p.st!=='raft') continue;
        const pp=personPos(g,p), ex=pp.x-tip.x, ey=(pp.y-9)-tip.y;
        if(ex*ex+ey*ey<13*13&&Math.abs(h.vx)<70){
          p.st='board'; p.bt=0; p.from={x:pp.x,y:pp.y-4}; p.x=pp.x; p.y=pp.y-4; G.board.push({p,g});
          Snd.blip(420,760,0.12,'square',0.1); go=true;
          break outer;
        }
      }
    }
    // náufragos que caíram na água e estão nadando: a ponta da corda os pega de novo
    if(!go&&Math.abs(h.vx)<70) for(let i=0;i<G.swim.length;i++){
      const s=G.swim[i]; if(s.st!=='swim') continue;
      const ex=s.x-tip.x, ey=(s.y-7)-tip.y, d2=ex*ex+ey*ey;
      if(!s.armed){ if(d2>26*26) s.armed=true; continue; } // recém-caído: a corda precisa se afastar e descer de novo para ele se segurar
      if(d2<15*15){
        G.swim.splice(i,1); somar('pescados'); // central
        const p={st:'board',bt:0,from:{x:s.x,y:s.y-6},x:s.x,y:s.y-6,ph:s.ph};
        G.board.push({p,g:null});
        Snd.blip(420,760,0.12,'square',0.1);
        break;
      }
    }
  }
  for(let i=G.board.length-1;i>=0;i--){
    const b=G.board[i], p=b.p; p.bt+=dt; const f=clamp(p.bt/0.28,0,1), tn=G.chain[G.chain.length-1];
    p.x=lerp(p.from.x,tn.x,f); p.y=lerp(p.from.y,tn.y+4,f)-Math.sin(f*Math.PI)*8;
    if(f>=1){
      G.board.splice(i,1); if(b.g){ const ix=b.g.people.indexOf(p); if(ix>=0) b.g.people.splice(ix,1); }
      const last=G.chain[G.chain.length-1];
      G.chain.push({x:last.x,y:last.y+RIDER_SEG,px:last.x,py:last.y+RIDER_SEG});
      p.st='rider'; p.ph=rnd(TAU); p.wet=0; p.grace=GRACE; G.riders.push(p); if(G.riders.length===G.cap) somar('cordaCheia'); // central
      hint('carry','LEVE-OS '+(FASE?FASE.base.ao:'AO PORTA-AVIÕES'),4);
      Snd.blip(620,980,0.14,'square',0.1);
      G.chatT=Math.min(G.chatT,0.8);
    }
  }
}
/* colisão com a água: se os pés de um náufrago na corda tocam a onda por um instante, ele perde o aperto,
   cai e fica boiando/nadando até a corda descer de novo até ele */
function updWet(dt){
  for(let i=G.riders.length-1;i>=0;i--){
    const p=G.riders[i], b=G.chain[ROPE_N+i]; if(!b) continue;
    if(p.grace>0) p.grace-=dt;
    const wy=midY(b.x,G.t);
    const onShip=b.x>HULL_L-6&&b.x<HULL_R+6||MAPA&&!naAgua(b.x); // sobre o navio não é água
    if(!onShip&&b.y>=wy-2){
      if(p.grace<=0) p.wet+=dt;                         // recém-içado: só respinga, ainda não solta
      if(Math.random()<dt*10) burst(b.x+rnd(-4,4),wy,1,CREAM,24,36,0.5,1);
      if(p.wet>=WET_MAX*(MOD?MOD.pegada:1)){ dropRider(i); continue; }
    } else p.wet=Math.max(0,p.wet-dt*1.5);
  }
}
function dropRider(i,falas=WET_LINES){
  const p=G.riders[i], a=G.chain[ROPE_N-1+i], b=G.chain[ROPE_N+i];
  let x=(a.x+b.x)/2; const y=(a.y+b.y)/2, wy=midY(x,G.t);
  G.riders.splice(i,1); G.chain.splice(ROPE_N+i,1); G.caiu++; // central: conta para a conquista de não deixar ninguém cair
  const mid=(HULL_L+HULL_R)/2; x=x<mid?Math.min(x,HULL_L-8):Math.max(x,HULL_R+8); // nunca cai "dentro" do casco
  const s={x,y:Math.min(y,wy-2),vx:rnd(-14,14),vy:-28,rot:0,vr:rnd(-5,5),t:0,ph:p.ph,st:'fall',armed:false,cry:rnd(1.2,2.4)};
  G.swim.push(s); if(G.swim.length>10&&!MAPA) G.swim.shift();
  if(falas===WET_LINES){ burst(x,wy,9,CREAM,45,55,0.6,1); Snd.burst(0.3,1300,0.18); } Snd.blip(380,110,0.3,'sawtooth',0.08);
  G.bubCool=0; say(pick(falas),()=>({x:s.x,y:s.y-8}),2);
  if(falas===WET_LINES) hint('wet','NA ÁGUA! DESÇA A CORDA PARA PEGÁ-LO',4.2);
}
/* central: para que lado a água fica mais perto */
function foraDaParede(x){ for(let d=6;d<400;d+=6){ if(naAgua(x-d)) return -1; if(naAgua(x+d)) return 1; } return -1; }
function updSwim(dt){
  const mid=(HULL_L+HULL_R)/2;
  for(let i=G.swim.length-1;i>=0;i--){
    const s=G.swim[i]; s.t+=dt;
    const wy=midY(s.x,G.t);
    if(s.st==='fall'){
      s.vy+=260*dt; s.x+=s.vx*dt; s.y+=s.vy*dt; s.rot+=s.vr*dt;
      const w2=midY(s.x,G.t), fy=firmeY(s.x);
      if(fy<w2&&s.y>=fy-2){ // central: caiu em cima de algo firme e fica esperando ali; ao lado de uma parede, escorrega por fora
        if(s.y<fy+14){ const g=grupoDaFase({x:s.x,pessoas:1,firme:true}); G.groups.push(g); G.swim.splice(i,1); }
        else s.x+=foraDaParede(s.x)*60*dt;
        continue;
      }
      if(s.y>=w2-2||s.t>3){ s.st='swim'; s.y=w2; s.t=0; s.vx=0; burst(s.x,w2,7,CREAM,40,45,0.5,1); Snd.burst(0.2,1500,0.12); }
    } else {
      s.x+=Math.sin(G.t*0.8+s.ph)*5*dt;                 // braçadas: vai e vem, sem sair do lugar
      if(s.x>HULL_L-6&&s.x<HULL_R+6) s.x+=(s.x<mid?-1:1)*24*dt;
      else if(MAPA&&!naAgua(s.x)) s.x+=foraDaParede(s.x)*30*dt;
      s.y+=(wy-s.y)*Math.min(1,dt*14);                  // acompanha a onda
      if(Math.random()<dt*3) burst(s.x+rnd(-6,6),wy,1,CREAM,20,30,0.4,1);
      s.cry-=dt;
      if(s.cry<=0){
        s.cry=rnd(4,7);
        const sx=s.x-G.camX;
        if(state==='play'&&!G.dead&&sx>10&&sx<W-10) say(pick(SWIM_LINES),()=>({x:s.x,y:s.y-8}),2.6);
      }
    }
  }
}
function updDeliver(dt){
  const L=G.chain, bottom=L[L.length-1];
  if(G.riders.length&&bottom.x>HULL_L+3&&bottom.x<HULL_R-3&&!(bottom.x>ISL0-3&&bottom.x<ISL1+3)&&bottom.y>=G.deckY-4){
    G.drop-=dt;
    if(G.drop<=0){
      G.drop=0.55; G.riders.pop(); const n=L.pop();
      { const left=n.x<(ISL0+ISL1)/2; G.safe.push({x:n.x,y:G.deckY,vx:(left?1:-1)*rnd(17,24),tx:left?ISL0:ISL1,t:0,fr:0}); }
      G.saved++; somar('resgatados');
      if(MODO==='arcade'){ ARC.total++; melhor('arcadeRecorde',ARC.total); if(ARC.total>BEST){ BEST=ARC.total; try{ localStorage.setItem('jpv_best',String(BEST)); }catch(e){} } } // central: o recorde do arcade soma os mapas
      Snd.blip(500,900,0.1,'triangle',0.14); setTimeout(()=>Snd.blip(900,1300,0.1,'triangle',0.1),90);
      if(Math.random()<0.7){ G.bubCool=0; const s=G.safe[G.safe.length-1]; say(pick(SAFE_LINES),()=>({x:s.x,y:s.y-10}),1.8); }
      hint('saved','MAIS NÁUFRAGOS TE ESPERAM',3.2);
    }
  } else G.drop=Math.min(G.drop,0.2);
}
function updSafeFly(dt){
  for(let i=G.safe.length-1;i>=0;i--){ const s=G.safe[i]; s.t+=dt; s.x+=s.vx*dt; s.fr=((s.t*4)|0)&1; if((s.vx>0&&s.x>=s.tx)||(s.vx<0&&s.x<=s.tx)) G.safe.splice(i,1); }
  for(let i=G.fly.length-1;i>=0;i--){
    const f=G.fly[i]; f.t+=dt; f.vy+=150*dt; f.x+=f.vx*dt; f.y+=f.vy*dt; f.rot+=f.vr*dt;
    const wy=midY(f.x,G.t);
    if(f.y>wy-2||f.t>6){ if(f.y>wy-2){ burst(f.x,wy,8,CREAM,40,50,0.6,1); Snd.burst(0.2,1500,0.1); } G.fly.splice(i,1); }
  }
}
function updGroups(){
  if(MAPA&&!MAPA.repor){ // central: na fase, as pessoas são contadas. Se não der mais para bater a meta, chega outra jangada
    G.groups=G.groups.filter(g=>g.people.length>0);
    const vivos=G.groups.reduce((n,g)=>n+g.people.length,0)+G.swim.length+G.riders.length+G.board.filter(b=>!b.g).length;
    if(G.saved+vivos<(MODO==='arcade'?G.saved+3:metaDaPartida())) G.groups.push(newGroup(200+rnd(50),3));
    return;
  }
  for(let i=G.groups.length-1;i>=0;i--){ const g=G.groups[i]; if(g.people.length===0){ G.groups.splice(i,1); const last=G.groups.length?G.groups[G.groups.length-1].x:300; let nx=last+rnd(240,320); if(W>W0) nx=Math.max(nx,G.camX+W+50); G.groups.push(newGroup(nx,2+((Math.random()*2)|0))); /* central: na cena larga, nasce fora da vista */ } }
}
function updChat(dt){
  G.chatT-=dt; if(G.chatT>0||state!=='play'||G.dead) return;
  G.chatT=rnd(3.5,6);
  if(G.riders.length&&Math.random()<0.65){
    const i=(Math.random()*G.riders.length)|0; const key=Math.random()<.5?RIDER_LINES[0]:pick(RIDER_LINES);
    say(key,()=>riderPos(Math.min(i,G.riders.length-1)),2.8);
  } else {
    for(const g of G.groups){
      const sx=g.x-G.camX; if(sx<-10||sx>W+10) continue;
      const ps=g.people.filter(p=>p.st==='raft'); if(!ps.length) continue; const p=pick(ps);
      say(pick(FASE&&FASE.falas.length&&Math.random()<0.7?FASE.falas:RAFT_LINES),()=>personPos(g,p),2.8); break;
    }
  }
}

function spawnTornado(){
  const h=G.heli, side=h.x<80?1:(h.vx<0?-1:1);
  const lv=G.level;
  G.tor={x:Math.max(200,h.x+side*300),vx:0,age:0,life:30+lv*3,k:0,lv,ph:rnd(TAU),flingT:1.2};
}
function updTornado(dt){
  const T=G.tor, h=G.heli; G.torInner=0;
  if(!T){ if(G.t>=G.nextTor&&state==='play'&&!G.dead) spawnTornado(); return; }
  T.age+=dt; T.k=clamp(T.age/6,0,1)*clamp((T.life-T.age)/5,0,1);
  if(T.age>=T.life){ if(state==='play'&&!G.dead) somar('tornados'); G.tor=null; G.level=Math.min(G.level+1,4); G.nextTor=G.t+rnd(30,44); return; }
  if(T.age>1&&T.age<2) hint('tor','TORNADO! AFASTE-SE!',3.5);
  const dir=Math.sign(h.x-T.x)||1, sp=(15+5*T.lv)*(T.age>6?1:0.4);
  T.vx+=((dir*sp+Math.sin(G.t*0.45+T.ph)*10)-T.vx)*dt*0.8;
  T.x+=T.vx*dt; if(T.x<150){ T.x=150; T.vx=Math.abs(T.vx); }
  const k=T.k; if(k<0.15||G.dead||state!=='play') return;
  const ddx=T.x-h.x, adx=Math.abs(ddx), Rp=95+18*T.lv, Rc=26+5*T.lv;
  if(adx<Rp){ const f=1-adx/Rp; h.vx+=Math.sign(ddx)*380*k*f*f*dt; if(adx<Rc*1.6) G.torInner=1; }
  if(adx<Rc) hurt(15*k*dt); else if(adx<Rp*0.55) hurt(3.2*k*dt);
  if(adx<Rc*1.3&&G.riders.length){ T.flingT-=dt; if(T.flingT<=0){ fling(); T.flingT=rnd(0.9,1.8)/(0.5+k); } }
  if(adx<Rp) G.shk=Math.max(G.shk,0.8*k);
}
/* raios: só ambientação. Clarão no céu (longe) e, bem mais longe, um raio que desce até o horizonte.
   São desenhados na camada do céu, atrás do mar e do helicóptero: nunca acertam a aeronave. */
function updLightning(dt){
  const L=G.lt, S=G.storm, play=state==='play'&&!G.dead;
  if(L.t>0) L.t-=dt;
  if(play&&S>0.2){
    if(!G.hinted.storm&&S>0.28) hint('storm','O CÉU ESTÁ FECHANDO...',3.6);
    L.next-=dt;
    if(L.next<=0){
      L.next=lerp(10,3.2,S)*rnd(0.7,1.3);
      L.t=0.34; L.amp=0.07+0.13*S; L.big=Math.random()<sstep(0.4,0.9,S);
      if(L.big){
        const hx=G.heli.x-G.camX; let bx0=rnd(24,W-24);
        if(Math.abs(bx0-hx)<60) bx0=hx<W/2?rnd(Math.min(W-24,hx+62),W-24):rnd(24,Math.max(24,hx-62)); // nunca perto do helicóptero
        L.lx=G.camX*0.3+bx0;                          // posição na camada do horizonte (acompanha o parallax)
        const pts=[]; let x=0, y=-4; pts.push([0,y]);
        while(y<H*0.56){ y+=rnd(9,14); x+=rnd(-8,8); pts.push([x,y]); }
        const br=[]; const k=1+((Math.random()*pts.length*0.5)|0), b0=pts[Math.min(k,pts.length-1)];
        let bx=b0[0], by=b0[1]; br.push([bx,by]); for(let i=0;i<4;i++){ bx+=rnd(4,10)*(Math.random()<.5?-1:1); by+=rnd(7,12); br.push([bx,by]); }
        L.pts=pts; L.br=br;
      }
      G.thunder.push({t:L.big?rnd(0.5,1.5):rnd(1.2,2.6),v:L.big?0.12+0.16*S:0.05+0.08*S});
    }
  }
  for(let i=G.thunder.length-1;i>=0;i--){
    const T=G.thunder[i]; T.t-=dt;
    if(T.t<=0){ if(state==='play'){ Snd.burst(1.2,230,T.v); Snd.burst(0.6,520,T.v*0.5); } G.thunder.splice(i,1); }
  }
}
function lightA(){ const u=G.lt.t; if(u<=0) return 0; return (u>0.27?1:u>0.2?0.15:u>0.1?0.75:u>0.04?0.2:0)*G.lt.amp; }
function drawBolt(fa){
  const L=G.lt; if(!L.big||!L.pts||fa<L.amp*0.7) return;
  const sx=Math.round(L.lx-G.camX*0.3);
  ctx.lineJoin='miter';
  for(const pass of [0,1]){
    ctx.lineWidth=pass?1:3; ctx.strokeStyle=pass?'rgba(244,241,230,.95)':'rgba(237,230,207,.22)';
    ctx.beginPath(); L.pts.forEach((p,i)=>{ const x=Math.round(sx+p[0])+0.5, y=Math.round(p[1])+0.5; i?ctx.lineTo(x,y):ctx.moveTo(x,y); });
    ctx.moveTo(Math.round(sx+L.br[0][0])+0.5,Math.round(L.br[0][1])+0.5); L.br.forEach((p,i)=>{ if(i) ctx.lineTo(Math.round(sx+p[0])+0.5,Math.round(p[1])+0.5); });
    ctx.stroke();
  }
}
/* história */
function storyLayout(){
  const lines=wrapText(FASE?FASE.historia:STORY_TXT,34), cum=[0], starts=[]; let n=0;
  lines.forEach(l=>{ starts.push(n); for(const ch of l){ cum.push(cum[cum.length-1]+((ch==='.'||ch==='!'||ch==='?')?10:ch===','?5:1)); n++; } });
  SL={lines,starts,cum,total:cum[n],n};
}
function storyDur(){ if(!SL) storyLayout(); return STORY_DUR*SL.n/STORY_TXT.length; } // central: no mesmo ritmo, para textos de outro tamanho
function storyTyped(){
  if(!SL) storyLayout();
  const u=clamp((STT-STORY_LEAD)/storyDur(),0,1)*SL.total; let n=0; while(n<SL.n&&SL.cum[n+1]<=u) n++; return n;
}
function startStory(){ STT=0; SL=null; state='story'; setUI(); Snd.init(); }
function drawStory(){
  const n=storyTyped(), lh=12, L=SL.lines, y0=Math.round((H-L.length*lh)/2);
  let mw=0; L.forEach(l=>{ mw=Math.max(mw,l.length*6-1); }); const x0=Math.round((W-mw)/2);
  let rem=n, curL=0, curC=0, placed=false;
  for(let i=0;i<L.length;i++){
    const k=Math.min(rem,L[i].length);
    if(k>0){ const c=textCv(L[i],CREAM), w=Math.min(c.width,k*6); ctx.drawImage(c,0,0,w,c.height,x0,y0+i*lh,w,c.height); }
    if(!placed&&(rem<L[i].length||i===L.length-1)){ curL=i; curC=Math.min(rem,L[i].length); placed=true; }
    rem-=L[i].length;
  }
  // cursor no fim do que já foi digitado (depois que termina, pisca)
  if(n<SL.n||((STT*2.2)|0)%2===0){ ctx.fillStyle=CREAM; ctx.fillRect(x0+curC*6,y0+curL*lh+2,4,7); }
  // botão PULAR
  ctx.fillStyle='rgba(8,8,7,.85)'; ctx.fillRect(SKIP.x,SKIP.y,SKIP.w,SKIP.h);
  ctx.strokeStyle=CREAM; ctx.lineWidth=1; ctx.strokeRect(SKIP.x+.5,SKIP.y+.5,SKIP.w-1,SKIP.h-1);
  drawText('PULAR',SKIP.x+SKIP.w/2,SKIP.y+1,CREAM,2,'center');
}
/* central: o fim de cada partida, por modo. O placar recebe uma linha por capítulo jogado, uma por partida do arcade e uma
   por operação da campanha (vencida ou com o último helicóptero perdido) */
function endGame(){
  state='over'; setUI(); Snd.tor(0);
  if(MODO==='arcade'){ ARC.tempo+=G.t; aoTerminar?.({fase:'sem-fim',nome:'MAR SEM FIM',venceu:false,segundos:ARC.tempo,resgatados:ARC.total}); }
  else if(MODO==='campanha'&&OP){
    OP.resgatados+=G.saved; OP.vidas--; G.vidas=OP.vidas; G.opMissao=OP.missao;
    if(OP.vidas<=0){ G.fimOp=true; G.opResgatados=OP.resgatados; aoTerminar?.({fase:'campanha',nome:'CAMPANHA',venceu:false,segundos:NaN,resgatados:OP.resgatados}); OP=null; }
    guardar('jpv_operacao',OP);
  }
  else if(FASE) aoTerminar?.({fase:FASE.chave,nome:FASE.nome,venceu:false,segundos:G.t,resgatados:G.saved}); // central: o placar
  fecharPartida(); montarMenu();
}
function startGame(){ newGame(); G.jogada=true; state='play'; setUI(); Snd.init(); somar('partidas'); }
function fecharPartida(){ guardar('jpv_stats',STATS); conferir(); }
function tocarVitoria(){ [523,659,784,1047].forEach((f,i)=>setTimeout(()=>{ if(state==='play') Snd.blip(f,f,0.16,'square',0.09); },i*120)); }
function vencer(){
  const t=G.t, casco=Math.round(G.heli.hp);
  G.tempo=t; somar('vitorias'); if(G.dano<=0) somar('intactas'); if(!G.caiu&&!G.lost) somar('semPerder');
  if(MODO==='campanha'&&OP){
    somar('missoes'); OP.resgatados+=G.saved; G.vidas=OP.vidas; G.opMissao=OP.missao;
    if(OP.missao>=CAMPANHA.missoes.length-1){ somar('campanhas'); G.fimOp=true; G.opResgatados=OP.resgatados; aoTerminar?.({fase:'campanha',nome:'CAMPANHA',venceu:true,segundos:NaN,resgatados:OP.resgatados}); OP=null; }
    else { OP.missao++; OP.oferta=sortearOferta(OP.melhorias); }
    guardar('jpv_operacao',OP);
  } else {
    const antes=PROG[FASE.chave]||{e:0,t:Infinity};
    G.notas=[true,casco>=50,t<=FASE.tempo]; G.recorde=t<(antes.t||Infinity);
    PROG[FASE.chave]={e:Math.max(antes.e,G.notas.filter(Boolean).length),t:Math.round(Math.min(antes.t||Infinity,t)*10)/10};
    try{ localStorage.setItem('jpv_fases',JSON.stringify(PROG)); }catch(e){}
    aoTerminar?.({fase:FASE.chave,nome:FASE.nome,venceu:true,segundos:t,resgatados:G.saved}); // central: o placar
  }
  state='win'; setUI(); Snd.tor(0); fecharPartida(); montarMenu();
}

/* central: aonde cada escolha leva. Saindo de uma partida, o fundo volta a ser o mar da abertura */
function sairDaPartida(){ Snd.tor(0); TROCA=null; CENA=null; if(FASE||MAPA||G.jogada){ FASE=null; MISSAO=null; newGame(); } } // entre um menu e outro, o mar da abertura continua
function irPara(s){ state=s; setUI(); montarMenu(); SEL=TOQUE?-1:0; }
function irParaTitulo(){ sairDaPartida(); MODO=null; irPara('title'); }
function irParaModos(){ sairDaPartida(); MODO=null; irPara('modos'); }
function irParaCarta(){ sairDaPartida(); MODO='historia'; CAP_SEL=capituloAtual(); irPara('carta'); }
function irParaOperacao(){ sairDaPartida(); MODO='campanha'; irPara('operacao'); }

/* a história: os capítulos são as fases, em ordem; cada um abre quando o anterior é vencido */
let CAP_SEL=0;
const liberado=i=>i===0||!!PROG[FASES[i-1].chave]||!!PROG[FASES[i].chave];
const capituloAtual=()=>{ const i=FASES.findIndex(f=>!PROG[f.chave]); return i<0?FASES.length-1:i; };
const capituloDe=f=>CAPITULOS.find(c=>c.fase===f.chave);
const QUEM_NARRA=Object.keys(PERSONAGENS)[0];
function abrirCapitulo(i){
  const f=FASES[i], c=capituloDe(f); FASE=f; MODO='historia'; MISSAO=null; CAP_SEL=i; newGame();
  const falas=[...(i===0&&!PROG[f.chave]?PROLOGO:[]),...(c?c.abertura:[{quem:QUEM_NARRA,texto:f.historia}])];
  abrirCena(falas,{cap:'CAPÍTULO '+(i+1),nome:c?c.titulo:f.nome},startGame);
}
function continuarHistoria(){ // depois de vencer: o fim do capítulo, e daí a abertura do próximo
  const i=FASES.indexOf(FASE), c=capituloDe(FASE);
  abrirCena(c?c.fim:[],null,()=>i+1<FASES.length?abrirCapitulo(i+1):abrirCena(EPILOGO,{cap:'EPÍLOGO',nome:''},irParaCarta));
}

/* a campanha: uma operação de missões seguidas, com três helicópteros e a oficina entre elas */
const MODS={noite:'NOITE',neblina:'NEBLINA',vento:'VENTO',tornado:'TORNADO',relogio:'CONTRA O RELÓGIO',fragil:'CASCO FRÁGIL'};
function comecarMissao(){
  if(!OP) OP=novaOperacao();
  const m=CAMPANHA.missoes[OP.missao], primeira=OP.missao===0&&OP.resgatados===0&&OP.vidas===3;
  MISSAO=m; MODO='campanha'; FASE=FASES.find(f=>f.chave===m.fase)||FASES[0]; newGame(); guardar('jpv_operacao',OP);
  abrirCena([...(primeira?CAMPANHA.abertura:[]),...m.briefing],{cap:'MISSÃO '+(OP.missao+1)+' DE '+CAMPANHA.missoes.length,nome:m.nome},startGame);
}
function continuarCampanha(){ // da vitória: a oficina, ou o fim da operação
  if(G.fimOp) abrirCena(CAMPANHA.fim,{cap:'OPERAÇÃO CONCLUÍDA',nome:CAMPANHA.nome},irParaOperacao);
  else irParaOficina();
}
function irParaOficina(){ sairDaPartida(); MODO='campanha'; if(!OP||!OP.oferta||!OP.oferta.length){ if(OP) delete OP.oferta; comecarMissao(); return; } irPara('oficina'); }
function escolherNaOficina(m){ OP=escolherMelhoria(OP,m); guardar('jpv_operacao',OP); comecarMissao(); }

/* o arcade: o mar sem fim do jogo original; a cada COTA resgatados, um corredor leva a outro mapa */
function comecarArcade(historia){ Object.assign(ARC,{mapa:0,total:0,trocas:0,volta:0,tempo:0}); FASE=null; MISSAO=null; MODO='arcade'; if(historia) startStory(); else startGame(); }

/* as conquistas: depois de cada partida (e de tempos em tempos no voo), o que subiu de nível vira um aviso */
let AVISOS=[];
const progresso=()=>({stats:STATS,fases:FASES,notas:PROG,achadas:ACHADAS});
function conferir(){
  const {subiram,novos}=novidades(progresso(),CONQUISTAS,VISTOS.niveis,VISTOS.trofeus);
  if(!subiram.length&&!novos.length) return;
  for(const {c,n} of subiram){ VISTOS.niveis[c.chave]=n; AVISOS.push({titulo:'CONQUISTA '+NOME_NIVEL[n],nome:c.nome,n,t:0}); }
  for(const k of novos){ VISTOS.trofeus.push(k); const tr=TROFEUS.find(x=>x.chave===k); AVISOS.push({titulo:'TROFÉU',nome:tr?tr.nome:k,n:4,t:0}); }
  if(AVISOS.length>4) AVISOS=[...AVISOS.slice(0,3),{titulo:'E MAIS',nome:(AVISOS.length-3)+' CONQUISTAS',n:0,t:0}];
  guardar('jpv_vistos',VISTOS); Snd.blip(784,1568,0.22,'triangle',0.1);
}

/* as cenas: falas com retrato, uma por vez, digitadas. Enter ou toque completa e passa; PULAR vai direto ao jogo */
let CENA=null;
const VEL_CENA=40, CENA_TITULO=2.6;
function abrirCena(falas,titulo,depois){
  falas=(falas||[]).filter(f=>f&&f.texto);
  if(!falas.length&&!titulo){ depois(); return; }
  CENA={falas,i:titulo?-1:0,t:0,titulo,depois}; state='cena'; setUI(); Snd.init();
}
function fimDaCena(){ const d=CENA.depois; CENA=null; d(); }
function avancarCena(){
  const C=CENA; if(!C) return;
  if(C.i<0){ C.i=0; C.t=0; if(!C.falas.length) fimDaCena(); return; }
  const f=C.falas[C.i]; if(C.t*VEL_CENA<f.texto.length){ C.t=f.texto.length/VEL_CENA+0.01; return; }
  C.i++; C.t=0; Snd.blip(660,880,0.05,'square',0.05); if(C.i>=C.falas.length) fimDaCena();
}
function passoCena(dt){ CENA.t+=dt; if(CENA.i<0&&CENA.t>CENA_TITULO) avancarCena(); }
function relogio(s){ s=Math.floor(s); return Math.floor(s/60)+':'+String(s%60).padStart(2,'0'); }

/* ================= desenho ================= */
let RAIN=[], LONG=[];
const largo=n=>Math.round(n*W/W0); // central: a mesma chuva por metro de tela
function initRain(){
  RAIN=[]; for(let i=0;i<largo(110);i++) RAIN.push({x:rnd(-20,W+20),y:rnd(H),s:rnd(380,520),l:rnd(7,15)});
  LONG=[]; for(let i=0;i<largo(5);i++) LONG.push({x:rnd(W),y:rnd(H),s:rnd(650,800),l:rnd(70,140)});
}
function updRain(dt){
  const n=largo(Q===2?(G.tor?110:90):Q===1?55:30);
  for(let i=0;i<n;i++){ const r=RAIN[i]; r.y+=r.s*dt; r.x+=r.s*0.07*dt; if(r.y>H+16){ r.y=-16; r.x=rnd(-20,W+20); } if(r.x>W+10) r.x-=W+20; }
  for(const r of LONG){ r.y+=r.s*dt; r.x+=r.s*0.05*dt; if(r.y>H+r.l){ r.y=-r.l; r.x=rnd(W); } if(r.x>W+5) r.x=-5; }
}
function drawRain(){
  const n=largo(Q===2?(G.tor?110:90):Q===1?55:30);
  ctx.lineWidth=1; ctx.strokeStyle='rgba(237,230,207,.5)'; ctx.beginPath();
  for(let i=0;i<n;i++){ const r=RAIN[i]; ctx.moveTo(r.x,r.y); ctx.lineTo(r.x+r.l*0.07,r.y+r.l); }
  ctx.stroke();
  ctx.strokeStyle='rgba(237,230,207,.3)'; ctx.beginPath();
  for(const r of LONG){ ctx.moveTo(r.x,r.y); ctx.lineTo(r.x+r.l*0.05,r.y+r.l); }
  ctx.stroke();
}
function setPatOff(p,off){ try{ p.setTransform(new DOMMatrix([1,0,0,1,-(off%64),0])); }catch(e){} }
function layer(f,pat,par,dash,alpha,crest){
  ctx.beginPath(); ctx.moveTo(-6,H+2);
  for(let x=-6;x<=W+6;x+=6) ctx.lineTo(x,f(x));
  ctx.lineTo(W+6,H+2); ctx.closePath();
  setPatOff(pat,G.camX*par); ctx.fillStyle=pat; ctx.fill();
  ctx.beginPath(); for(let x=-6;x<=W+6;x+=6){ const y=f(x); x===-6?ctx.moveTo(x,y):ctx.lineTo(x,y); }
  ctx.lineWidth=3; ctx.strokeStyle='rgba(237,230,207,.05)'; ctx.stroke();
  ctx.setLineDash(dash); ctx.lineDashOffset=(G.camX*par)%12; ctx.strokeStyle='rgba(237,230,207,'+alpha+')'; ctx.lineWidth=1; ctx.stroke(); ctx.setLineDash([]);
}
function repetir(c,off,y){ for(let x=-off;x<W;x+=512) ctx.drawImage(c,x,y); } // central: tantas vezes quantas a largura pedir
function drawSky(){
  ctx.fillStyle='#000'; ctx.fillRect(0,0,W,H);
  const off=((G.camX*0.06)%512+512)%512;
  ctx.globalAlpha=.9; repetir(SKY,off,0); ctx.globalAlpha=1;
  const S=G.storm;
  if(S>0.03){ // mais nuvens conforme a distância
    const a1=sstep(0.03,0.5,S), a2=sstep(0.35,0.9,S);
    const o1=((G.camX*0.1)%512+512)%512, o2=((G.camX*0.18+120)%512+512)%512;
    ctx.globalAlpha=a1*0.9; repetir(CLD1,o1,0);
    if(a2>0.02){ ctx.globalAlpha=a2*0.9; repetir(CLD2,o2,26); }
    ctx.globalAlpha=1;
  }
  const fa=lightA();
  if(fa>0){ ctx.fillStyle='rgba(237,230,207,'+fa+')'; ctx.fillRect(0,0,W,Math.round(H*0.56)); drawBolt(fa); }
}
function drawCarrier(){
  const ox=Math.round(SHIP_X-G.camX); if(ox>W+4||ox+SHW<-4) return;
  const dy=Math.round(G.deckY), top=dy-SHDK+3;
  if(MAPA&&MAPA.base) baseDaFase(ox,dy); else {
  ctx.drawImage(SHIP,ox,top);
  // luzes que piscam: pista de pouso, proa e farol do mastro; radar girando
  const blink=((G.t*1.4)|0)&1; ctx.fillStyle=blink?RED:'#5a1a1a';
  ctx.fillRect(ox+12,dy-5,2,2); ctx.fillRect(ox+60,dy-5,2,2); ctx.fillRect(ox+93,top+SHDK-50,2,2); ctx.fillRect(ox+244,dy-5,2,2);
  const rr=Math.sin(G.t*2.2)*6; ctx.fillStyle=CREAM; ctx.fillRect(Math.round(ox+93+rr),top+SHDK-46,2,1);
  }
  // náufragos já salvos andando no convés
  for(const s of G.safe){ ctx.drawImage(STK.stand[s.fr],Math.round(s.x-G.camX-5),Math.round(s.y-15)); }
}
/* central: a base da fase. O convés dela é a linha 56, menos no desenho mais alto, que passa disso para cima */
function baseDaFase(ox,dy){ ctx.drawImage(MAPA.base,ox,dy+3-SHDK-(MAPA.sobraBase||0)); if(MAPA.luzes) MAPA.luzes(ox,dy); }
function drawMid(){
  layer(x=>midY(x+G.camX,G.t),PAT.mid,1,[4,3],0.85);
  if(Q===2){
    ctx.lineWidth=1; ctx.strokeStyle='rgba(237,230,207,.09)';
    for(const off of [12,26,44]){ ctx.beginPath(); for(let x=-6;x<=W+6;x+=6){ const y=midY(x+G.camX,G.t)+off; x===-6?ctx.moveTo(x,y):ctx.lineTo(x,y); } ctx.stroke(); }
  }
  // espuma e tufos na crista
  const k0=Math.floor((G.camX-10)/38);
  for(let k=k0;k<=k0+Math.ceil(W/38)+1;k++){
    const wx=k*38+hash(k)*18, sx=Math.round(wx-G.camX), y=Math.round(midY(wx,G.t)), hv=hash(k+7);
    if(Math.abs(wx-KC)<150||MAPA&&!naAgua(wx)) continue;
    if(hv>0.5){ ctx.fillStyle='rgba(244,241,230,.85)'; ctx.fillRect(sx-2,y-1,6,1); ctx.fillRect(sx-1,y-2,3,1); }
    else if(hv>0.2){ ctx.fillStyle='rgba(237,230,207,.7)'; ctx.fillRect(sx,y-2,1,1); ctx.fillRect(sx-1,y-3,1,1); ctx.fillRect(sx+1,y-3,1,1); }
  }
}
function drawRafts(){
  for(const g of G.groups){
    const sx=g.x-G.camX; if(sx<-40||sx>W+40) continue;
    ctx.save(); ctx.translate(Math.round(sx),Math.round(g.pose.y)); ctx.rotate(g.pose.rot);
    const hw=g.hw;
    if(g.boia) ctx.drawImage(g.boia.desenho,-g.boia.desenho.width>>1,-g.boia.altura-1); // central
    else if(!g.firme){
    ctx.fillStyle='#0b0b0a'; ctx.beginPath(); ctx.moveTo(-hw,-1); ctx.lineTo(hw,-1); ctx.lineTo(hw-4,4); ctx.lineTo(-hw+4,4); ctx.closePath(); ctx.fill();
    ctx.strokeStyle=CREAM; ctx.lineWidth=1; ctx.stroke();
    ctx.fillStyle=CREAM; ctx.fillRect(hw-4,-17,1,16); ctx.fillRect(hw-3,-17,4,2); ctx.fillRect(-hw+1,-3,2,1);
    }
    ctx.restore();
    for(const p of g.people){
      if(p.st!=='raft') continue;
      const pp=personPos(g,p), fr=((G.t*2.4+p.ph)|0)&1;
      ctx.drawImage(STK.stand[fr],Math.round(pp.x-G.camX-5),Math.round(pp.y-14));
    }
  }
}
function drawSwim(){
  for(const s of G.swim){
    const sx=s.x-G.camX; if(sx<-20||sx>W+20) continue;
    const x=Math.round(sx), y=Math.round(s.y);
    if(s.st==='fall'){
      ctx.save(); ctx.translate(x,y); ctx.rotate(s.rot); ctx.drawImage(STK.hang[((s.t*9)|0)&1],-5,-7); ctx.restore();
    } else {
      ctx.drawImage(STK.swim[((G.t*5+s.ph)|0)&1],x-6,y-9);                       // braçadas
      const k=((G.t*6+s.ph)|0)&1;                                                // espuma em volta do corpo
      ctx.fillStyle='rgba(244,241,230,.85)'; ctx.fillRect(x-6,y-1,13,1);
      ctx.fillStyle='rgba(237,230,207,.5)'; ctx.fillRect(x-8+k*2,y,17-k*4,1);
    }
  }
}
/* boia da tela inicial: fica parada na tela, só sobe/desce e inclina com a onda da frente */
function drawBuoy(){
  const sx=Math.round(W*0.5), t=G.t;
  const wy=frontY(sx,G.camX,t)+Math.sin(t*2.1)*1.2, sl=(frontY(sx+12,G.camX,t)-frontY(sx-12,G.camX,t))/24;
  ctx.save(); ctx.translate(sx,Math.round(wy)+1); ctx.rotate(clamp(Math.atan(sl)*0.25,-0.07,0.07)+Math.sin(t*1.1)*0.015); // inclina só um pouco: o texto da placa precisa continuar legível
  ctx.drawImage(BUOY,0,0,BUOY_W,BUOY_H,-46,-56,BUOY_W,BUOY_H);
  if((t%1.5)<0.3){ ctx.fillStyle=CREAM; ctx.fillRect(-46+40,-56+3,12,1); ctx.fillRect(-46+45,-56-1,3,9); ctx.fillStyle='#fff'; ctx.fillRect(-46+44,-56+2,5,3); } // farol piscando
  ctx.restore();
}
function buoyFoam(){ // espuma na linha d'água, por cima da onda da frente
  const sx=Math.round(W*0.5), t=G.t, sh=Math.floor(t*6);
  ctx.fillStyle='rgba(244,241,230,.8)';
  for(let i=-26;i<=26;i+=4){ if(((i>>2)+sh)&1) continue; ctx.fillRect(sx+i,Math.round(frontY(sx+i,G.camX,t))-1,2,1); }
}
function drawTornado(){
  const T=G.tor; if(!T||T.k<0.02) return;
  const k=T.k, cx=T.x-G.camX; if(cx<-130||cx>W+130) return;
  const rTop=(40+14*T.lv)*(0.55+0.45*k), rBase=(8+2*T.lv)*k+3, top=-8, bot=midY(T.x,G.t)-2;
  const n=Q===2?30:Q===1?22:14, t=G.t;
  ctx.save();
  // névoa escura da coluna
  ctx.fillStyle='rgba(20,20,19,'+(0.16*k)+')';
  for(const m of [1.1,0.85,0.6]){ ctx.beginPath(); ctx.moveTo(cx-rTop*m,top); ctx.lineTo(cx+rTop*m,top); ctx.lineTo(cx+rBase*m*1.2,bot); ctx.lineTo(cx-rBase*m*1.2,bot); ctx.closePath(); ctx.fill(); }
  ctx.lineWidth=1;
  for(let pass=0;pass<2;pass++){
    ctx.strokeStyle='rgba(220,215,198,'+((pass?0.28:0.62)*k)+')'; ctx.beginPath();
    for(let i=pass;i<n;i+=2){
      const f=i/(n-1), y=lerp(top,bot,f), r=lerp(rTop,rBase,Math.pow(f,0.85)), sway=Math.sin(t*1.1+f*5)*(1-f)*8+Math.sin(t*0.5)*3;
      const ry=r*0.17+1, a0=t*(2.2+f*2.4)*(i%4<2?1:-1)+i*1.3, arc=3.2+((i*7)%5)*0.35;
      ctx.moveTo(cx+sway+r*Math.cos(a0),y+ry*Math.sin(a0)); ctx.ellipse(cx+sway,y,r,ry,0,a0,a0+arc);
    }
    ctx.stroke();
  }
  // detritos em órbita
  ctx.fillStyle='rgba(237,230,207,'+(0.8*k)+')';
  for(let j=0;j<10;j++){ const f=(j*0.097+t*0.09)%1, a=t*(3+j*0.3)+j*2, r=lerp(rTop,rBase,Math.pow(f,0.85)), y=lerp(top,bot,f); ctx.fillRect(Math.round(cx+r*Math.cos(a)),Math.round(y+r*0.17*Math.sin(a)),1+(j&1),1); }
  // respingos na base
  ctx.fillStyle='rgba(244,241,230,'+(0.7*k)+')';
  for(let j=0;j<8;j++){ const a=hash(j+Math.floor(t*6))*TAU, rr=hash(j*3.1+Math.floor(t*6))*rBase*2; ctx.fillRect(Math.round(cx+Math.cos(a)*rr),Math.round(bot-hash(j+9)*10),1,1); }
  ctx.restore();
}
function drawHeli(){
  const h=G.heli, x=Math.round(h.x-G.camX), y=Math.round(h.y);
  const lvl=h.hp>75?0:h.hp>50?1:h.hp>25?2:3;
  let sc=h.fa; if(Math.abs(sc)<0.08) sc=sc<0?-0.08:0.08;
  const ox=-HBW/2, oy=-HBH/2;
  ctx.save(); ctx.translate(x,y); ctx.rotate(h.tilt); ctx.scale(sc,1);
  ctx.drawImage(HELI[lvl],ox,oy);
  if(h.hurtT>0){ ctx.globalAlpha=Math.min(1,h.hurtT*6); ctx.drawImage(HELI_FLASH,ox,oy); ctx.globalAlpha=1; }
  const f=(G.fn>>1)&3;
  if(!(G.dead&&G.over)){
    // rotor principal (linha longa que pisca) e rotor de cauda, como no Jogo Pixel
    const rl=HBLADE[f], cx=ox+HMX;
    ctx.fillStyle=CREAM; ctx.fillRect(cx-rl,oy,rl*2+1,1);
    ctx.fillStyle='rgba(237,230,207,.45)'; ctx.fillRect(cx-rl,oy+1,2,1); ctx.fillRect(cx+rl-1,oy+1,2,1);
    const tr=HTAIL[f]; ctx.fillStyle=CREAM; ctx.fillRect(ox+HTX,oy+tr[0],1,tr[1]-tr[0]+1);
  } else { ctx.fillStyle=CREAM; ctx.fillRect(ox+HMX-18,oy+1,14,1); ctx.fillRect(ox+HMX+6,oy+3,12,1); }
  ctx.restore();
}
function drawRope(){
  const c=G.chain;
  ctx.strokeStyle=CREAM; ctx.lineWidth=1; ctx.beginPath();
  for(let i=0;i<ROPE_N;i++){ const p=c[i]; const x=Math.round(p.x-G.camX)+0.5, y=Math.round(p.y)+0.5; i?ctx.lineTo(x,y):ctx.moveTo(x,y); }
  ctx.stroke();
  // passageiros
  for(let j=0;j<G.riders.length;j++){
    const a=c[ROPE_N-1+j], b=c[ROPE_N+j]; if(!b) continue;
    const ang=Math.atan2(-(b.x-a.x),b.y-a.y), fr=((G.t*(G.torInner||G.riders[j].wet>0?7:2.4)+G.riders[j].ph)|0)&1; // pés na água: se debate
    ctx.save(); ctx.translate(Math.round(a.x-G.camX),Math.round(a.y)); ctx.rotate(ang); ctx.drawImage(STK.hang[fr],-5,0); ctx.restore();
  }
  const tip=c[c.length-1]; ctx.fillStyle=CREAM; ctx.fillRect(Math.round(tip.x-G.camX)-1,Math.round(tip.y),3,2);
  // embarcando
  for(const b of G.board){ const p=b.p; ctx.drawImage(STK.hang[((G.t*8)|0)&1],Math.round(p.x-G.camX-5),Math.round(p.y-4)); }
  // arremessados
  for(const f of G.fly){ ctx.save(); ctx.translate(Math.round(f.x-G.camX),Math.round(f.y)); ctx.rotate(f.rot); ctx.drawImage(STK.hang[((f.t*9)|0)&1],-5,-7); ctx.restore(); }
}
function drawParts(){
  for(const p of G.parts){ const a=1-p.t/p.life; ctx.globalAlpha=p.smoke?a*0.55:a; ctx.fillStyle=p.col; const s=p.smoke?(1+((p.t*3)|0)):p.size; ctx.fillRect(Math.round(p.x-G.camX),Math.round(p.y),s,s); }
  ctx.globalAlpha=1;
}
function drawBubbles(){
  for(const b of G.bubs){
    const pos=b.getPos(); if(!pos) continue;
    const c=bubbleCv(b.text), sx=pos.x-G.camX, a=Math.min(1,(b.dur-b.t)*3,b.t*8+0.2);
    let bx=sx>W*0.55?sx-c.width-8:sx+8, by=pos.y-c.height-6;
    bx=clamp(bx,3,W-c.width-3); by=clamp(by,16,H-120);
    ctx.globalAlpha=Math.max(0,a); ctx.drawImage(c,Math.round(bx),Math.round(by)); ctx.globalAlpha=1;
  }
}
function arrow(dirx,y,label,col){
  const x=dirx<0?4:W-4;
  ctx.fillStyle=col||CREAM; ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x-dirx*7*-1*-1*0+(-dirx*-7)*0+(dirx<0?7:-7),y-5); ctx.lineTo(x+(dirx<0?7:-7),y+5); ctx.closePath(); ctx.fill();
  drawText(label,dirx<0?x+10:x-10,y-4,col||CREAM,1,dirx<0?'left':'right');
}
function drawHUD(){
  const arc=MODO==='arcade', meta=metaDaPartida();
  const placar='RESGATADOS '+(arc?ARC.total:G.saved+(meta<Infinity?'/'+meta:'')); drawText(placar,6,6,CREAM);
  if(FASE&&!arc){ // central: o tempo da fase; contra o relógio, o que falta
    const rel=temMod('relogio'), s=rel?Math.max(0,FASE.tempo-G.t):G.t;
    drawText(relogio(s),16+placar.length*6,6,rel&&s<20&&((G.t*4)|0)%2?RED:DIM);
  }
  const w=44, hp=G.heli.hp/100;
  ctx.fillStyle='rgba(237,230,207,.18)'; ctx.fillRect(6,19,w,4);
  ctx.fillStyle=hp>0.35?CREAM:RED; ctx.fillRect(6,19,Math.round(w*hp),4);
  drawText('CASCO',6+w+4,17,DIM);
  let ly=28;
  if(arc){ drawText(G.corredor?'CORREDOR ABERTO':'CORREDOR EM '+Math.max(0,COTA-G.saved),6,ly,G.corredor?CREAM:DIM); ly+=10; } // central
  if(MODO==='campanha'&&OP){ drawText('MISSÃO '+(OP.missao+1)+'/'+CAMPANHA.missoes.length+'  HELICÓPTEROS '+OP.vidas,6,ly,DIM); ly+=10; }
  if(MAPA&&MAPA.painel) ly=MAPA.painel(ly); // central
  if(G.brilhos.length){ estrela(6,ly+1,true); drawText(G.brilhos.filter(b=>b.velha||b.pega).length+'/'+G.brilhos.length,16,ly,DIM); ly+=10; } // central
  for(const k in CAIXAS){ const s=G.buff[k]; if(!(s>0)) continue; drawText(CAIXAS[k].nome,6,ly,CREAM); const bw=Math.round(30*Math.min(1,s/CAIXAS[k].seg)); ctx.fillStyle=CREAM; ctx.fillRect(12+CAIXAS[k].nome.length*6,ly+3,bw,2); ly+=10; } // central: as caixas
  if(G.riders.length){ drawText('NA CORDA '+G.riders.length+'/'+G.cap,6,ly,DIM); ly+=9; }
  if(G.swim.length){ drawText('NA ÁGUA '+G.swim.length,6,ly,DIM); ly+=9; }
  const ay=Math.max(86,ly+14); // central: com mais linhas no painel, a dica e as setas descem junto
  if(G.hintT>0&&G.hint){ const c=bubbleCv(G.hint,22), x=Math.round(W/2-c.width/2); ctx.globalAlpha=Math.min(1,G.hintT*2); ctx.drawImage(c,x,x<150?Math.max(48,ly+4):48); ctx.globalAlpha=1; }
  // setas de orientação
  const h=G.heli;
  if(G.riders.length){
    const cx=KC-G.camX; if(cx<-60||cx>W+60){ const d=Math.round(Math.abs(KC-h.x)/4); arrow(cx<0?-1:1,ay,(FASE?FASE.base.nome:'PORTA-AVIÕES')+' '+d+'M',CREAM); }
  } else {
    let best=null,bd=1e9,inWater=false;
    for(const g of G.groups){ if(!g.people.some(p=>p.st==='raft')) continue; const d=Math.abs(g.x-h.x); if(d<bd){bd=d;best=g;inWater=false;} }
    for(const s of G.swim){ if(s.st!=='swim') continue; const d=Math.abs(s.x-h.x); if(d<bd){bd=d;best=s;inWater=true;} }
    if(best){ const sx=best.x-G.camX; if(sx<-30||sx>W+30) arrow(sx<0?-1:1,ay,(inWater?'NA ÁGUA ':'NÁUFRAGOS ')+Math.round(bd/4)+'M',CREAM); }
  }
  if(G.tor&&G.tor.k>0.3){ const sx=G.tor.x-G.camX; if(sx<-40||sx>W+40) arrow(sx<0?-1:1,ay+16,'TORNADO',RED); }
  if(G.corredor){ const sx=G.corredor.x-G.camX; if(sx<-30||sx>W+30) arrow(sx<0?-1:1,ay+32,'CORREDOR '+Math.round(Math.abs(G.corredor.x-h.x)/4)+'M',CREAM); } // central
}

/* central: as caixas, o corredor do arcade, o escudo e o escuro da campanha */
function drawCaixas(){
  for(const c of G.caixas){
    const sx=Math.round(c.x-G.camX), y=Math.round(c.y); if(sx<-16||sx>W+16) continue;
    if(c.vida<4&&((G.t*8)|0)%2) continue; // pisca antes de afundar
    if(!c.pousou){ // o paraquedas
      ctx.fillStyle=CREAM; ctx.fillRect(sx-5,y-21,11,1); ctx.fillRect(sx-7,y-20,15,2); ctx.fillRect(sx-8,y-18,3,1); ctx.fillRect(sx-1,y-18,3,1); ctx.fillRect(sx+6,y-18,3,1);
      ctx.fillStyle='rgba(237,230,207,.55)'; ln(ctx,sx-7,y-17,sx-3,y-6); ln(ctx,sx+7,y-17,sx+3,y-6);
    }
    ctx.fillStyle='#161614'; ctx.fillRect(sx-4,y-5,9,9);
    ctx.fillStyle=CREAM; ctx.fillRect(sx-5,y-6,11,1); ctx.fillRect(sx-5,y+4,11,1); ctx.fillRect(sx-5,y-5,1,9); ctx.fillRect(sx+5,y-5,1,9);
    if(c.tipo==='regen'){ ctx.fillStyle=RED; ctx.fillRect(sx-1,y-3,3,7); ctx.fillRect(sx-3,y-1,7,3); }
    else if(c.tipo==='escudo'){ ctx.fillStyle=CREAM; ctx.fillRect(sx-3,y-3,7,3); ctx.fillRect(sx-2,y,5,2); ctx.fillRect(sx-1,y+2,3,1); }
    else { ctx.fillStyle=CREAM; for(const d of [-3,1]){ ctx.fillRect(sx+d,y-3,1,1); ctx.fillRect(sx+d+1,y-2,1,1); ctx.fillRect(sx+d+2,y-1,1,1); ctx.fillRect(sx+d+1,y,1,1); ctx.fillRect(sx+d,y+1,1,1); } }
  }
}
function drawCorredor(){
  const C=G.corredor; if(!C) return;
  const sx=Math.round(C.x-G.camX), y=Math.round(H*0.64-C.a), w=52, h=44, t=G.t; if(sx<-40||sx>W+40) return;
  ctx.fillStyle='rgba(237,230,207,.05)'; ctx.fillRect(sx-w/2,y-h/2,w,h);
  ctx.strokeStyle=CREAM; ctx.lineWidth=1; ctx.setLineDash([4,3]); ctx.lineDashOffset=-t*18; ctx.strokeRect(sx-w/2+.5,y-h/2+.5,w-1,h-1); ctx.setLineDash([]); ctx.lineDashOffset=0;
  ctx.fillStyle=((t*3)|0)&1?RED:'#5a1a1a'; for(const [a,b] of [[-1,-1],[1,-1],[-1,1],[1,1]]) ctx.fillRect(sx+a*(w/2)-1,y+b*(h/2)-1,3,3);
  for(let k=0;k<3;k++){ // setas que entram
    const f=(t*1.1+k/3)%1, ax=Math.round(sx-15+f*26);
    ctx.fillStyle='rgba(237,230,207,'+(0.2+0.7*Math.sin(f*Math.PI)).toFixed(2)+')';
    for(let j=-3;j<=3;j++) ctx.fillRect(ax+3-Math.abs(j),y+j,2,1);
  }
  drawText('CORREDOR',sx,y-h/2-11,CREAM,1,'center');
  if(C.dentro>0){ ctx.fillStyle=CREAM; ctx.fillRect(sx-w/2,y+h/2+3,Math.round(w*Math.min(1,C.dentro/0.7)),2); }
}
function drawEscudo(){
  const h=G.heli; if(!(G.buff.escudo>0)||G.dead||(G.buff.escudo<2&&((G.t*10)|0)%2)) return;
  ctx.strokeStyle='rgba(237,230,207,.75)'; ctx.lineWidth=1; ctx.setLineDash([3,3]); ctx.lineDashOffset=G.t*14;
  ctx.beginPath(); ctx.ellipse(Math.round(h.x-G.camX)+.5,Math.round(h.y)+.5,38,21,0,0,TAU); ctx.stroke(); ctx.setLineDash([]); ctx.lineDashOffset=0;
}
const MASCARAS=new Map();
function mascara(r,cor){ // um furo pontilhado de raio r no escuro: desenhado uma vez, depois é um drawImage
  const k=r+cor; let c=MASCARAS.get(k); if(c) return c;
  c=mk(r*2,r*2); const g=c.getContext('2d'); g.fillStyle=cor;
  for(let y=0;y<r*2;y++) for(let x=0;x<r*2;x++){ const d=sstep(0.42,1,Math.hypot(x-r+.5,y-r+.5)/r); if(d>BAYER[(y&3)*4+(x&3)]/16) g.fillRect(x,y,1,1); }
  MASCARAS.set(k,c); return c;
}
function drawEscuro(){
  const noite=temMod('noite'); if(!noite&&!temMod('neblina')) return;
  const r=noite?78:118, cor=noite?'#030303':'#34332e', a=(noite?0.9:0.84)*(1-Math.min(1,lightA()*4));
  const cx=Math.round(G.heli.x-G.camX), cy=Math.round(G.heli.y+(noite?16:0)), m=mascara(r,cor);
  ctx.globalAlpha=a; ctx.fillStyle=cor;
  ctx.fillRect(0,0,W,Math.max(0,cy-r)); ctx.fillRect(0,cy+r,W,Math.max(0,H-cy-r)); ctx.fillRect(0,cy-r,Math.max(0,cx-r),r*2); ctx.fillRect(cx+r,cy-r,Math.max(0,W-cx-r),r*2);
  ctx.drawImage(m,cx-r,cy-r); ctx.globalAlpha=1;
}

/* central: os avisos de conquista, um por vez */
const TOM_NIVEL=['rgba(237,230,207,.2)','#a97b52','#b9b29a',CREAM];
function medalha(x,y,n,e=1){ // 9 x 10: a fita e o disco; o tom diz o nível
  const F=(a,b,w,h,c)=>{ ctx.fillStyle=c; ctx.fillRect(Math.round(x)+a*e,Math.round(y)+b*e,w*e,h*e); };
  const fita=n>0?RED:'rgba(237,230,207,.2)', c=TOM_NIVEL[Math.min(3,n)];
  F(2,0,2,3,fita); F(5,0,2,3,fita); F(2,3,5,1,c); F(1,4,7,5,c); F(2,9,5,1,c);
  if(n>0) F(3,5,2,2,n>=3?'#fffbe9':'rgba(10,10,9,.28)');
}
const TROFEU=['#########','#.#####.#','.#.###.#.','..#####..','...###...','....#....','....#....','..#####..','..#####..'];
function trofeuIcone(x,y,ganho,e=2){ ctx.fillStyle=ganho?CREAM:'rgba(237,230,207,.18)'; TROFEU.forEach((l,j)=>{ for(let i=0;i<9;i++) if(l[i]==='#') ctx.fillRect(Math.round(x)+i*e,Math.round(y)+j*e,e,e); }); }
function drawAvisos(){
  const A=AVISOS[0]; if(!A) return;
  const dur=2.8, a=clamp(Math.min(A.t*5,(dur-A.t)*4),0,1); if(a<=0) return;
  const w=Math.max(A.titulo.length,A.nome.length)*6+34, h=29, x=Math.round(W/2-w/2), y=state==='play'||state==='troca'?Math.round(H*0.66):6; // no voo, embaixo, no mar; nos menus, em cima, longe dos botões
  ctx.globalAlpha=a;
  ctx.fillStyle='rgba(8,8,7,.94)'; ctx.fillRect(x,y,w,h); ctx.strokeStyle=CREAM; ctx.lineWidth=1; ctx.strokeRect(x+.5,y+.5,w-1,h-1);
  if(A.n===4) trofeuIcone(x+6,y+5,true,2); else medalha(x+7,y+5,A.n,2);
  drawText(A.titulo,x+30,y+4,DIM); drawText(A.nome,x+30,y+15,CREAM);
  ctx.globalAlpha=1;
}

let SEL=-1; // central: opção escolhida pelo teclado (-1: ninguém usou o teclado)
function drawMenuBox(it,i){
  if(it.no!==undefined||it.desenho) return; // os que a própria tela desenha
  const on=i===SEL, off=it.desligado;
  ctx.fillStyle=on&&!off?CREAM:'rgba(8,8,7,.85)'; ctx.fillRect(it.x,it.y,it.w,it.h);
  ctx.strokeStyle=off?'rgba(237,230,207,.3)':CREAM; ctx.lineWidth=1; ctx.strokeRect(it.x+.5,it.y+.5,it.w-1,it.h-1);
  const lb=typeof it.label==='function'?it.label():it.label, cor=off?'rgba(237,230,207,.35)':on?DARK:CREAM;
  if(it.sub){ drawText(lb,it.x+it.w/2,it.y+it.h/2-18,cor,2,'center'); drawText(typeof it.sub==='function'?it.sub():it.sub,it.x+it.w/2,it.y+it.h/2+6,off?cor:on?DARK:DIM,1,'center'); } // central: as opções grandes, com uma linha embaixo
  else if(it.grande) drawText(lb,it.x+it.w/2,it.y+it.h/2-9,cor,2,'center');
  else drawText(lb,it.x+it.w/2,it.y+it.h/2-4,cor,1,'center');
}
/* central: a espera da tela inicial, à vista: blocos que enchem, no lugar onde vai surgir o menu */
function drawCarga(p,al){
  const n=20, bw=n*6+3, x=Math.round(W/2-bw/2), y=H-30, k=p*n;
  ctx.globalAlpha=al;
  drawText('CARREGANDO',x,y-12,DIM); drawText(Math.floor(p*100)+'%',x+bw,y-12,CREAM,1,'right');
  ctx.fillStyle=CREAM; ctx.fillRect(x+1,y,bw-2,1); ctx.fillRect(x+1,y+8,bw-2,1); ctx.fillRect(x,y+1,1,7); ctx.fillRect(x+bw-1,y+1,1,7);
  for(let i=0;i<n;i++){ ctx.fillStyle=i<(k|0)?CREAM:i<k?DIM:'rgba(237,230,207,.12)'; ctx.fillRect(x+2+i*6,y+2,5,5); }
  ctx.globalAlpha=1;
}
const escurecer=a=>{ ctx.fillStyle='rgba(0,0,0,'+a+')'; ctx.fillRect(0,0,W,H); };
function legenda(t,y,cor){ const w=t.length*6+12; ctx.fillStyle='rgba(8,8,7,.85)'; ctx.fillRect(Math.round(W/2-w/2),y,w,15); drawText(t,W/2,y+4,cor,1,'center'); } // uma linha com fundo, legível por cima do mar
function drawTitulo(){
  escurecer(.3);
  const y=Math.round(H*0.1);
  drawText('JOGO PIXEL',W/2+2,y+2,'#000',4,'center'); drawText('JOGO PIXEL',W/2,y,CREAM,4,'center');
  drawText('RESGATE NA TEMPESTADE',W/2,y+48,DIM,1,'center');
  const a=clamp((TIT-TIT_WAIT)/0.5,0,1);
  if(a<0.5) drawCarga(clamp(TIT/TIT_WAIT,0,1),1-a*2); // central: até lá, a barra; some enquanto o menu surge
  if(a>0){ ctx.globalAlpha=a; menu.forEach((it,i)=>{ ctx.globalAlpha=a; drawMenuBox(it,i); }); ctx.globalAlpha=a; const u=menu[menu.length-1]; if(menu.resumo) legenda(menu.resumo,u.y+u.h+8,DIM); ctx.globalAlpha=1; }
}
/* central: a carta dos capítulos. Uma rota de um a outro, com a nota de cada um e o cartão do escolhido embaixo */
function posCapitulos(){
  const n=FASES.length, top=64, bot=H-170, deitada=W>=480;
  return FASES.map((f,i)=>{
    const u=n>1?i/(n-1):0.5;
    if(deitada){ const x0=Math.max(36,W/2-320), x1=Math.min(W-36,W/2+320); return {x:Math.round(x0+u*(x1-x0)),y:Math.round((top+bot)/2-Math.sin(i*1.9+0.6)*(bot-top)*0.32)}; }
    return {x:Math.round(W/2+Math.sin(i*1.7+0.4)*W*0.3),y:Math.round(bot-u*(bot-top))};
  });
}
function drawCarta(){
  escurecer(.8);
  drawText('MODO HISTÓRIA',W/2,12,DIM,1,'center'); drawText('CAPÍTULOS',W/2,25,CREAM,2,'center');
  const P=posCapitulos(), t=G.t;
  ctx.fillStyle='rgba(237,230,207,.045)'; // a grade da carta náutica
  for(let x=Math.round(W/2)%24;x<W;x+=24) ctx.fillRect(x,48,1,H-218); for(let y=48;y<H-170;y+=24) ctx.fillRect(0,y,W,1);
  ctx.lineWidth=1;
  for(let i=1;i<P.length;i++){ const a=P[i-1], b=P[i], feita=!!PROG[FASES[i-1].chave];
    ctx.strokeStyle=feita?'rgba(237,230,207,.65)':'rgba(237,230,207,.22)'; ctx.setLineDash(feita?[]:[3,3]);
    ctx.beginPath(); ctx.moveTo(a.x+.5,a.y+.5); ctx.lineTo(b.x+.5,b.y+.5); ctx.stroke(); }
  ctx.setLineDash([]);
  P.forEach((p,i)=>{
    const lib=liberado(i), feito=PROG[FASES[i].chave], sel=i===CAP_SEL;
    ctx.fillStyle=feito?CREAM:'#0b0b0a'; ctx.fillRect(p.x-7,p.y-7,15,15);
    ctx.strokeStyle=lib?CREAM:'rgba(237,230,207,.28)'; ctx.strokeRect(p.x-7.5,p.y-7.5,16,16);
    if(lib) drawText(String(i+1),p.x+1,p.y-4,feito?DARK:CREAM,1,'center');
    else { ctx.fillStyle='rgba(237,230,207,.35)'; ctx.fillRect(p.x-2,p.y-1,5,4); ctx.fillRect(p.x-1,p.y-3,1,2); ctx.fillRect(p.x+1,p.y-3,1,2); ctx.fillRect(p.x,p.y-4,1,1); } // cadeado
    if(feito) for(let k=0;k<3;k++){ ctx.fillStyle=k<feito.e?CREAM:'rgba(237,230,207,.25)'; ctx.fillRect(p.x-5+k*4,p.y+11,3,2); }
    if(sel){
      if(((t*2.5)|0)%2===0){ ctx.strokeStyle=CREAM; ctx.strokeRect(p.x-11.5,p.y-11.5,24,24); }
      ctx.drawImage(HELI[0],Math.round(p.x-HBW/4),Math.round(p.y-27+Math.sin(t*3)*1.5),HBW>>1,HBH>>1);
    }
  });
  const f=FASES[CAP_SEL], c=capituloDe(f), feito=PROG[f.chave], lib=liberado(CAP_SEL);
  const cw=Math.min(W-16,380), cx=Math.round(W/2-cw/2), cy=H-152, ch=68;
  ctx.fillStyle='rgba(8,8,7,.92)'; ctx.fillRect(cx,cy,cw,ch); ctx.strokeStyle='rgba(237,230,207,.4)'; ctx.strokeRect(cx+.5,cy+.5,cw-1,ch-1);
  ctx.drawImage(mini(f),cx+6,cy+6); ctx.strokeStyle='rgba(237,230,207,.25)'; ctx.strokeRect(cx+5.5,cy+5.5,47,31);
  const x=cx+60;
  drawText('CAPÍTULO '+(CAP_SEL+1),x,cy+5,DIM); drawText(c?c.titulo:f.nome,x,cy+16,CREAM); drawText(f.nome,x,cy+27,DIM);
  if(!lib) drawText('VENÇA O CAPÍTULO ANTERIOR',cx+6,cy+48,DIM);
  else {
    for(let k=0;k<3;k++) estrela(cx+6+k*10,cy+49,!!feito&&k<feito.e);
    let tx=cx+42;
    const n=(f.coletaveis||[]).length; if(n){ const a=contarBitsFase(f); drawText(a+'/'+n+' ESCONDIDAS',tx,cy+48,a>=n?CREAM:DIM); tx+=(String(a).length+String(n).length+12)*6+8; }
    drawText(feito?'TEMPO '+relogio(feito.t):'RESGATE '+f.meta,cx+cw-6,cy+48,DIM,1,'right');
  }
  menu.forEach(drawMenuBox);
}
const contarBitsFase=f=>{ let n=0; for(let i=0;i<(f.coletaveis||[]).length;i++) if((ACHADAS[f.chave]|0)&(1<<i)) n++; return n; };
/* central: a operação da campanha: as missões, os helicópteros e as melhorias */
function drawOperacao(){
  escurecer(.76);
  const deitada=W>=560, col=deitada?Math.round(W/2-250):12;
  drawText('CAMPANHA',W/2,12,DIM,1,'center');
  const tl=wrapText(CAMPANHA.nome,Math.floor((W-20)/12)); tl.slice(0,2).forEach((l,i)=>drawText(l,W/2,24+i*18,CREAM,2,'center'));
  let y=30+tl.slice(0,2).length*18+8;
  const atual=OP?OP.missao:0, blink=((G.t*3)|0)%2===0;
  CAMPANHA.missoes.forEach((m,i)=>{
    const feita=OP&&i<atual, vez=i===atual;
    if(feita) estrela(col,y,true); else if(vez&&blink){ ctx.fillStyle=CREAM; for(let j=0;j<4;j++) ctx.fillRect(col+1+j,y+j,1,7-2*j); }
    drawText((i+1)+'. '+m.nome,col+12,y,vez?CREAM:feita?DIM:'rgba(237,230,207,.4)');
    y+=13;
  });
  let dy=deitada?30+tl.slice(0,2).length*18+8:y+8, dx=deitada?Math.round(W/2+10):col;
  const m=CAMPANHA.missoes[atual];
  drawText('CONDIÇÕES',dx,dy,DIM); drawText(m.modificadores.length?m.modificadores.map(k=>MODS[k]).join(' + '):'NORMAIS',dx+66,dy,m.modificadores.length?RED:CREAM); dy+=13;
  drawText('HELICÓPTEROS',dx,dy,DIM); for(let i=0;i<(OP?OP.vidas:3);i++) ctx.drawImage(HELI[0],dx+80+i*36,dy-2,HBW>>1,HBH>>1); dy+=17;
  const mel=OP?Object.entries(OP.melhorias):[];
  if(mel.length){ drawText('MELHORIAS',dx,dy,DIM); dy+=11; mel.forEach(([k,n])=>{ drawText(MELHORIAS[k].nome+' '+n+'/'+MELHORIAS[k].maximo,dx+8,dy,CREAM); dy+=10; }); }
  if(OP&&OP.resgatados) drawText('RESGATADOS '+OP.resgatados,dx,dy+(mel.length?6:0),DIM);
  if(menu.confirmar) drawText('APERTE DE NOVO PARA COMEÇAR DO ZERO',W/2,menu[0].y-14,RED,1,'center');
  menu.forEach(drawMenuBox);
}
function drawOficina(){
  escurecer(.7);
  drawText('OFICINA',W/2,Math.round(H*0.08),CREAM,2,'center'); drawText('ESCOLHA UMA MELHORIA',W/2,Math.round(H*0.08)+22,DIM,1,'center');
  menu.forEach((it,i)=>{
    if(!it.melhoria){ drawMenuBox(it,i); return; }
    const on=i===SEL, M=MELHORIAS[it.melhoria], tem=(OP.melhorias[it.melhoria]||0);
    ctx.fillStyle=on?'rgba(58,56,49,.96)':'rgba(8,8,7,.9)'; ctx.fillRect(it.x,it.y,it.w,it.h);
    ctx.strokeStyle=on?CREAM:'rgba(237,230,207,.4)'; ctx.strokeRect(it.x+.5,it.y+.5,it.w-1,it.h-1);
    drawText(M.nome,it.x+8,it.y+7,CREAM);
    wrapText(M.descricao,Math.floor((it.w-16)/6)).slice(0,3).forEach((l,k)=>drawText(l,it.x+8,it.y+21+k*10,DIM));
    for(let k=0;k<M.maximo;k++){ ctx.fillStyle=k<tem?CREAM:k===tem?(((G.t*4)|0)%2?CREAM:DIM):'rgba(237,230,207,.2)'; ctx.fillRect(it.x+it.w-10-(M.maximo-1-k)*7,it.y+8,5,5); }
  });
  const prox=CAMPANHA.missoes[OP.missao]; drawText('A SEGUIR: '+prox.nome,W/2,H-30,DIM,1,'center');
}
/* central: a troca de teclas. Enter numa tecla e a próxima que apertar fica no lugar */
let OUVINDO=null;
function drawTeclas(){
  escurecer(.7);
  drawText('TECLAS',W/2,Math.round(H*0.1),CREAM,2,'center');
  const it0=menu[0]; ACOES.forEach((a,l)=>drawText(a.nome,menu.x0,it0.y+l*28+6,CREAM));
  menu.forEach((it,i)=>{
    if(it.acao===undefined){ drawMenuBox(it,i); return; }
    const on=i===SEL, ouv=OUVINDO&&OUVINDO.acao===it.acao&&OUVINDO.lugar===it.lugar, cod=TECLAS[it.acao][it.lugar];
    ctx.fillStyle=on&&!ouv?CREAM:'rgba(8,8,7,.85)'; ctx.fillRect(it.x,it.y,it.w,it.h);
    ctx.strokeStyle=ouv?RED:CREAM; ctx.strokeRect(it.x+.5,it.y+.5,it.w-1,it.h-1);
    drawText(ouv?(((G.t*3)|0)%2?'APERTE...':''):nomeDaTecla(cod),it.x+it.w/2,it.y+it.h/2-4,ouv?RED:on?DARK:cod?CREAM:DIM,1,'center');
  });
  const ult=menu[menu.length-1];
  if(OUVINDO||TOQUE) legenda(OUVINDO?'ESC CANCELA  -  BACKSPACE LIMPA':'NO TOQUE, USE OS BOTÕES DA TELA',ult.y+ult.h+10,DIM);
}
/* central: as conquistas e os troféus, com a barra até o próximo nível */
let ROLA=0;
function drawConquistas(){
  escurecer(.72);
  const v=valores(progresso()), ganhos=trofeus(progresso(),CONQUISTAS);
  drawText('CONQUISTAS',W/2,12,CREAM,2,'center');
  const ouro=CONQUISTAS.filter(c=>nivel(c,v[c.metrica])===3).length;
  drawText('TROFÉUS '+ganhos.size+'/'+TROFEUS.length+'  -  OURO '+ouro+'/'+CONQUISTAS.length,W/2,32,DIM,1,'center');
  const sel=menu[SEL];
  menu.forEach((it,i)=>{
    const on=i===SEL;
    if(it.trofeu){ const g=ganhos.has(it.trofeu.chave); if(on){ ctx.strokeStyle=CREAM; ctx.strokeRect(it.x+.5,it.y+.5,it.w-1,it.h-1); } trofeuIcone(it.x+Math.round((it.w-18)/2),it.y+4,g,2); return; }
    if(it.conquista){
      if(it.y<menu.topo-2||it.y+it.h>menu.fundo+2) return;
      const c=it.conquista, val=v[c.metrica], n=nivel(c,val), alvo=c.niveis[Math.min(2,n)];
      ctx.fillStyle=on?'rgba(58,56,49,.96)':'rgba(8,8,7,.86)'; ctx.fillRect(it.x,it.y,it.w,it.h);
      ctx.strokeStyle=on?CREAM:'rgba(237,230,207,.22)'; ctx.strokeRect(it.x+.5,it.y+.5,it.w-1,it.h-1);
      // o nome e as três medalhas (o tom diz o nível); embaixo, o que falta; e a barra até o próximo
      drawText(c.nome,it.x+6,it.y+4,n?CREAM:DIM); for(let k=0;k<3;k++) medalha(it.x+it.w-39+k*11,it.y+3,n>k?k+1:0,1);
      drawText(descrever(c,val),it.x+6,it.y+15,DIM);
      const cont=n===3?'OURO':Math.min(val,alvo)+'/'+alvo, bw=it.w-18-cont.length*6, p=n===3?1:clamp(val/alvo,0,1);
      ctx.fillStyle='rgba(237,230,207,.15)'; ctx.fillRect(it.x+6,it.y+28,bw,2); ctx.fillStyle=n===3?CREAM:DIM; ctx.fillRect(it.x+6,it.y+28,Math.round(bw*p),2);
      drawText(cont,it.x+it.w-6,it.y+25,n===3?CREAM:DIM,1,'right');
      return;
    }
    drawMenuBox(it,i);
  });
  const tr=sel&&sel.trofeu?sel.trofeu:null;
  if(tr){ const g=ganhos.has(tr.chave); drawText(tr.nome,W/2,menu.topo-24,g?CREAM:DIM,1,'center'); drawText(tr.descricao,W/2,menu.topo-13,DIM,1,'center'); }
  // a barra de rolagem
  const total=CONQUISTAS.length, cabe=menu.cabe; if(total>cabe){ const x=menu.lista+menu.largura+4, h=menu.fundo-menu.topo, bh=Math.max(10,Math.round(h*cabe/total)); ctx.fillStyle='rgba(237,230,207,.15)'; ctx.fillRect(x,menu.topo,2,h); ctx.fillStyle=CREAM; ctx.fillRect(x,menu.topo+Math.round((h-bh)*ROLA/(total-cabe)),2,bh); }
}
function drawOverlay(){
  if(state==='title') drawTitulo();
  else if(state==='pause'){ escurecer(.65); drawText('PAUSADO',W/2,H*0.24,CREAM,3,'center'); menu.forEach(drawMenuBox); }
  else if(state==='over') drawFim();
  else if(state==='win') drawVitoria();
  else if(state==='modos'){ escurecer(.5); drawText('JOGAR',W/2,menu[0].y-34,CREAM,2,'center'); menu.forEach(drawMenuBox); }
  else if(state==='carta') drawCarta();
  else if(state==='operacao') drawOperacao();
  else if(state==='oficina') drawOficina();
  else if(state==='teclas') drawTeclas();
  else if(state==='conquistas') drawConquistas();
  else if(state==='cena') drawCena();
  else if(state==='troca') drawTroca();
  drawAvisos();
}
function drawFim(){
  escurecer(.6);
  const y=Math.round(H*0.2), arc=MODO==='arcade', camp=MODO==='campanha';
  if(camp){
    drawText(G.fimOp?'OPERAÇÃO ENCERRADA':'HELICÓPTERO PERDIDO',W/2,y,RED,2,'center');
    if(G.esgotou) drawText('O TEMPO ACABOU',W/2,y+24,CREAM,1,'center');
    drawText(G.fimOp?'CHEGOU ATÉ A MISSÃO '+(G.opMissao+1):'RESTAM '+G.vidas+(G.vidas===1?' HELICÓPTERO':' HELICÓPTEROS'),W/2,y+40,DIM,1,'center');
    drawText('RESGATADOS',W/2,y+62,DIM,1,'center'); drawText(String(G.fimOp?G.opResgatados:G.saved),W/2,y+74,CREAM,3,'center');
  } else {
    if(FASE&&!arc) drawText(FASE.nome,W/2,y-18,DIM,1,'center');
    drawText('FIM DE JOGO',W/2,y,RED,3,'center');
    drawText('RESGATADOS',W/2,y+46,DIM,1,'center'); drawText(arc?String(ARC.total):G.saved+'/'+metaDaPartida(),W/2,y+58,CREAM,3,'center');
    if(arc){ drawText('MAPAS '+(ARC.trocas+1)+'  -  PERDIDOS '+G.lost,W/2,y+92,DIM,1,'center'); drawText('RECORDE '+BEST,W/2,y+106,DIM,1,'center'); }
    else if(MAPA&&MAPA.tornado) drawText('PERDIDOS '+G.lost,W/2,y+92,DIM,1,'center');
  }
  menu.forEach(drawMenuBox);
}
const ESTRELA=['...#...','...#...','#######','.#####.','..###..','.##.##.','.#...#.'];
function estrela(x,y,cheia,n=1){ ctx.fillStyle=cheia?CREAM:'rgba(237,230,207,.22)'; ESTRELA.forEach((l,j)=>{ for(let i=0;i<7;i++) if(l[i]==='#') ctx.fillRect(Math.round(x)+i*n,Math.round(y)+j*n,n,n); }); }
const MINIS=new Map();
function mini(f){
  let c=MINIS.get(f); if(c) return c;
  c=mk(46,30); const g=c.getContext('2d'); g.fillStyle='#0b0b0a'; g.fillRect(0,0,46,30);
  f.mini(g,KIT);
  MINIS.set(f,c); return c;
}
function drawVitoria(){
  escurecer(.66);
  const y=Math.round(H*0.16);
  if(MODO==='campanha'){
    drawText(MISSAO?MISSAO.nome:'',W/2,y-18,DIM,1,'center');
    drawText(G.fimOp?'OPERAÇÃO CONCLUÍDA!':'MISSÃO CUMPRIDA!',W/2,y,CREAM,2,'center');
    ['RESGATADOS '+G.saved,'CASCO '+Math.round(G.heli.hp)+'%','TEMPO '+relogio(G.tempo),G.fimOp?'TOTAL RESGATADO '+G.opResgatados:'HELICÓPTEROS '+G.vidas].forEach((l,k)=>drawText(l,W/2,y+36+k*13,CREAM,1,'center'));
    menu.forEach(drawMenuBox); return;
  }
  const ultima=FASES.indexOf(FASE)===FASES.length-1;
  drawText(FASE.nome,W/2,y-18,DIM,1,'center');
  drawText(ultima?'HISTÓRIA CONCLUÍDA!':'CAPÍTULO CUMPRIDO!',W/2,y,CREAM,2,'center');
  G.notas.forEach((n,k)=>estrela(W/2-46+k*34,y+34,n,3));
  ['RESGATADOS '+G.saved,'CASCO '+Math.round(G.heli.hp)+'%','TEMPO '+relogio(G.tempo)+(G.recorde?' - RECORDE!':'')].forEach((l,k)=>drawText(l,W/2,y+72+k*13,CREAM,1,'center'));
  const falta=[null,'ESTRELA: CHEGUE COM O CASCO ACIMA DE 50%','ESTRELA: TERMINE EM ATÉ '+relogio(FASE.tempo)].filter((l,k)=>l&&!G.notas[k]);
  const n=G.brilhos.length; if(n){ const a=G.brilhos.filter(b=>b.velha||b.pega).length; falta.push(a<n?'ESCONDIDAS NESTE MAPA: '+a+'/'+n:'TODAS AS ESCONDIDAS DESTE MAPA!'); }
  falta.forEach((l,k)=>drawText(l,W/2,y+118+k*13,DIM,1,'center'));
  menu.forEach(drawMenuBox);
}
/* central: a cena, por cima do mapa escurecido: o título do capítulo e depois cada fala, com o retrato de quem fala */
const RETRATOS=new Map();
function retrato(quem){
  let c=RETRATOS.get(quem); if(c) return c;
  c=mk(16,16); const g=c.getContext('2d'), p=PERSONAGENS[quem];
  if(p) p.retrato.forEach((l,y)=>{ for(let x=0;x<16;x++){ const col={'#':CREAM,'+':DIM,'r':RED,'k':DARK}[l[x]]; if(col){ g.fillStyle=col; g.fillRect(x,y,1,1); } } });
  RETRATOS.set(quem,c); return c;
}
function drawCena(){
  const C=CENA; if(!C) return;
  escurecer(.5);
  if(C.i<0){
    const a=clamp(Math.min(C.t*3,(CENA_TITULO-C.t)*3),0,1); ctx.globalAlpha=a;
    drawText(C.titulo.cap,W/2,H*0.36,DIM,1,'center');
    wrapText(C.titulo.nome,Math.floor((W-24)/12)).forEach((l,i)=>drawText(l,W/2,H*0.36+16+i*20,CREAM,2,'center'));
    ctx.globalAlpha=1;
  } else {
    const f=C.falas[C.i], p=PERSONAGENS[f.quem], bw=Math.min(W-16,460), bx=Math.round((W-bw)/2);
    const L=wrapText(f.texto,Math.floor((bw-56)/6)), bh=Math.max(48,24+L.length*10+6), by=H-bh-18;
    ctx.fillStyle='rgba(6,6,5,.94)'; ctx.fillRect(bx,by,bw,bh); ctx.strokeStyle=CREAM; ctx.lineWidth=1; ctx.strokeRect(bx+.5,by+.5,bw-1,bh-1);
    ctx.fillStyle='#0b0b0a'; ctx.fillRect(bx+6,by+6,34,34); ctx.strokeStyle='rgba(237,230,207,.5)'; ctx.strokeRect(bx+6.5,by+6.5,33,33);
    ctx.drawImage(retrato(f.quem),bx+7,by+7,32,32);
    drawText(p?p.nome:f.quem,bx+48,by+6,CREAM);
    let n=Math.floor(C.t*VEL_CENA);
    L.forEach((l,i)=>{ const k=Math.min(n,l.length); if(k>0){ const c=textCv(l,CREAM), w=Math.min(c.width,k*6); ctx.drawImage(c,0,0,w,c.height,bx+48,by+19+i*10,w,c.height); } n-=l.length+1; });
    if(C.t*VEL_CENA>=f.texto.length&&((G.t*2.5)|0)%2===0){ ctx.fillStyle=CREAM; const x=bx+bw-12, y=by+bh-9; ctx.fillRect(x,y,5,1); ctx.fillRect(x+1,y+1,3,1); ctx.fillRect(x+2,y+2,1,1); }
    drawText((C.i+1)+'/'+C.falas.length,bx+bw-6,by+6,'rgba(237,230,207,.35)',1,'right');
  }
  ctx.fillStyle='rgba(8,8,7,.85)'; ctx.fillRect(SKIP.x,SKIP.y,SKIP.w,SKIP.h);
  ctx.strokeStyle=CREAM; ctx.lineWidth=1; ctx.strokeRect(SKIP.x+.5,SKIP.y+.5,SKIP.w-1,SKIP.h-1);
  drawText('PULAR',SKIP.x+SKIP.w/2,SKIP.y+1,CREAM,2,'center');
}
function render(){
  if(state==='story'){ ctx.setTransform(1,0,0,1,0,0); ctx.fillStyle='#000'; ctx.fillRect(0,0,W,H); drawStory(); drawAvisos(); return; }
  const sh=G.shk, ox=sh>0.05?(Math.random()*2-1)*sh:0, oy=sh>0.05?(Math.random()*2-1)*sh:0;
  ctx.setTransform(1,0,0,1,Math.round(ox),Math.round(oy));
  drawSky();
  if(MAPA&&MAPA.ceu) MAPA.ceu();
  layer(sx=>farY(sx,G.camX,G.t),PAT.far,0.3,[3,4],0.38);
  drawCarrier();
  if(MAPA&&MAPA.fundo) MAPA.fundo();
  drawMid();
  drawRafts(); drawSwim();
  if(MAPA&&MAPA.perigo) MAPA.perigo();
  drawBrilhos(); drawCaixas(); drawCorredor(); // central
  drawTornado();
  if(state==='title') drawBuoy();
  layer(sx=>frontY(sx,G.camX,G.t),PAT.front,1.25,[4,3],0.8);
  if(state==='title') buoyFoam();
  drawHeli(); drawEscudo(); drawRope(); drawParts();
  ctx.setTransform(1,0,0,1,0,0);
  if(MAPA&&MAPA.frente) MAPA.frente();
  if(!MAPA||!MAPA.semChuva) drawRain();
  drawEscuro(); // central: noite e neblina da campanha
  drawBubbles();
  if(state==='play'||state==='pause'||state==='over'||state==='troca') drawHUD();
  drawOverlay();
}

/* ================= entrada / interface ================= */
const el={}; ['bp','bl','br','bu','bd'].forEach(k=>{ el[k]=palco.querySelector('[data-b="'+k+'"]'); });
const ARR=['...#...','..###..','.#####.','#######','..###..','..###..','..###..'];
function arrowSvg(rot){
  let d=''; ARR.forEach((r,y)=>{ for(let x=0;x<7;x++) if(r[x]==='#') d+='M'+x+' '+y+'h1v1h-1z'; });
  return '<svg viewBox="0 0 7 7" shape-rendering="crispEdges" style="transform:rotate('+rot+'deg)"><path d="'+d+'"/></svg>';
}
el.bu.innerHTML=arrowSvg(0); el.bd.innerHTML=arrowSvg(180); el.bl.innerHTML=arrowSvg(-90); el.br.innerHTML=arrowSvg(90);
function setUI(){
  cv.style.cursor='';
  const p=state==='play';
  el.bp.hidden=!p; ['bl','br','bu','bd'].forEach(k=>{ el[k].hidden=!p||!TOQUE; });
  if(!p){ for(const k in INP) INP[k]=0; palco.querySelectorAll('.btn.on').forEach(b=>b.classList.remove('on')); }
}
function bindBtn(b,k){
  const down=e=>{ e.preventDefault(); try{ b.setPointerCapture(e.pointerId); }catch(_){} INP[k]=1; b.classList.add('on'); };
  const up=e=>{ INP[k]=0; b.classList.remove('on'); };
  ouvir(b,'pointerdown',down); ouvir(b,'pointerup',up); ouvir(b,'pointercancel',up); ouvir(b,'lostpointercapture',up);
}
['bl','br','bu','bd'].forEach(id=>bindBtn(el[id],el[id].dataset.k));
function pauseGame(){
  if(state!=='play'||G.dead) return;
  state='pause'; setUI(); Snd.suspend(); montarMenu();
}
/* central: os menus ficam numa função só, para voltarem ao centro quando a janela muda de tamanho */
const B=(label,y,act,extra)=>({label,x:Math.round(W/2-70),y:Math.round(y),w:140,h:26,act,...extra});
function montarMenu(){
  SEL=-1; menu=[];
  const sair=MODO==='historia'?['CAPÍTULOS',irParaCarta]:MODO==='campanha'?['OPERAÇÃO',irParaOperacao]:['MENU',irParaModos]; // volta para onde a partida foi escolhida
  if(state==='title'){ // jogar, teclas e conquistas, depois da barra de carregando
    const w=180, x=Math.round(W/2-w/2), y=Math.round(H*0.38);
    menu=[{label:'JOGAR',grande:true,x,y,w,h:36,act:irParaModos},{label:'CONFIGURAR TECLAS',x,y:y+46,w,h:26,act:()=>irPara('teclas')},{label:'CONQUISTAS',x,y:y+80,w,h:26,act:()=>{ ROLA=0; irPara('conquistas'); }}];
    const v=valores(progresso());
    menu.resumo='TROFÉUS '+trofeus(progresso(),CONQUISTAS).size+'/'+TROFEUS.length+'  -  OURO '+CONQUISTAS.filter(c=>nivel(c,v[c.metrica])===3).length+'/'+CONQUISTAS.length;
  }
  else if(state==='modos'){ // os três modos, grandes, com uma linha de onde parou
    const w=214, h=50, x=Math.round(W/2-w/2), y=Math.round(H/2-112), i=capituloAtual(), tudo=FASES.every(f=>PROG[f.chave]);
    menu=[
      {label:'HISTÓRIA',sub:tudo?'CONCLUÍDA - '+valores(progresso()).estrelas+'/'+3*FASES.length+' ESTRELAS':'CAPÍTULO '+(i+1)+' DE '+FASES.length,x,y,w,h,act:irParaCarta},
      {label:'CAMPANHA',sub:OP?'MISSÃO '+(OP.missao+1)+' DE '+CAMPANHA.missoes.length+' - '+OP.vidas+(OP.vidas===1?' HELICÓPTERO':' HELICÓPTEROS'):'OPERAÇÃO NOVA',x,y:y+h+10,w,h,act:irParaOperacao},
      {label:'ARCADE',sub:'MAR SEM FIM - RECORDE '+BEST,x,y:y+2*(h+10),w,h,act:()=>comecarArcade(true)},
      B('VOLTAR',y+3*(h+10)+6,irParaTitulo)
    ];
  }
  else if(state==='carta'){ // os capítulos são clicáveis; o JOGAR e o VOLTAR ficam embaixo do cartão
    const y=H-44, w=Math.min(120,Math.round((W-30)/2)), lib=liberado(CAP_SEL);
    menu=[{label:'JOGAR',x:Math.round(W/2-w-5),y,w,h:28,desligado:!lib,act:()=>abrirCapitulo(CAP_SEL)},{label:'VOLTAR',x:Math.round(W/2+5),y,w,h:28,act:irParaModos},
      ...posCapitulos().map((p,i)=>({no:i,x:p.x-12,y:p.y-12,w:24,h:24,act:()=>{ if(!liberado(i)) return; if(CAP_SEL===i) abrirCapitulo(i); else { CAP_SEL=i; remontar(); } }}))];
  }
  else if(state==='operacao'){
    const l=[B(OP?'CONTINUAR':'COMEÇAR',0,()=>OP&&OP.oferta&&OP.oferta.length?irParaOficina():comecarMissao())]; // uma melhoria por escolher passa antes pela oficina
    if(OP) l.push(B('NOVA OPERAÇÃO',0,()=>{ if(!menu.confirmar){ menu.confirmar=true; return; } OP=novaOperacao(); guardar('jpv_operacao',OP); comecarMissao(); }));
    l.push(B('VOLTAR',0,irParaModos)); l.forEach((it,i)=>{ it.y=Math.round(H-14-(l.length-i)*32); }); menu=l;
  }
  else if(state==='oficina'){ // três cartões: em pé, um embaixo do outro; deitada, lado a lado
    const of=OP&&OP.oferta||[], deitada=W>=560, w=deitada?176:Math.min(W-24,240), h=deitada?66:58, vao=8;
    menu=of.map((m,i)=>deitada?{melhoria:m,x:Math.round(W/2-(3*w+2*vao)/2)+i*(w+vao),y:Math.round(H*0.3),w,h,act:()=>escolherNaOficina(m)}:{melhoria:m,x:Math.round(W/2-w/2),y:Math.round(H*0.2)+i*(h+vao),w,h,act:()=>escolherNaOficina(m)});
  }
  else if(state==='teclas'){ // duas teclas por ação; Enter numa delas e a próxima tecla fica no lugar
    const bw=78, x0=Math.round(W/2-(70+2*bw+6)/2), xb=x0+70, y0=Math.round(H*0.1)+34;
    ACOES.forEach((a,l)=>[0,1].forEach(c=>menu.push({acao:a.acao,lugar:c,x:xb+c*(bw+6),y:y0+l*28,w:bw,h:22,lin:l,col:c,act:()=>{ OUVINDO={acao:a.acao,lugar:c}; }})));
    const yb=y0+ACOES.length*28+10;
    menu.push(B('PADRÃO',yb,()=>{ TECLAS=teclasPadrao(); guardar('jpv_teclas',TECLAS); },{lin:ACOES.length,col:0}),B('VOLTAR',yb+32,irParaTitulo,{lin:ACOES.length+1,col:0}));
    menu.x0=x0;
  }
  else if(state==='conquistas'){ // os troféus numa fileira; as conquistas numa lista que rola
    const lw=Math.min(W-20,420), lx=Math.round(W/2-lw/2-3), n=TROFEUS.length, tw=Math.min(40,Math.floor(lw/n)), ty=48;
    menu=TROFEUS.map((t,i)=>({trofeu:t,x:Math.round(W/2-n*tw/2+i*tw),y:ty,w:tw,h:26,lin:0,col:i,act:()=>{}}));
    const topo=ty+60, rh=38, cabe=Math.max(1,Math.floor((H-48-topo)/rh));
    Object.assign(menu,{topo,fundo:topo+cabe*rh,cabe,lista:lx,largura:lw});
    ROLA=clamp(ROLA,0,Math.max(0,CONQUISTAS.length-cabe));
    CONQUISTAS.forEach((c,i)=>{ const y=topo+(i-ROLA)*rh; menu.push({conquista:c,x:lx,y,w:lw,h:rh-4,lin:i+1,col:0,oculto:y<topo||y+rh>menu.fundo,act:()=>{}}); });
    menu.push(B('VOLTAR',H-38,irParaTitulo,{lin:CONQUISTAS.length+1,col:0}));
  }
  else if(state==='over'){
    const y=H*0.64;
    if(MODO==='arcade') menu=[B('TENTAR DE NOVO',y,()=>comecarArcade(false)),B('MENU',y+36,irParaModos)];
    else if(MODO==='campanha') menu=G.fimOp?[B('NOVA OPERAÇÃO',y,()=>{ OP=novaOperacao(); comecarMissao(); }),B('MENU',y+36,irParaModos)]:[B('TENTAR DE NOVO',y,startGame),B('OPERAÇÃO',y+36,irParaOperacao)];
    else menu=[B('TENTAR DE NOVO',y,startGame),B('CAPÍTULOS',y+36,irParaCarta)];
  }
  else if(state==='win'){
    const y=H*0.66;
    menu=MODO==='campanha'?[B('CONTINUAR',y,continuarCampanha)]:[B('CONTINUAR',y,continuarHistoria),B('JOGAR DE NOVO',y+34,startGame),B('CAPÍTULOS',y+68,irParaCarta)];
  }
  else if(state==='pause'){ // na campanha não tem reiniciar: recomeçar a missão seria fugir de perder o helicóptero
    const l=[B('CONTINUAR',0,()=>{ state='play'; setUI(); Snd.resume(); }),B(()=>MUTED?'SOM: DESLIGADO':'SOM: LIGADO',0,()=>{ Snd.setMute(!MUTED); })];
    if(MODO!=='campanha') l.push(B('REINICIAR',0,()=>{ Snd.resume(); if(MODO==='arcade') comecarArcade(false); else startGame(); }));
    l.push(B(sair[0],0,()=>{ Snd.resume(); sair[1](); }));
    l.forEach((it,i)=>{ it.y=Math.round(H*0.38+i*36); }); menu=l;
  }
}
function remontar(){ const s=SEL; montarMenu(); SEL=s; }
/* central: setas nos menus. Os de grade (teclas, conquistas) andam por linha e coluna; a carta anda de capítulo em capítulo */
function navegar(dir){
  const n=menu.length; if(!n) return;
  if(state==='carta'){
    const d=dir==='right'||dir==='up'?1:-1; let i=CAP_SEL+d; while(i>=0&&i<FASES.length&&!liberado(i)) i+=d;
    if(i>=0&&i<FASES.length&&i!==CAP_SEL){ CAP_SEL=i; Snd.blip(520,520,0.03,'square',0.04); }
    remontar(); if(SEL<0||SEL>1) SEL=0; return;
  }
  if(SEL<0||SEL>=n){ SEL=state==='conquistas'?TROFEUS.length:0; garantirVisivel(); return; }
  if(!menu.some(it=>it.lin!==undefined)){ SEL=dir==='down'||dir==='right'?(SEL+1)%n:(SEL+n-1)%n; return; }
  const a=menu[SEL];
  if(dir==='left'||dir==='right'){
    const mesma=menu.map((it,i)=>[it,i]).filter(([it])=>it.lin===a.lin).sort((p,q)=>p[0].col-q[0].col), k=mesma.findIndex(([,i])=>i===SEL), j=k+(dir==='right'?1:-1);
    if(j>=0&&j<mesma.length) SEL=mesma[j][1];
  } else {
    const lins=[...new Set(menu.map(it=>it.lin))].sort((p,q)=>p-q), k=lins.indexOf(a.lin), nl=lins[(k+(dir==='down'?1:-1)+lins.length)%lins.length];
    let best=-1, bd=1e9; menu.forEach((it,i)=>{ if(it.lin!==nl) return; const d=Math.abs((it.col||0)-(a.col||0)); if(d<bd){ bd=d; best=i; } }); SEL=best;
  }
  garantirVisivel();
}
function garantirVisivel(){
  const it=menu[SEL]; if(state!=='conquistas'||!it||!it.conquista) return;
  const i=it.lin-1; if(i<ROLA) ROLA=i; else if(i>=ROLA+menu.cabe) ROLA=i-menu.cabe+1; remontar();
}
function voltarDoMenu(){
  if(state==='modos'||state==='teclas'||state==='conquistas') irParaTitulo();
  else if(state==='carta'||state==='operacao') irParaModos();
  else if(state==='oficina') irParaOperacao(); // a escolha fica guardada para depois
  else if(state==='pause') menu[0].act();
  else if(state==='over'||state==='win') menu[menu.length-1].act();
}
ouvir(el.bp,'pointerdown',e=>{ e.preventDefault(); pauseGame(); });
ouvir(el.bp,'click',e=>{ if(e.detail===0) pauseGame(); }); // central: o botão também responde ao teclado
/* central: o primeiro toque num aparelho híbrido traz os botões; mexer no jogo devolve o teclado a ele */
ouvir(palco,'pointerdown',e=>{
  const toque=e.pointerType==='touch'; if(toque!==TOQUE){ TOQUE=toque; setUI(); }
  const f=document.activeElement; if(f&&f!==document.body&&!palco.contains(f)) f.blur();
},{capture:true});
const noPular=(x,y)=>x>=SKIP.x-8&&x<=SKIP.x+SKIP.w+8&&y>=SKIP.y-8&&y<=SKIP.y+SKIP.h+8;
const naOpcao=(x,y)=>menu.findIndex(it=>!it.oculto&&x>=it.x&&x<=it.x+it.w&&y>=it.y&&y<=it.y+it.h);
ouvir(cv,'pointerdown',e=>{
  e.preventDefault();
  const r=cv.getBoundingClientRect(), x=(e.clientX-r.left)/r.width*W, y=(e.clientY-r.top)/r.height*H;
  Snd.init();
  if(state==='cena'){ if(noPular(x,y)) fimDaCena(); else avancarCena(); return; }
  if(state==='story'){ if(noPular(x,y)) startGame(); return; }
  if(state==='teclas'&&OUVINDO){ OUVINDO=null; return; } // clicar fora desiste de trocar
  if(!MENUS.includes(state)||state==='title'&&TIT<TIT_WAIT) return; // central: o último menu continuava valendo durante a partida (um toque no meio da tela recomeçava)
  const i=naOpcao(x,y); if(i>=0&&!menu[i].desligado){ if(TOQUE) SEL=-1; menu[i].act(); }
});
/* central: com mouse, a opção embaixo dele acende */
ouvir(cv,'pointermove',e=>{
  if(e.pointerType!=='mouse'||!MENUS.includes(state)) return;
  const r=cv.getBoundingClientRect(), i=naOpcao((e.clientX-r.left)/r.width*W,(e.clientY-r.top)/r.height*H);
  if(i>=0&&menu[i].no===undefined) SEL=i; cv.style.cursor=i>=0&&!menu[i].desligado?'pointer':'';
});
ouvir(cv,'wheel',e=>{ if(state!=='conquistas') return; e.preventDefault(); ROLA=clamp(ROLA+Math.sign(e.deltaY),0,Math.max(0,CONQUISTAS.length-menu.cabe)); remontar(); },{passive:false});
const SETAS={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'}, DIR={subir:'up',descer:'down',esquerda:'left',direita:'right'};
/* central: teclas na barra do site (links, volume) são dela; atalhos do navegador (Ctrl+S…) passam direto */
const deFora=e=>e.ctrlKey||e.metaKey||e.altKey||(e.target.closest&&e.target.closest('a,button,input')&&!palco.contains(e.target));
ouvir(window,'keydown',e=>{
  if(deFora(e)) return;
  if(state==='teclas'&&OUVINDO){ // central: a próxima tecla vai para o lugar escolhido
    e.preventDefault(); if(e.repeat) return;
    const o=OUVINDO;
    if(e.code==='Escape'){ OUVINDO=null; return; }
    if(e.code==='Backspace'||e.code==='Delete') TECLAS=trocarTecla(TECLAS,o.acao,o.lugar,null);
    else if(podeUsar(e.code)) TECLAS=trocarTecla(TECLAS,o.acao,o.lugar,e.code);
    else return; // Enter, Tab...: continua esperando
    OUVINDO=null; guardar('jpv_teclas',TECLAS); Snd.blip(700,1000,0.06,'square',0.06); return;
  }
  const acao=acaoDa(TECLAS,e.code), parado=MENUS.includes(state), dir=parado?SETAS[e.key]||DIR[acao]:DIR[acao]; // central: no voo, só as teclas escolhidas; nos menus, as setas também
  if(state==='cena'){ if(e.repeat) return; if(e.key==='Enter'||e.key===' '){ e.preventDefault(); avancarCena(); } else if(e.key==='Escape'){ e.preventDefault(); fimDaCena(); } return; }
  if(dir&&parado){ e.preventDefault(); if(state!=='title'||TIT>=TIT_WAIT) navegar(dir); return; }
  if(dir){ INP[dir]=1; e.preventDefault(); return; }
  if(e.repeat) return; // central: segurar Enter na abertura pulava a história junto
  if(acao==='pausar'||e.key==='Escape'){ if(state==='play') pauseGame(); else if(parado) voltarDoMenu(); return; }
  if((e.key==='Enter'||e.key===' ')&&!(e.target.closest&&e.target.closest('button'))){
    e.preventDefault();
    if(state==='story') startGame();
    else if(parado&&(state!=='title'||TIT>=TIT_WAIT)){ const it=menu[Math.max(SEL,0)]; if(it&&!it.desligado){ Snd.init(); it.act(); } }
  }
});
ouvir(window,'keyup',e=>{ const a=acaoDa(TECLAS,e.code); if(a&&DIR[a]) INP[DIR[a]]=0; });
ouvir(window,'blur',()=>{ for(const k in INP) INP[k]=0; if(!TOQUE) pauseGame(); }); // central: no computador, trocar de janela pausa
ouvir(document,'visibilitychange',()=>{ if(document.hidden){ pauseGame(); Snd.suspend(); guardar('jpv_stats',STATS); } else if(state==='play') Snd.resume(); });
ouvir(palco,'contextmenu',e=>e.preventDefault());
['pointerup','touchend','click','keydown'].forEach(ev=>ouvir(window,ev,()=>{ if(state!=='pause') Snd.init(); },{passive:true}));
const largarVolume=assinarVolume(()=>Snd.ajustar());

/* central: em pé, é a conta original (270 de largura). Deitada, onde antes sobravam faixas pretas, a cena abre para os lados
   até o dobro da altura. Com espaço, a altura é escolhida para cada pixel do jogo ocupar um número inteiro de pixels. */
function resize(){
  const cw=palco.clientWidth, ch=palco.clientHeight; if(!cw||!ch) return;
  const h0=H, w0=W;
  H=clamp(Math.round(W0*ch/cw),440,660); W=W0;
  if(cw/ch>W0/440){
    const tela=ch*devicePixelRatio, k=Math.floor(tela/440);
    if(k>=2) H=Math.round(tela/k);
    W=clamp(2*Math.round(H*cw/ch/2),W0,H*2);
  }
  cv.width=W; cv.height=H;
  const s=Math.min(cw/W,ch/H); SCALE=s;
  wrap.style.width=(W*s)+'px'; wrap.style.height=(H*s)+'px';
  palco.style.setProperty('--b',clamp(W0*s*0.19,56,86)+'px');
  ctx.imageSmoothingEnabled=false;
  SKIP.x=W-78;
  if(W!==w0) initRain();
  if(G){
    // o mar é uma fração da altura: quem está no ar desce ou sobe junto com ele, e a câmera continua no helicóptero
    const dy=(H-h0)*0.64; G.heli.y+=dy; for(const p of G.chain){ p.y+=dy; p.py+=dy; }
    G.camX+=(w0-W)/2; G.deckY=convesY(G.t);
    for(const s of G.swim) s.y+=dy;
  }
  if(MENUS.includes(state)){ const sel=SEL; montarMenu(); SEL=sel; }
}
const vigia=new ResizeObserver(resize); vigia.observe(palco);

/* central: o que as fases usam do motor (ver fases/tipos.ts) */
const KIT={
  get W(){ return W; }, get H(){ return H; }, get G(){ return G; }, NOS_CORDA:ROPE_N, ctx,
  px:x=>Math.round(x-G.camX), py:a=>Math.round(H*0.64-a),
  onda:(x,t,f)=>ondaY(x,t)*carrierEnv(x)*f,
  hash,rnd,mk,ln,letras:textCv,texto:drawText,estilhacos:burst,ferir:hurt,dica:hint,
  soltar:(i,falas)=>{ if(state==='play'&&!G.dead&&!G.fimT&&G.riders[i]&&!(G.riders[i].grace>0)) dropRider(i,falas); },
  estrondo:(d,f,v)=>{ if(state==='play') Snd.burst(d,f,v); }, bipe:(a,b,d,v)=>{ if(state==='play') Snd.blip(a,b,d,'sawtooth',v); }
};

/* ================= laço principal ================= */
let last=performance.now(), acc=0, slow=0, ema=1/60;
let quadro=0;
function frame(now){
  quadro=requestAnimationFrame(frame);
  let dt=(now-last)/1000; last=now; if(dt>0.1) dt=0.1; if(dt<=0) return;
  ema=ema*0.95+dt*0.05;
  if(state==='play'||state==='title'){ if(ema>0.031){ if(++slow>90&&Q>0){ Q--; slow=0; ema=1/60; } } else slow=Math.max(0,slow-1); }
  if(state==='troca'){ // central: a vinheta do arcade. O mundo para enquanto fecha e volta a andar quando abre
    passoTroca(dt);
    if(state==='troca'&&TROCA.feito&&TROCA.t>T_FECHA+T_ESPERA){ acc+=dt; let n=0; while(acc>=STEP&&n<4){ update(STEP); acc-=STEP; n++; } if(n===4) acc=0; }
    updRain(dt);
  } else if(state!=='pause'){
    acc+=dt; let n=0;
    while(acc>=STEP&&n<4){ update(STEP); acc-=STEP; n++; }
    if(n===4) acc=0;
    updRain(dt);
    if(state==='cena'&&CENA) passoCena(dt); // central
  }
  if(AVISOS.length&&state!=='pause'){ AVISOS[0].t+=dt; if(AVISOS[0].t>2.8) AVISOS.shift(); } // central: um aviso de conquista por vez
  // áudio dinâmico
  if(Snd.ac&&state==='play'){
    let tv=0; if(G.tor&&!G.dead){ const d=Math.abs(G.tor.x-G.heli.x); tv=clamp(1-d/260,0,1)*G.tor.k*0.28; }
    Snd.tor(tv);
  }
  render();
}
function boot(){
  resize(); buildSprites(); buildTextures(); initRain(); newGame(); state='title'; setUI(); montarMenu();
  quadro=requestAnimationFrame(t=>{ last=t; frame(t); });
}
boot();
/* central: só no ensaio local (fora do site), para ir direto a uma fase e olhar o estado */
if(ensaio) window.__jogoPixel={
  jogar:(chave)=>{ FASE=FASES.find(f=>f.chave===chave)||FASES[0]; MODO='historia'; MISSAO=null; startGame(); }, // sem a cena
  capitulo:i=>abrirCapitulo(i), arcade:()=>comecarArcade(false), corredor:()=>{ G.saved=Math.max(G.saved,COTA); },
  missao:i=>{ OP={...novaOperacao(),missao:i}; comecarMissao(); }, oficina:()=>{ if(!OP) OP=novaOperacao(); OP.oferta=sortearOferta(OP.melhorias); irParaOficina(); },
  ir:s=>{ sairDaPartida(); irPara(s); }, caixa:t=>{ soltarCaixa(); if(t) G.caixas[G.caixas.length-1].tipo=t; },
  matar:()=>{ G.buff.escudo=0; hurt(1e3); }, get H(){ return H; },
  get G(){ return G; }, get estado(){ return state; }, get mapa(){ return MAPA; }, get menu(){ return menu; }, get ARC(){ return ARC; }, get OP(){ return OP; }, get STATS(){ return STATS; }, KIT };
return ()=>{ guardar('jpv_stats',STATS); fim.abort(); vigia.disconnect(); largarVolume(); cancelAnimationFrame(quadro); Snd.fechar(); };
}
