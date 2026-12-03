// Serves the static export in out/. The API's error `type` URLs are
// docs.superslice.co/errors/<code>; the codes live as anchors on /errors.
interface Env {
  ASSETS: { fetch(req: Request): Promise<Response> };
}

const ERROR_CODE = /^\/errors\/([a-z_]+)\/?$/;

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    const code = ERROR_CODE.exec(url.pathname)?.[1];
    if (code) return Response.redirect(`${url.origin}/errors#${code}`, 301);
    return env.ASSETS.fetch(req);
  },
};
