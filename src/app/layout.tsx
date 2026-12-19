import type { Metadata, Viewport } from 'next';
import { Montserrat } from 'next/font/google';
import { Suspense } from 'react';
import { BarraNavegacao } from '@/components/barra-navegacao';
import { NomesDosJogos } from '@/components/nomes-dos-jogos';
import { NOME_SITE } from '@/domain/site';
import { ajustesDoSite } from '@/server/site';
import './globals.css';
import './animacoes.css';
import './jogos/jogos.css';
import './sala/sala.css';

// Mesma família da cartela do PDF (Montserrat Black nos números e no "Bingo", Bold no "de natal").
const montserrat = Montserrat({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800', '900'],
  variable: '--font-montserrat',
});

export const metadata: Metadata = {
  title: { default: NOME_SITE, template: `%s • ${NOME_SITE}` },
  description: 'Bingo com telão e cartela no celular, e jogos para passar o tempo.',
};

export const viewport: Viewport = {
  themeColor: '#312783',
  width: 'device-width',
  initialScale: 1,
};

// O clima do site vem do banco: nenhuma página pode ficar pronta desde a montagem, nem a de "não encontrada".
export const dynamic = 'force-dynamic';

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const { tema, nomes } = await ajustesDoSite();
  return (
    <html lang="pt-BR" data-tema={tema} className={`${montserrat.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        {/* A faixa do alto nas trocas de tela; lê o endereço, então fica num Suspense próprio. */}
        <Suspense fallback={null}>
          <BarraNavegacao />
        </Suspense>
        <NomesDosJogos nomes={nomes}>{children}</NomesDosJogos>
      </body>
    </html>
  );
}
