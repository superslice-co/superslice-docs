import type { ReactNode } from 'react';

type Props = { title: string; viewBox: string; children: ReactNode; caption: ReactNode };

export const TEAL = '#97D9C2';
export const INK = '#121314';

/** Shared shell: figure, labelled SVG, one-line caption. Strokes use currentColor so dark mode works. */
export function Frame({ title, viewBox, children, caption }: Props) {
  const id = `dg-${title.replace(/\W+/g, '-').toLowerCase()}`;
  return (
    <figure className="dg not-prose my-8">
      <svg
        viewBox={viewBox}
        role="img"
        aria-labelledby={id}
        className="block h-auto w-full max-w-[460px]"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinecap="square"
        fontFamily="var(--font-mono, ui-monospace, monospace)"
        fontSize={13}
      >
        <title id={id}>{title}</title>
        <defs>
          <marker id={`${id}-a`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="8" markerHeight="8" orient="auto">
            <path d="M1 1 L9 5 L1 9" fill="none" stroke="currentColor" strokeWidth={1.5} />
          </marker>
        </defs>
        {children}
      </svg>
      <figcaption className="mt-3 max-w-[460px] text-sm text-fd-muted-foreground">{caption}</figcaption>
    </figure>
  );
}

/** Arrow marker url for a Frame title. */
export const arrow = (title: string) => `url(#dg-${title.replace(/\W+/g, '-').toLowerCase()}-a)`;

/** Text with no stroke, filled with the current colour. */
export function T({ x, y, children, anchor = 'start', ink }: { x: number; y: number; children: ReactNode; anchor?: 'start' | 'middle' | 'end'; ink?: boolean }) {
  return (
    <text x={x} y={y} textAnchor={anchor} fill={ink ? INK : 'currentColor'} stroke="none">
      {children}
    </text>
  );
}
