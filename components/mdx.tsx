import defaultMdxComponents from 'fumadocs-ui/mdx';
import type { MDXComponents } from 'mdx/types';
import { CallbackDelivery } from '@/components/diagrams/callback-delivery';
import { PresetFallback } from '@/components/diagrams/preset-fallback';
import { QuickstartFlow } from '@/components/diagrams/quickstart-flow';
import { SliceStatus } from '@/components/diagrams/slice-status';
import { PrintBand } from '@/components/print-band';

export function getMDXComponents(components?: MDXComponents): MDXComponents {
  return { ...defaultMdxComponents, CallbackDelivery, PresetFallback, PrintBand, QuickstartFlow, SliceStatus, ...components };
}
