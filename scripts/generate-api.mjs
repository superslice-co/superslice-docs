// Regenerates content/docs/api from openapi.json. One page per operation,
// titled "METHOD /path" so the sidebar stays short; the spec's summary becomes the description.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { generateFiles } from 'fumadocs-openapi';
import { createOpenAPI } from 'fumadocs-openapi/server';

const out = './content/docs/api';
const openapi = createOpenAPI({ input: ['./openapi.json'] });
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const spec = JSON.parse(readFileSync('./openapi.json', 'utf8'));
const pages = [];
await generateFiles({
  input: openapi,
  output: out,
  per: 'operation',
  groupBy: 'none',
  name: (o) => `${o.item.method}-${o.item.path.replace(/^\/v1\//, '').replace(/[{}]/g, '').replaceAll('/', '-')}`,
  beforeWrite(files) {
    for (const f of files) {
      const op = /operations=\{\[\{"path":"([^"]+)","method":"([a-z]+)"\}\]\}/.exec(f.content);
      if (!op) continue;
      const summary = spec.paths[op[1]][op[2]].summary ?? '';
      f.content = f.content.replace(/^title:[\s\S]*?(?=^full:)/m, `title: ${op[2].toUpperCase()} ${op[1]}\ndescription: ${JSON.stringify(summary)}\n`);
      pages.push(f.path.replace(/\.mdx$/, ''));
    }
  },
});
writeFileSync(`${out}/meta.json`, JSON.stringify({ title: 'API reference', pages }, null, 2) + '\n');
