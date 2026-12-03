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

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (url.pathname === '/api/feedback') return feedback(req, env);
    const code = ERROR_CODE.exec(url.pathname)?.[1];
    if (code) return Response.redirect(`${url.origin}/errors#${code}`, 301);
    return env.ASSETS.fetch(req);
  },
};
