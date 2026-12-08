import { llms } from 'fumadocs-core/source';
import type { Node } from 'fumadocs-core/page-tree';
import { liveMarkdown } from './snapshot';
import { source } from './source';

const SITE = 'https://docs.superslice.co';
// Agents fetch these files on their own, so every link must work without the page they came from.
const absolute = (md: string) => md.replace(/\]\(\//g, `](${SITE}/`);
// <Card title="…" href="…" …>text</Card>, on one line or with the text on the next, becomes a Markdown list link.
const MDX_CARD = /^[ \t]*<Card title="([^"]+)" href="([^"]+)"[^>]*>[ \t]*\n?([^\n]*?)(?:<\/Card>)?[ \t]*$/gm;

// The API reference pages are rendered from openapi.json, so their Markdown is only the heading and summary.
// They appear in llms.txt and stay out of llms-full.txt.
export const llmsOutput = llms(source, {
  section: () => false,
  renderUrl: (item) => SITE + item.url,
  renderPage: async (page) => {
    const body = page.url.startsWith('/api/') ? '' : liveMarkdown(await page.data.getText('processed')).replace(/^\s*<\/?[A-Z]\w*\s*\/?>\s*$/gm, '').replace(MDX_CARD, '- [$1]($2): $3').replace(/ \[#[\w-]+\]$/gm, '');
    return absolute(`# ${page.data.title}\n\n${page.data.description ? `${page.data.description}\n\n` : ''}${body}`).trim();
  },
});

const urls = (nodes: Node[]): string[] =>
  nodes.flatMap((n) => (n.type === 'page' ? [n.url] : n.type === 'folder' ? urls(n.children) : []));

/** Every guide as Markdown, in sidebar order. */
export async function fullText(): Promise<string> {
  const pages = urls(source.getPageTree().children)
    .map((url) => source.getPage(url === '/' ? [] : url.slice(1).split('/')))
    .filter((p) => p && !p.url.startsWith('/api/'));
  return (await Promise.all(pages.map((p) => llmsOutput.page(p!)))).join('\n\n');
}

/** Every page with its Markdown, for tools that search the docs or read one page (the Superslice MCP server). */
export async function pagesJson() {
  const pages = urls(source.getPageTree().children)
    .map((url) => source.getPage(url === '/' ? [] : url.slice(1).split('/')))
    .filter((p) => p !== undefined);
  return Promise.all(pages.map(async (p) => ({
    url: SITE + p.url,
    title: p.data.title,
    description: p.data.description ?? '',
    markdown: await llmsOutput.page(p),
  })));
}
