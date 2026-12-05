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
  'prusa-slicer': 'PrusaSlicer',
};
export const slicerName = (s: string) => SLICER_NAMES[s] ?? s;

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

export type Change = { kind: 'app' | 'presets' | 'retired'; engine: Engine };
export type Day = { date: string; changes: Change[] };

/**
 * The engine changelog, newest day first. A slicer app version's first release is "a new version"; its later releases
 * are "new presets". Retired releases appear on their retirement day. Deprecated ones are listed apart, by retirement date.
 */
export function changelog(engines: Engine[]): { days: Day[]; retiring: Engine[] } {
  const changes: { date: string; change: Change }[] = [];
  for (const g of group(engines)) {
    for (const v of g.versions) {
      const first = v.releases.reduce((a, b) => ((b.released_at ?? '') < (a.released_at ?? '') ? b : a));
      for (const e of v.releases) {
        const kind = e === first ? 'app' : 'presets';
        const at = kind === 'app' ? v.released : e.released_at;
        if (at) changes.push({ date: at.slice(0, 10), change: { kind, engine: e } });
        if (e.status === 'retired' && e.retires_at) changes.push({ date: e.retires_at.slice(0, 10), change: { kind: 'retired', engine: e } });
      }
    }
  }
  const days = new Map<string, Change[]>();
  for (const { date, change } of changes.sort((a, b) => b.date.localeCompare(a.date))) {
    days.set(date, [...(days.get(date) ?? []), change]);
  }
  const retiring = engines.filter((e) => e.status === 'deprecated').sort((a, b) => (a.retires_at ?? '9').localeCompare(b.retires_at ?? '9'));
  return { days: [...days].map(([date, changes]) => ({ date, changes })), retiring };
}

/** "5 December 2026", the changelog's date style, the same on the server and in the browser. */
export const longDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : 'not set';

export function changeText({ kind, engine: e }: Change): string {
  const name = slicerName(e.slicer);
  if (kind === 'app') return `${name} ${e.version} is available, with presets ${e.profiles}.`;
  if (kind === 'presets') return `${name} ${e.version} has new presets, ${e.profiles}.`;
  return `${name} ${e.version} with presets ${e.profiles} retired.`;
}
export const retiringText = (e: Engine) =>
  `${slicerName(e.slicer)} ${e.version} with presets ${e.profiles} retires ${e.retires_at ? `on ${longDate(e.retires_at)}` : 'once it is no longer one of the 3 newest'}.`;

/** The settings of one sample slice request. */
export type Sample = { slicer: string; release: string; printer: string; process: string; filament: string; plate: string | null };

export const sampleBody = (s: Sample) => ({
  slicer: s.slicer,
  engine_release: s.release,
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

/** A printer to start from: a supported 0.4 mm nozzle where there is one. */
export const defaultPrinter = (printers: Printer[]) => {
  const ok = printers.filter((p) => !p.unsupported);
  return ok.find((p) => /0\.4\b/.test(p.name)) ?? ok[0];
};

export function sampleFor(engine: Engine, printers: Printer[]): Sample | null {
  const p = defaultPrinter(printers);
  if (!p?.default_process || !p.default_filament) return null;
  return { slicer: engine.slicer, release: engine.id, printer: p.name, process: p.default_process, filament: p.default_filament, plate: p.plate_types?.[0] ?? null };
}
