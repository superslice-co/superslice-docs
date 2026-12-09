// The public engine catalogue: shapes from GET /v1/engines and /v1/engines/{release}/..., and what pages derive from it.
// Safe for the browser. The build-time snapshot lives in lib/snapshot.ts so it never ships in every page's bundle.

export const API = (process.env.NEXT_PUBLIC_SUPERSLICE_API || 'https://api.superslice.co').replace(/\/$/, '');

export type Status = 'active' | 'deprecated' | 'retired';
export type Engine = {
  id: string;
  slicer: string;
  version: string;
  profiles: string;
  status: Status;
  supports: { types: string[] };
  released_at: string | null;
  app_released_at: string | null;
  retires_at: string | null;
  notes: string | null;
};
export type Printer = {
  name: string;
  /** The brand folder the preset ships in, such as BBL or Voron. Missing from snapshots taken before the API had it. */
  vendor?: string;
  printer_model: string | null;
  plate_types: string[] | null;
  default_process: string | null;
  default_filament: string | null;
  unsupported: string | null;
};
export type Preset = { name: string; vendor: string };
/** Releases by id → printers. The snapshot holds each slicer's newest release only. */
export type PrinterMap = Record<string, Printer[]>;

export const SLICER_NAMES: Record<string, string> = {
  'bambu-studio': 'Bambu Studio',
  'creality-print': 'Creality Print',
  'elegoo-slicer': 'ElegooSlicer',
  'orca-slicer': 'OrcaSlicer',
  'prusa-slicer': 'PrusaSlicer',
};
export const slicerName = (s: string) => SLICER_NAMES[s] ?? s;

/** The vendor's own release notes for one slicer version, on GitHub. */
export function releaseNotesUrl(slicer: string, version: string): string | null {
  if (slicer === 'bambu-studio') return `https://github.com/bambulab/BambuStudio/releases/tag/v${version}`;
  if (slicer === 'creality-print') return `https://github.com/CrealityOfficial/CrealityPrint/releases/tag/v${version.split('.').slice(0, 3).join('.')}`;
  if (slicer === 'elegoo-slicer') return `https://github.com/elegooofficial/ElegooSlicer/releases/tag/v${version}`;
  if (slicer === 'orca-slicer') return `https://github.com/OrcaSlicer/OrcaSlicer/releases/tag/v${version}`;
  if (slicer === 'prusa-slicer') return `https://github.com/prusa3d/PrusaSlicer/releases/tag/version_${version}`;
  return null;
}

export async function get<T>(path: string): Promise<T> {
  const res = await fetch(API + path);
  if (!res.ok) throw new Error(`GET ${path} answered ${res.status}`);
  return ((await res.json()) as { data: T }).data;
}
export const enginesPath = '/v1/engines?status=all';
export const releasePath = (release: string, list: 'printers' | 'processes' | 'filaments', printer?: string) =>
  `/v1/engines/${encodeURIComponent(release)}/${list}${printer ? `?printer=${encodeURIComponent(printer)}` : ''}`;

/** One slicer app version and its preset versions (releases), newest first. */
export type AppVersion = { version: string; released: string | null; releases: Engine[] };
export type SlicerGroup = { slicer: string; versions: AppVersion[] };

/** Releases by slicer, then app version, keeping the API's newest-first order. */
export function group(engines: Engine[]): SlicerGroup[] {
  const out: SlicerGroup[] = [];
  for (const e of engines) {
    let s = out.find((g) => g.slicer === e.slicer);
    if (!s) out.push((s = { slicer: e.slicer, versions: [] }));
    let v = s.versions.find((x) => x.version === e.version);
    if (!v) s.versions.push((v = { version: e.version, released: e.app_released_at ?? e.released_at, releases: [] }));
    v.releases.push(e);
  }
  return out;
}

/** What a request may name today: active and deprecated releases. */
export const usable = (engines: Engine[]) => engines.filter((e) => e.status !== 'retired');
export const newestOf = (engines: Engine[], slicer: string) => engines.find((e) => e.slicer === slicer && e.status !== 'retired');

/** "5 December 2026", the changelog's date style, the same on the server and in the browser. */
export const longDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : 'not set';

export const retiringText = (e: Engine) =>
  `${slicerName(e.slicer)} ${e.version} with presets ${e.profiles} retires ${e.retires_at ? `on ${longDate(e.retires_at)}` : 'once it is no longer one of the 3 newest'}.`;

