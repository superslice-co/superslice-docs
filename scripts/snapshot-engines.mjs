// Saves the public engine catalogue to data/engines.json: every release (retired included) and the printers of each
// slicer's newest release. Pages render it without JavaScript, and it feeds search and llms.txt; the browser refreshes
// from the API on load. If the API can't be reached, the committed file stays and the build goes on.
import { readFileSync, writeFileSync } from 'node:fs';

const api = process.env.NEXT_PUBLIC_SUPERSLICE_API || 'https://api.superslice.co';
const file = new URL('../data/engines.json', import.meta.url);

async function get(path) {
  const res = await fetch(api + path, { signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`GET ${path} answered ${res.status}`);
  return (await res.json()).data;
}

try {
  const engines = await get('/v1/engines?status=all');
  const newest = [...new Set(engines.map((e) => e.slicer))].map((s) => engines.find((e) => e.slicer === s && e.status !== 'retired')).filter(Boolean);
  const printers = Object.fromEntries(await Promise.all(newest.map(async (e) => [e.id, await get(`/v1/engines/${encodeURIComponent(e.id)}/printers`)])));
  const data = { engines, printers };
  const old = JSON.parse(readFileSync(file, 'utf8'));
  if (JSON.stringify({ engines: old.engines, printers: old.printers }) === JSON.stringify(data)) {
    console.log(`engine snapshot: unchanged (${api})`);
  } else {
    writeFileSync(file, JSON.stringify({ taken_at: new Date().toISOString(), ...data }, null, 2) + '\n');
    console.log(`engine snapshot: ${engines.length} releases, ${Object.values(printers).flat().length} printers from ${api}`);
  }
} catch (err) {
  console.warn(`engine snapshot: kept the committed data/engines.json, ${api} could not be read (${err.message})`);
}
