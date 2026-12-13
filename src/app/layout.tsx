import type { Metadata, Viewport } from 'next';
import { Montserrat } from 'next/font/google';
import './globals.css';
import './animacoes.css';
import './jogos/jogos.css';

// Mesma família da cartela do PDF (Montserrat Black nos números e no "Bingo", Bold no "de natal").
const montserrat = Montserrat({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800', '900'],
  variable: '--font-montserrat',
});

export const metadata: Metadata = {
  title: { default: 'Bingo de Natal Zenir', template: '%s • Bingo de Natal Zenir' },
  description: 'Sorteio, acompanhamento e cartela digital do Bingo de Natal da Zenir.',
};

export const viewport: Viewport = {
  themeColor: '#e30613',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" className={`${montserrat.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">{children}</body>
    </html>
  );
}
