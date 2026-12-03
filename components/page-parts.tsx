'use client';
import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { AlignLeft, Check, ChevronDown, Copy, ExternalLink } from 'lucide-react';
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

const ASK = (url: string) => `Read ${url} from the Superslice docs, then help me with my question about it.`;

/** The page as Markdown for a coding agent, or opened in a chat assistant that reads it. */
export function CopyPage({ markdown, url }: { markdown: string; url: string }) {
  const [copied, copy] = useCopied();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', close); };
  }, [open]);
  const page = `https://docs.superslice.co${url}`;
  const q = encodeURIComponent(ASK(page));
  return (
    <div className="copy-page" ref={ref}>
      <button className="tool-btn" onClick={() => copy(markdown)}>
        {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
        {copied ? 'Copied' : 'Copy for AI'}
      </button>
      <button className="tool-btn" aria-label="More ways to use this page" aria-expanded={open} aria-haspopup="menu" onClick={() => setOpen(!open)}>
        <ChevronDown size={14} aria-hidden="true" />
      </button>
      {open && (
        <div className="menu" role="menu">
          <button role="menuitem" className="menu-item" onClick={() => { copy(markdown); setOpen(false); }}><Copy size={14} aria-hidden="true" /><span>Copy page as Markdown</span></button>
          <a role="menuitem" className="menu-item" href={`https://claude.ai/new?q=${q}`} target="_blank" rel="noreferrer"><ExternalLink size={14} aria-hidden="true" /><span>Open in Claude</span></a>
          <a role="menuitem" className="menu-item" href={`https://chatgpt.com/?q=${q}`} target="_blank" rel="noreferrer"><ExternalLink size={14} aria-hidden="true" /><span>Open in ChatGPT</span></a>
        </div>
      )}
    </div>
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
