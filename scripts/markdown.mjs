// Runs after `next build`: writes each guide's Markdown (from out/llms.json) next to its
// HTML as <page>.md, so the Worker can answer `Accept: text/markdown` (see worker/index.ts).
// API reference pages are left out: their Markdown is only a summary, so agents get the HTML.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const OUT = new URL('../out/', import.meta.url);
const pages = JSON.parse(readFileSync(new URL('llms.json', OUT), 'utf8'));
let n = 0;
for (const { url, markdown } of pages) {
  const path = new URL(url).pathname;
  if (path.startsWith('/api/')) continue;
  const file = new URL(path === '/' ? 'index.md' : `${path.slice(1)}.md`, OUT);
  mkdirSync(dirname(file.pathname), { recursive: true });
  writeFileSync(file, `${markdown}\n\nSource: ${url}\n`);
  n++;
}
console.log(`markdown: wrote ${n} pages`);
