// Serves the static export in out/. The API's error `type` URLs are
// docs.superslice.co/errors/<code>; the codes live as anchors on /errors.
// POST /api/feedback stores a "Was this page helpful?" vote in D1.
// The one D1 call this Worker makes, so it needs no workers-types dependency.
type D1Database = { prepare(sql: string): { bind(...values: unknown[]): { run(): Promise<unknown> } } };

interface Env {
  ASSETS: { fetch(req: Request): Promise<Response> };
  FEEDBACK: D1Database;
}

const ERROR_CODE = /^\/errors\/([a-z_]+)\/?$/;

// Pages merged into others on 8 Dec 2026. The Shopify app and old emails still link the old paths.
const MOVED: Record<string, string> = {
  '/shopify/new-order': '/shopify/orders#new-order',
  '/shopify/get-the-file': '/shopify/orders#get-the-file',
  '/shopify/print': '/shopify/orders#print',
  '/shopify/ship': '/shopify/orders#ship',
  '/shopify/billing': '/shopify/plan',
  '/shopify/help': '/shopify/troubleshooting#help',
};

async function feedback(req: Request, env: Env): Promise<Response> {
  if (req.method !== 'POST') return new Response(null, { status: 405, headers: { Allow: 'POST' } });
  if (new URL(req.url).origin !== req.headers.get('Origin')) return new Response(null, { status: 403 });
  let body: unknown;
  try { body = await req.json(); } catch { return new Response(null, { status: 400 }); }
  const { page, score, comment } = (body ?? {}) as Record<string, unknown>;
  if (typeof page !== 'string' || !/^\/[\w\-/]{0,200}$/.test(page)) return new Response(null, { status: 400 });
  if (typeof score !== 'number' || !Number.isInteger(score) || score < 1 || score > 4) return new Response(null, { status: 400 });
  if (comment !== undefined && (typeof comment !== 'string' || comment.length > 2000)) return new Response(null, { status: 400 });
  await env.FEEDBACK.prepare('INSERT INTO feedback (page, score, comment) VALUES (?, ?, ?)')
    .bind(page, score, (comment as string | undefined)?.trim() || null)
    .run();
  return new Response(null, { status: 204 });
}

// AI agents that send `Accept: text/markdown` get a guide as Markdown (written by
// scripts/markdown.mjs); browsers and API reference pages get HTML. `Vary: Accept` keeps caches apart.
async function page(req: Request, env: Env, url: URL): Promise<Response> {
  const wantsMarkdown = (req.method === 'GET' || req.method === 'HEAD') && /\btext\/markdown\b/i.test(req.headers.get('Accept') ?? '');
  if (wantsMarkdown && !url.pathname.startsWith('/api/')) {
    const path = url.pathname.replace(/\/$/, '');
    const md = await env.ASSETS.fetch(new Request(new URL(path ? `${path}.md` : '/index.md', url), req));
    if (md.ok) {
      const out = new Response(md.body, md);
      out.headers.set('Content-Type', 'text/markdown; charset=utf-8');
      out.headers.append('Vary', 'Accept');
      return out;
    }
  }
  const res = await env.ASSETS.fetch(req);
  if (!res.headers.get('Content-Type')?.startsWith('text/html')) return res;
  const out = new Response(res.body, res);
  out.headers.append('Vary', 'Accept');
  return out;
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (url.pathname === '/api/feedback') return feedback(req, env);
    const code = ERROR_CODE.exec(url.pathname)?.[1];
    if (code) return Response.redirect(`${url.origin}/errors#${code}`, 301);
    const moved = MOVED[url.pathname.replace(/\/$/, '')];
    if (moved) return Response.redirect(`${url.origin}${moved}`, 301);
    return page(req, env, url);
  },
};
