import os from 'node:os';
import type { NextConfig } from 'next';

// Em desenvolvimento, libera os IPs desta máquina na rede local para os celulares abrirem a cartela.
const ipsLocais = Object.values(os.networkInterfaces())
  .flat()
  .filter((i) => i && i.family === 'IPv4' && !i.internal)
  .map((i) => i!.address);

const nextConfig: NextConfig = {
  // O modo off-line monta em outra pasta (offline/comum.sh), para não atropelar o .next de quem está desenvolvendo.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  allowedDevOrigins: ipsLocais,
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          // Ninguém embute as telas do bingo num iframe (clique falso no "Sortear bola").
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'same-origin' },
        ],
      },
    ];
  },
};

export default nextConfig;
