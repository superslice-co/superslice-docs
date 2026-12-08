import Link from 'next/link';
import type { ComponentProps } from 'react';
import type { MDXComponents } from 'mdx/types';
import { CallbackDelivery } from '@/components/diagrams/callback-delivery';
import { PresetFallback } from '@/components/diagrams/preset-fallback';
import { QuickstartFlow } from '@/components/diagrams/quickstart-flow';
import { SliceStatus } from '@/components/diagrams/slice-status';
import { ApiOperation } from '@/components/api-operation';
import { AgentPrompt, Hero, MoreResources, StartBuilding } from '@/components/home';
import { LangTabs } from '@/components/lang-tabs';
import { Pre } from '@/components/page-parts';
import { WhatsNew } from '@/components/whats-new';
import { EnginePicker, SupportedPrinters, SupportedVersions } from '@/components/live-client';
import { SNAPSHOT } from '@/lib/snapshot';
import { Card, Cards, Outcome, Related, Steps, Video } from '@/components/guide-parts';

// Internal links stay client-side; tables scroll inside their own box on narrow screens.
function A({ href = '', ...props }: ComponentProps<'a'>) {
  return href.startsWith('/') || href.startsWith('#') ? <Link href={href} {...props} /> : <a href={href} {...props} />;
}

export function getMDXComponents(components?: MDXComponents): MDXComponents {
  return {
    a: A,
    pre: Pre,
    // Markdown images from public/ arrive as static imports ({ src, width, height }); their size keeps the page from jumping.
    img: ({ src, ...props }: Omit<ComponentProps<'img'>, 'src'> & { src?: string | { src: string; width: number; height: number } }) =>
      typeof src === 'object' ? <img {...props} src={src.src} width={src.width} height={src.height} loading="lazy" /> : <img {...props} src={src} loading="lazy" />,
    table: (props) => <div className="table-wrap"><table {...props} /></div>,
    // A cell that is only ✓ or ✕ (roles, limits) gets a colour and a spoken label.
    td: ({ children, ...props }) =>
      children === '✓' ? <td {...props} className="cell-yes"><span aria-label="Yes">✓</span></td>
        : children === '✕' ? <td {...props} className="cell-no"><span aria-label="No">✕</span></td>
        : <td {...props}>{children}</td>,
    AgentPrompt,
    ApiOperation,
    CallbackDelivery,
    // Live catalogue: rendered from the build-time snapshot, refreshed from the API in the browser.
    EnginePicker: () => <EnginePicker engines={SNAPSHOT.engines} printers={SNAPSHOT.printers} />,
    SupportedPrinters: ({ slicer }: { slicer: string }) => <SupportedPrinters slicer={slicer} engines={SNAPSHOT.engines} printers={SNAPSHOT.printers} />,
    SupportedVersions: () => <SupportedVersions engines={SNAPSHOT.engines} />,
    Hero,
    LangTabs,
    MoreResources,
    PresetFallback,
    QuickstartFlow,
    SliceStatus,
    StartBuilding,
    WhatsNew,
    Card,
    Cards,
    Outcome,
    Related,
    Steps,
    Video,
    ...components,
  };
}
