// Mostra, ao ligar o modo off-line, por onde abrir o bingo neste computador e nos celulares.
import os from 'node:os';

const porta = process.argv[2] ?? '3500';
const VIRTUAL = /vEthernet|VirtualBox|VMware|WSL|Docker|Hyper-V|Radmin|Tailscale|ZeroTier|Hamachi|utun|vboxnet|docker|br-|virbr/i;
const PRIVADO = /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/;
const redes = Object.entries(os.networkInterfaces()).flatMap(([nome, lista]) =>
  (lista ?? []).filter((i) => i.family === 'IPv4' && !i.internal && PRIVADO.test(i.address)).map((i) => ({ nome, ip: i.address })),
);
const reais = redes.filter((r) => !VIRTUAL.test(r.nome));

console.log(`  Neste computador:  http://localhost:${porta}`);
if (reais.length === 0)
  console.log(`
  Nenhuma rede encontrada: os celulares ainda não alcançam este computador.
  Ligue o roteador do celular, conecte este computador no Wi-Fi dele e recarregue a tela das cartelas.`);
else {
  for (const r of reais) console.log(`  Nos celulares:     http://${r.ip}:${porta}   (rede ${r.nome})`);
  console.log(`
  Os celulares precisam estar na MESMA rede Wi-Fi. O QR code da tela das cartelas já usa esse endereço.
  Peça para desligarem os dados móveis: alguns celulares largam o Wi-Fi sem internet.`);
  if (reais.length > 1)
    console.log(`  Há mais de uma rede. Se o QR code usar a errada: ENDERECO_CELULAR=${reais[1].ip}:${porta} bash offline/iniciar.sh`);
}
console.log('\n  Deixe esta janela aberta. Ctrl+C desliga.\n');
