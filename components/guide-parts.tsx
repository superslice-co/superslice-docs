import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowRight, Calculator, FileUp, Gauge, KeyRound, Layers, ReceiptText, ShieldCheck, Store, Webhook, type LucideIcon } from 'lucide-react';
import { DitherField, type Blob } from './dither-field';

/** "By the end of this page…": what the reader will have built, before the steps start. */
export function Outcome({ children }: { children: ReactNode }) {
  return (
    <aside className="outcome">
      <p className="outcome-label">By the end of this page</p>
      {children}
    </aside>
  );
}

/** Numbered steps: every h3 inside is a step, counted in the margin. */
export function Steps({ children }: { children: ReactNode }) {
  return <div className="steps">{children}</div>;
}

// Card art: dithered teal shapes on ink, one silhouette per card so a row of them doesn't repeat.
const ART: Record<string, Blob[]> = {
  peak: [{ x: 0.5, y: 1.05, r: 0.32, strength: 0.9 }, { x: 0.15, y: 1.1, r: 0.14, strength: 0.4 }, { x: 0.85, y: 1.1, r: 0.14, strength: 0.4 }],
  ridge: [{ x: 0.1, y: 1, r: 0.16, strength: 0.6 }, { x: 0.35, y: 1, r: 0.2, strength: 0.75 }, { x: 0.65, y: 1, r: 0.18, strength: 0.65 }, { x: 0.92, y: 1, r: 0.15, strength: 0.55 }],
  corner: [{ x: 1, y: 0, r: 0.35, strength: 0.85 }, { x: 0, y: 1, r: 0.2, strength: 0.5 }],
  orbit: [{ x: 0.2, y: 0.2, r: 0.18, strength: 0.6 }, { x: 0.8, y: 0.8, r: 0.24, strength: 0.75 }, { x: 0.85, y: 0.15, r: 0.1, strength: 0.4 }],
};
const ICONS: Record<string, LucideIcon> = { upload: FileUp, store: Store, price: ReceiptText, layers: Layers, callback: Webhook, key: KeyRound, shield: ShieldCheck, gauge: Gauge, calc: Calculator };

export function Cards({ children }: { children: ReactNode }) {
  return <div className="cards">{children}</div>;
}

export function Card({ title, href, icon = 'layers', art = 'peak', children }: { title: string; href: string; icon?: string; art?: string; children: ReactNode }) {
  const Icon = ICONS[icon] ?? Layers;
  return (
    <Link href={href} className="card">
      <span className="card-art">
        <DitherField blobs={ART[art] ?? ART.peak} color="#97d9c2" />
        <span className="card-icon"><Icon size={22} aria-hidden="true" /></span>
      </span>
      <span className="card-body">
        <span className="tile-title">{title}<ArrowRight size={14} aria-hidden="true" /></span>
        <span className="tile-text">{children}</span>
      </span>
    </Link>
  );
}

/** A narrated Shopify tutorial from the superslice-media R2 bucket. Captions are in the picture; the poster is its title card, so nothing loads until play. */
const MEDIA = 'https://media.superslice.co/shopify';
// The day the tutorials were published. A re-render keeps the date: the video is the same lesson.
const PUBLISHED = '2026-12-07';
const videoObject = (name: string, title: string) => ({
  '@context': 'https://schema.org',
  '@type': 'VideoObject',
  name: title,
  description: `${title}: a narrated walkthrough of the Superslice app for Shopify.`,
  thumbnailUrl: `${MEDIA}/${name}.webp`,
  contentUrl: `${MEDIA}/${name}.mp4`,
  uploadDate: PUBLISHED,
});
export function Video({ name, title }: { name: string; title: string }) {
  return (
    <>
    {/* The poster is the largest thing in view on a guide page: React hoists this to <head> so it loads before the scripts. */}
    <link rel="preload" as="image" href={`${MEDIA}/${name}.webp`} fetchPriority="high" />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(videoObject(name, title)) }} />
    <video className="tutorial-video" controls preload="none" playsInline poster={`${MEDIA}/${name}.webp`} aria-label={title}>
      <source src={`${MEDIA}/${name}.mp4`} type="video/mp4" />
    </video>
    </>
  );
}

/** Links to read next, as a bordered list at the end of a guide. */
export function Related({ links }: { links: [title: string, href: string, note: string][] }) {
  return (
    <ul className="related">
      {links.map(([title, href, note]) => (
        <li key={href}>
          <Link href={href}><span className="tile-title">{title}</span><span className="tile-text">{note}</span><ArrowRight size={16} aria-hidden="true" /></Link>
        </li>
      ))}
    </ul>
  );
}
