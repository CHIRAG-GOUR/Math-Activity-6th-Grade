import type { Metadata, Viewport } from 'next';
import { Outfit, Rajdhani, Orbitron, Cinzel } from 'next/font/google';
import './globals.css';
import '../game/carnival-of-chance/carnival-comic.css';
import '../game/equation-mission-control/mission-control.css';

// Self-hosted at build time: no runtime Google Fonts request, no fallback-font swap on slow networks.
const outfit = Outfit({ subsets: ['latin'], weight: ['600', '700', '800', '900'], variable: '--font-display' });
const rajdhani = Rajdhani({ subsets: ['latin'], weight: ['600', '700'], variable: '--font-game' });
const orbitron = Orbitron({ subsets: ['latin'], weight: ['700', '900'], variable: '--font-digital' });
const cinzel = Cinzel({ subsets: ['latin'], weight: ['700', '900'], variable: '--font-bank' });

export const metadata: Metadata = {
  title: 'Math Vault | Interactive Classroom Math Heist',
  description: 'A thrilling two-team competitive mathematics classroom game for large touchscreens.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: '#357fca',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${outfit.variable} ${rajdhani.variable} ${orbitron.variable} ${cinzel.variable}`}>
      <body className="bg-[#eaf0f6] text-slate-900 overflow-hidden select-none font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
