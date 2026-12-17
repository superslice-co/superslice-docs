import './global.css';
import { Geist_Mono, Host_Grotesk, VT323 } from 'next/font/google';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Analytics, CookieBanner } from '@/components/analytics';
import { THEME_SCRIPT } from '@/lib/theme';

const host = Host_Grotesk({ subsets: ['latin'], variable: '--font-host' });
const mono = Geist_Mono({ subsets: ['latin'], variable: '--font-mono' });
const pixel = VT323({ subsets: ['latin'], weight: '400', variable: '--font-pixel' });

export const metadata: Metadata = {
  metadataBase: new URL('https://docs.superslice.co'),
  title: { default: 'Superslice Docs', template: '%s · Superslice Docs' },
  description: 'Superslice docs: slice 3D models in the real desktop slicer engines over an API and get print time, filament use and a price for every customer quote.',
  openGraph: { siteName: 'Superslice Docs', images: [{ url: '/og.png', width: 1200, height: 630 }] },
  twitter: { card: 'summary_large_image', images: ['/og.png'] },
  verification: { other: { 'msvalidate.01': 'ECADDD2CFF0FED1D0F0944903E3FC9C0' } },
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${host.variable} ${mono.variable} ${pixel.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        {children}
        <CookieBanner />
        <Analytics />
      </body>
    </html>
  );
}
