'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Activity, BookOpen, ChevronDown, ChevronRight, FileSliders, Layers, LifeBuoy, ReceiptText, ScrollText, Terminal, Webhook, Zap, type LucideIcon } from 'lucide-react';
import { CopyButton } from './page-parts';
import { DitherField, type Blob } from './dither-field';

const SETTINGS = {
  model: { source_url: 'https://example.com/bracket.stl' },
  slicer: 'bambu-studio',
  printer: 'Bambu Lab A1 0.4 nozzle',
  process: '0.20mm Standard @BBL A1',
  filament: 'Bambu PLA Basic @BBL A1',
};
const json = (indent: string) => JSON.stringify(SETTINGS, null, 2).replace(/\n/g, `\n${indent}`);

const SAMPLES: { id: string; label: string; code: string }[] = [
  {
    id: 'curl',
    label: 'curl',
    code: `curl https://api.superslice.co/v1/slices \\
  -H "Authorization: Bearer $SUPERSLICE_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '${json('  ')}'`,
  },
  {
    id: 'js',
    label: 'JavaScript',
    code: `const res = await fetch('https://api.superslice.co/v1/slices', {
  method: 'POST',
  headers: {
    Authorization: \`Bearer \${process.env.SUPERSLICE_API_KEY}\`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify(${json('  ')}),
});`,
  },
  {
    id: 'python',
    label: 'Python',
    code: `import os, requests

res = requests.post(
    "https://api.superslice.co/v1/slices",
    headers={"Authorization": f"Bearer {os.environ['SUPERSLICE_API_KEY']}"},
    json=${json('    ')},
)`,
  },
];

// Halftone in two opposite corners, clear of the headline, buttons and code.
const HERO_FIELD: Blob[] = [
  { x: 0, y: 1.1, r: 0.12, strength: 0.6 },
  { x: 0.2, y: 1.16, r: 0.09, strength: 0.45 },
  { x: 1.02, y: -0.12, r: 0.13, strength: 0.55 },
  { x: 0.86, y: -0.16, r: 0.08, strength: 0.4 },
];

export function Hero() {
  const [tab, setTab] = useState(SAMPLES[0].id);
  const sample = SAMPLES.find((s) => s.id === tab) ?? SAMPLES[0];
  return (
    <section className="hero">
      <DitherField blobs={HERO_FIELD} color="#5fae93" className="hero-dither" />
      <div className="hero-copy">
        <h1>Build with the Superslice API</h1>
        <p>Send a model and get print time, filament use and a price from the real Bambu Studio, PrusaSlicer, Creality Print or ElegooSlicer engine.</p>
        <div className="hero-actions">
          <Link href="/quickstart" className="btn">Get started</Link>
          <a href="https://app.superslice.co/keys" className="hero-link">Create API key</a>
        </div>
      </div>
      <div className="hero-code">
        <div className="segmented" role="tablist" aria-label="Language">
          {SAMPLES.map((s) => (
            <button key={s.id} role="tab" aria-selected={s.id === tab} aria-pressed={s.id === tab} onClick={() => setTab(s.id)}>{s.label}</button>
          ))}
        </div>
        <div className="window">
          <p className="window-title"><span>terminal</span><CopyButton text={sample.code} label="Copy code" /></p>
          <pre><code>{sample.code}</code></pre>
        </div>
      </div>
    </section>
  );
}

const PROMPT = `Add the Superslice API to this project. Read https://docs.superslice.co/llms-full.txt first and follow it.

1. Read the API key from the SUPERSLICE_API_KEY environment variable. Never hardcode it or commit it.
2. Pick the slicer, printer, process and filament from GET /v1/engines and its catalogue endpoints, not from memory.
3. Create a slice with POST /v1/slices. Send an Idempotency-Key so a retry never slices twice.
4. Take the result from the callback_url, or poll GET /v1/slices/{id} until status is succeeded or failed.
5. Handle every error code on https://docs.superslice.co/errors, and on 429 wait for Retry-After before retrying.
6. Show me the first successful result: print_time_s and filament_g.`;

