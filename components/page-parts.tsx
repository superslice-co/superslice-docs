'use client';
import { useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { AlignLeft, Check, Copy } from 'lucide-react';
import { AnchorProvider, TOCItem, type TOCItemType } from 'fumadocs-core/toc';

function useCopied(): [boolean, (text: string) => void] {
  const [copied, setCopied] = useState(false);
  return [copied, (text) => {
    void navigator.clipboard.writeText(text).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); });
  }];
}

export function Toc({ items }: { items: TOCItemType[] }) {
  if (!items.length) return null;
  return (
    <AnchorProvider toc={items} single>
      <nav className="toc" aria-label="On this page">
        <p className="toc-label"><AlignLeft size={14} aria-hidden="true" />On this page</p>
        {items.map((it) => (
          <TOCItem key={it.url} href={it.url} className="toc-item" style={{ paddingLeft: 12 + (it.depth - 2) * 12 }}>{it.title}</TOCItem>
        ))}
      </nav>
    </AnchorProvider>
  );
}

/** The page as Markdown, for pasting into a coding agent. */
export function CopyPage({ markdown }: { markdown: string }) {
  const [copied, copy] = useCopied();
  return (
    <button className="tool-btn" onClick={() => copy(markdown)}>
      {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
      {copied ? 'Copied' : 'Copy page'}
    </button>
  );
}

export function CopyButton({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [copied, copy] = useCopied();
  return (
    <button className="icon-btn" onClick={() => copy(text)} aria-label={copied ? 'Copied' : label} title={label}>
      {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
    </button>
  );
}

/** MDX code block: a mono label and copy button above the highlighted code. */
export function Pre({ title, icon: _icon, children, ...props }: ComponentProps<'pre'> & { title?: string; icon?: ReactNode }) {
  const ref = useRef<HTMLPreElement>(null);
  const [copied, copy] = useCopied();
  const lang = (props as Record<string, unknown>)['data-language'];
  return (
    <figure className="code">
      <figcaption className="code-head">
        <span>{title ?? (typeof lang === 'string' ? lang : 'code')}</span>
        <button className="icon-btn" onClick={() => copy(ref.current?.textContent ?? '')} aria-label={copied ? 'Copied' : 'Copy code'} title="Copy code">
          {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
        </button>
      </figcaption>
      <pre ref={ref} {...props}>{children}</pre>
    </figure>
  );
}
