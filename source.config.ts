import { defineConfig, defineDocs } from 'fumadocs-mdx/config';

export const docs = defineDocs({
  dir: 'content/docs',
  docs: { postprocess: { includeProcessedMarkdown: true } },
});

// Code always sits on ink, so one dark theme; the language goes on <pre> for the block's label.
export default defineConfig({
  mdxOptions: {
    rehypeCodeOptions: {
      themes: { light: 'github-dark', dark: 'github-dark' },
      transformers: [{ pre(node) { node.properties['data-language'] = this.options.lang; } }],
    },
  },
});