const INSTALLS = [
  { label: 'Claude Code', code: '/plugin marketplace add superslice-co/superslice-skills\n/plugin install superslice@superslice' },
  { label: 'Codex, Cursor and others', code: 'npx skills add superslice-co/superslice-skills' },
];

export function AgentPrompt() {
  const [open, setOpen] = useState(false);
  return (
    <section className="home-section">
      <h2>Set up your coding agent</h2>
      <p className="section-lede">Install the Superslice skill in Claude Code, Codex, Cursor or any agent that reads skills. It learns the API and builds the first slice with you. <Link href="/coding-agents">How it works</Link></p>
      <div className="installs">
        {INSTALLS.map(({ label, code }) => (
          <div key={label} className="prompt" data-open>
            <div className="prompt-head">
              <span><Terminal size={14} aria-hidden="true" />{label}</span>
              <CopyButton text={code} label="Copy command" />
            </div>
            <pre className="prompt-body">{code}</pre>
          </div>
        ))}
      </div>
      <p className="section-lede">Agent without skills? Give it this prompt instead.</p>
      <div className="prompt" data-open={open || undefined}>
        <div className="prompt-head">
          <span><ScrollText size={14} aria-hidden="true" />Agent prompt</span>
          <CopyButton text={PROMPT} label="Copy prompt" />
        </div>
        <pre className="prompt-body">{PROMPT}</pre>
        <button className="prompt-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
          <ChevronDown size={14} aria-hidden="true" />{open ? 'Show less' : 'Show full prompt'}
        </button>
      </div>
    </section>
  );
}

type Tile = { title: string; text: string; href: string; icon: LucideIcon };

const START: Tile[] = [
  { title: 'Quickstart', text: 'Create a key and get your first slice back in three steps.', href: '/quickstart', icon: Zap },
  { title: 'Slices', text: 'Upload a model or link one, pick the settings, read the result.', href: '/slices', icon: Layers },
  { title: 'Catalogue', text: 'Every printer, process, filament and plate type each engine knows.', href: '/catalogue', icon: BookOpen },
  { title: 'Presets', text: 'Upload presets exported from your slicer and slice with their id.', href: '/presets', icon: FileSliders },
  { title: 'Pricing', text: 'Turn grams and minutes into a price with your own rules.', href: '/pricing', icon: ReceiptText },
  { title: 'Callbacks', text: 'Get the result pushed to your server when a slice finishes.', href: '/callbacks', icon: Webhook },
];

export function StartBuilding() {
  return (
    <section className="home-section">
      <h2>Start building</h2>
      <div className="tiles">
        {START.map(({ title, text, href, icon: Icon }) => (
          <Link key={href} href={href} className="tile">
            <span className="tile-icon"><Icon size={16} aria-hidden="true" /></span>
            <span className="tile-body">
              <span className="tile-title">{title}<ChevronRight size={14} aria-hidden="true" /></span>
              <span className="tile-text">{text}</span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

const MORE: Tile[] = [
  { title: 'Guides', text: 'Errors, limits, retries and callbacks', href: '/errors', icon: BookOpen },
  { title: 'Status', text: 'Check whether the API is up', href: 'https://status.superslice.co', icon: Activity },
  { title: 'Support', text: 'Ask why a slice failed or a price looks off', href: 'mailto:hello@superslice.co', icon: LifeBuoy },
];

export function MoreResources() {
  return (
    <section className="home-section">
      <h2>More resources</h2>
      <div className="resources">
        {MORE.map(({ title, text, href, icon: Icon }) => (
          <a key={href} href={href} className="resource">
            <span className="resource-icon"><Icon size={16} aria-hidden="true" /></span>
            <span className="tile-title">{title}</span>
            <span className="tile-text">{text}</span>
          </a>
        ))}
      </div>
    </section>
  );
}
