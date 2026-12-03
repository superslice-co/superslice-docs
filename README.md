<p align="center">
  <a href="https://docs.superslice.co"><img src=".github/banner.png" alt="Superslice docs" width="100%"></a>
</p>

<p align="center">
  <a href="https://docs.superslice.co">Docs</a> ·
  <a href="https://docs.superslice.co/api/post-slices">API reference</a> ·
  <a href="https://app.superslice.co/keys">Get an API key</a> ·
  <a href="https://status.superslice.co">Status</a>
</p>

# Superslice docs

The source of [docs.superslice.co](https://docs.superslice.co): guides, the API reference and the error catalogue for the Superslice API.

Found a mistake or something unclear? Open an issue, or a pull request against the page under `content/docs`.

## Run it locally

Needs Node 20 or newer.

```bash
npm install
npm run dev        # http://localhost:3000
```

## Where things are

| Path | What it holds |
| --- | --- |
| `content/docs/*.mdx` | The guides. Sidebar order is in `content/docs/meta.json`. |
| `content/docs/sdks/` | One page per SDK, taken from that SDK's README. Change both together. |
| `content/docs/api/` | The API reference, generated from `openapi.json`. Don't edit it by hand. |
| `openapi.json` | The API's OpenAPI document, copied from `api.superslice.co`. |
| `worker/` | The Cloudflare Worker that serves the site, redirects `/errors/<code>` to its anchor and stores page feedback. |
| `migrations/` | D1 schema for the page feedback votes. |

## Update the API reference

```bash
npm run sync:openapi   # fetch the live openapi.json and regenerate content/docs/api
```

## Build and deploy

`npm run build` writes a static export to `out/`. `npm run preview` serves it through the Worker on your machine, and `npm run deploy` publishes it with Wrangler.
