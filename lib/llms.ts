import { llms } from 'fumadocs-core/source';
import { source } from './source';

// API pages are rendered from openapi.json at build time, so their Markdown is just the heading and summary.
export const llmsOutput = llms(source, {
  section: () => false,
  renderUrl: (item) => item.url,
  renderPage: async (page) => {
    const body = page.data._openapi ? '' : await page.data.getText('processed');
    return `# ${page.data.title}\n\n${page.data.description ? `${page.data.description}\n\n` : ''}${body}`.trim();
  },
});
