import './global.css';
import { RootProvider } from 'fumadocs-ui/provider/next';
import { Host_Grotesk } from 'next/font/google';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';

const host = Host_Grotesk({ subsets: ['latin'], variable: '--font-host' });

export const metadata: Metadata = {
  metadataBase: new URL('https://docs.superslice.co'),
  title: { default: 'Superslice docs', template: '%s · Superslice docs' },
  description: 'Slice 3D models with the real desktop slicer engines over an API.',
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={host.variable} suppressHydrationWarning>
      <body className="flex min-h-screen flex-col">
        <RootProvider search={{ options: { type: "static" } }}>{children}</RootProvider>
      </body>
    </html>
  );
}