/** The settings of one sample slice request. */
/** `release` is the engine_release to send: null leaves it out (newest version and presets), a slicer version keeps that version's newest presets, a release id fixes both. */
export type Sample = { slicer: string; release: string | null; printer: string; process: string; filament: string; plate: string | null };

export const sampleBody = (s: Sample) => ({
  slicer: s.slicer,
  ...(s.release ? { engine_release: s.release } : {}),
  printer: s.printer,
  process: s.process,
  filament: s.filament,
  ...(s.plate ? { plate_type: s.plate } : {}),
});

const shellQuote = (s: string) => `'${s.replaceAll("'", `'\\''`)}'`;
export const sampleCurl = (s: Sample) =>
  [
    `curl ${API}/v1/slices`,
    `  -H "Authorization: Bearer $SUPERSLICE_API_KEY"`,
    `  -F file=@bracket.stl`,
    `  -F ${shellQuote(`request=${JSON.stringify(sampleBody(s))}`)}`,
  ].join(' \\\n');

export type Lang = 'curl' | 'node' | 'python';
export const LANGS: { id: Lang; label: string }[] = [
  { id: 'curl', label: 'curl' },
  { id: 'node', label: 'Node.js' },
  { id: 'python', label: 'Python' },
];

/** The model as a file uploaded from disk, or as a public URL the API downloads. */
export type ModelSource = { file: string } | { url: string };

/** Creating a slice with curl and with the Node.js and Python SDKs. `wait` adds the SDKs' wait for the result. */
export function sampleCalls(s: Sample, model: ModelSource, wait = false): Record<Lang, string> {
  const body = sampleBody(s);
  const lines = (indent: string, sep: string, quote: (k: string) => string) =>
    Object.entries(body).map(([k, v]) => `${indent}${quote(k)}${sep}${JSON.stringify(v)},`).join('\n');
  const curl = 'file' in model
    ? sampleCurl(s).replace('@bracket.stl', `@${model.file}`)
    : [
        `curl ${API}/v1/slices`,
        `  -H "Authorization: Bearer $SUPERSLICE_API_KEY"`,
        `  -H "Content-Type: application/json"`,
        `  -d '${JSON.stringify({ model: { source_url: model.url }, ...body }, null, 2).replace(/\n/g, '\n  ').replaceAll("'", `'\\''`)}'`,
      ].join(' \\\n');
  const node = [
    '// npm install @superslice-co/node',
    'import Superslice from "@superslice-co/node";',
    '',
    'const client = new Superslice({ apiKey: process.env.SUPERSLICE_API_KEY });',
    '',
    'const slice = await client.slices.create({',
    lines('  ', ': ', (k) => k),
    'file' in model ? `  file: ${JSON.stringify(`./${model.file}`)},` : `  model: { source_url: ${JSON.stringify(model.url)} },`,
    '});',
    ...(wait ? ['', 'const done = await client.slices.wait(slice.id);', 'console.log(done.result); // { print_time_s, filament_g }'] : []),
  ].join('\n');
  const python = [
    '# pip install superslice',
    'from superslice import Superslice',
    '',
    'client = Superslice()  # reads SUPERSLICE_API_KEY',
    '',
    'slice = client.slices.create(',
    '    {',
    lines('        ', ': ', (k) => JSON.stringify(k)),
    ...('url' in model ? [`        "model": {"source_url": ${JSON.stringify(model.url)}},`] : []),
    '    },',
    ...('file' in model ? [`    file=${JSON.stringify(model.file)},`] : []),
    ')',
    ...(wait ? ['', 'done = client.slices.wait(slice["id"])', 'print(done["result"])  # print_time_s, filament_g'] : []),
  ].join('\n');
  return { curl, node, python };
}

/** A printer to start from: a supported 0.4 mm nozzle where there is one. */
export const defaultPrinter = (printers: Printer[]) => {
  const ok = printers.filter((p) => !p.unsupported);
  return ok.find((p) => /0\.4\b/.test(p.name)) ?? ok[0];
};

export function sampleFor(engine: Engine, printers: Printer[]): Sample | null {
  const p = defaultPrinter(printers);
  if (!p?.default_process || !p.default_filament) return null;
  return { slicer: engine.slicer, release: null, printer: p.name, process: p.default_process, filament: p.default_filament, plate: p.plate_types?.[0] ?? null };
}
