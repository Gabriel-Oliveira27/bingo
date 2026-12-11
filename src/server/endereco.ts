import 'server-only';
import os from 'node:os';
import { headers } from 'next/headers';

/** Adaptadores que os celulares não alcançam (máquinas virtuais, VPNs, contêineres). */
const VIRTUAL = /vEthernet|VirtualBox|VMware|WSL|Docker|Hyper-V|Radmin|Tailscale|ZeroTier|Hamachi|utun|vboxnet|docker|br-/i;
const PRIVADO = /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/;

/**
 * Endereço que os celulares usam (vai no QR code). Se a tela foi aberta por "localhost", troca pelo IP da máquina na
 * rede local, senão o celular não alcança. ENDERECO_CELULAR (ex.: 192.168.0.20:3500) força o endereço quando a
 * máquina tem mais de uma rede.
 */
export async function enderecoParaCelular(caminho: string) {
  const h = await headers();
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? 'localhost:3500';
  const proto = h.get('x-forwarded-proto') ?? 'http';
  const fixo = process.env.ENDERECO_CELULAR?.trim();
  if (fixo) return `${/^https?:\/\//.test(fixo) ? fixo : `${proto}://${fixo}`}${caminho}`;
  const [nome, porta = '3500'] = host.split(':');
  if (nome !== 'localhost' && nome !== '127.0.0.1') return `${proto}://${host}${caminho}`;

  const candidatos = Object.entries(os.networkInterfaces()).flatMap(([nomeRede, lista]) =>
    (lista ?? [])
      .filter((i) => i.family === 'IPv4' && !i.internal && PRIVADO.test(i.address))
      .map((i) => ({ nomeRede, ip: i.address })),
  );
  // Prefere Wi-Fi e cabo de verdade; adaptador virtual só se não houver outro.
  const ip = (candidatos.find((c) => !VIRTUAL.test(c.nomeRede)) ?? candidatos[0])?.ip;
  return `${proto}://${ip ?? nome}:${porta}${caminho}`;
}
