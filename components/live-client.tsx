'use client';
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import Link from 'next/link';
import { Check, ChevronDown, Search } from 'lucide-react';
import { CopyButton } from './page-parts';
import {
  changeText, changelog, defaultPrinter, enginesPath, get, group, longDate, newestOf, releasePath, retiringText, sampleBody,
  sampleCurl, slicerName, usable, type Engine, type Preset, type Printer, type PrinterMap, type Sample, type Status,
} from '@/lib/live';

/** Starts from the build-time snapshot, then swaps in the API's answer once it arrives. */
function useFresh<T>(initial: T, load: () => Promise<T>): T {
  const [value, setValue] = useState(initial);
  useEffect(() => {
    let live = true;
    load().then((v) => live && setValue(v), () => {});
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return value;
}
const useFreshEngines = (initial: Engine[]) => useFresh(initial, () => get<Engine[]>(enginesPath));

type Option = { value: string; label: string };

// The dashboard's Select (superslice-dashboard/src/components/Select.tsx): the ARIA select-only combobox pattern,
// plus type-to-jump, since a slicer can list 200 printers.
function Select({ label, value, options, onChange }: { label: string; value: string; options: Option[]; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const typed = useRef({ text: '', at: 0 });
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useId();
  const current = options.find((o) => o.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', away);
    return () => document.removeEventListener('mousedown', away);
  }, [open]);
  useEffect(() => { if (open) document.getElementById(`${list}-${active}`)?.scrollIntoView({ block: 'nearest' }); }, [open, active, list]);

  const show = () => { setActive(Math.max(0, options.findIndex((o) => o.value === value))); setOpen(true); };
  const pick = (v: string) => { setOpen(false); trigger.current?.focus(); if (v !== value) onChange(v); };

  const keys = (e: KeyboardEvent) => {
    if (e.key.length === 1 && e.key !== ' ' && !e.metaKey && !e.ctrlKey) {
      const t = typed.current;
      t.text = (e.timeStamp - t.at < 700 ? t.text : '') + e.key.toLowerCase();
      t.at = e.timeStamp;
      const i = options.findIndex((o) => o.label.toLowerCase().startsWith(t.text));
      if (i >= 0) { if (!open) show(); setActive(i); }
      return;
    }
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); show(); }
      return;
    }
    const to = { ArrowDown: active + 1, ArrowUp: active - 1, Home: 0, End: options.length - 1 }[e.key];
    if (to !== undefined) { e.preventDefault(); setActive(Math.min(options.length - 1, Math.max(0, to))); return; }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(options[active]!.value); }
    else if (e.key === 'Escape' || e.key === 'Tab') setOpen(false);
  };

  return (
    <div className="select" ref={root}>
      <span id={`${list}-label`} className="select-label">{label}</span>
      <button ref={trigger} type="button" role="combobox" className="select-btn" aria-labelledby={`${list}-label ${list}-value`} aria-haspopup="listbox" aria-expanded={open}
        aria-controls={open ? list : undefined} aria-activedescendant={open ? `${list}-${active}` : undefined} disabled={options.length < 2}
        onClick={() => (open ? setOpen(false) : show())} onKeyDown={keys}>
        <span id={`${list}-value`}>{current?.label}</span><ChevronDown size={14} aria-hidden="true" />
      </button>
      {open && (
        <ul className="menu select-list" role="listbox" id={list} aria-label={label}>
          {options.map((o, i) => (
            <li key={o.value} id={`${list}-${i}`} role="option" aria-selected={o.value === value}
              className={i === active ? 'menu-item active' : 'menu-item'} onMouseEnter={() => setActive(i)} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(o.value)}>
              <span>{o.label}</span>{o.value === value && <Check size={14} aria-hidden="true" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Code({ title, text }: { title: string; text: string }) {
  return (
    <figure className="code">
      <figcaption className="code-head"><span>{title}</span><CopyButton text={text} label="Copy code" /></figcaption>
      <pre><code>{text}</code></pre>
    </figure>
  );
}

const opts = (values: string[]): Option[] => values.map((v) => ({ value: v, label: v }));
const has = (list: string[], v: string | undefined): v is string => !!v && list.includes(v);

/** What the reader chose. Anything missing or no longer valid falls back to a default in `settle`. */
type Choice = Partial<Sample & { version: string }>;
type Lists = { printers: Record<string, Printer[]>; presets: Record<string, { processes: Preset[]; filaments: Preset[] } | 'failed'> };

/** Turns a choice into a valid sample, given what has loaded so far. Each level falls back to the newest or the default. */
function settle(choice: Choice, engines: Engine[], lists: Lists) {
  const groups = group(usable(engines));
  const g = groups.find((x) => x.slicer === choice.slicer) ?? groups[0];
  if (!g) return null;
  const version = g.versions.find((v) => v.version === choice.version) ?? g.versions[0];
  const release = version.releases.find((r) => r.id === choice.release) ?? version.releases[0];
  const loading = !lists.printers[release.id];
  const printers = (lists.printers[release.id] ?? []).filter((p) => !p.unsupported);
  const printer = printers.find((p) => p.name === choice.printer) ?? defaultPrinter(printers);
  const presets = printer ? lists.presets[`${release.id}\n${printer.name}`] : undefined;
  const loaded = presets && presets !== 'failed' ? presets : null;
  const processes = loaded ? loaded.processes.map((p) => p.name) : printer?.default_process ? [printer.default_process] : [];
  const filaments = loaded ? loaded.filaments.map((p) => p.name) : printer?.default_filament ? [printer.default_filament] : [];
  const plates = printer?.plate_types ?? [];
  const pickOr = (list: string[], v: string | undefined, fallback: string | null | undefined) => (has(list, v) ? v : has(list, fallback ?? undefined) ? fallback! : list[0]);
  const sample: Sample | null = printer
    ? {
        slicer: g.slicer, release: release.id, printer: printer.name,
        process: pickOr(processes, choice.process, printer.default_process), filament: pickOr(filaments, choice.filament, printer.default_filament),
        plate: plates.length ? (has(plates, choice.plate ?? undefined) ? choice.plate! : plates[0]) : null,
      }
    : null;
  return { groups, g, version, release, loading, printers, printer, processes, filaments, plates, sample, failed: presets === 'failed' };
}

/** Slicer → version → presets → printer → process, filament and plate type, filled from the API; outputs a ready request. */
export function EnginePicker({ engines: initial, printers: initialPrinters }: { engines: Engine[]; printers: PrinterMap }) {
  const engines = useFreshEngines(initial);
  const [choice, setChoice] = useState<Choice>({});
  const [lists, setLists] = useState<Lists>({ printers: initialPrinters, presets: {} });
  const s = useMemo(() => settle(choice, engines, lists), [choice, engines, lists]);
  const set = (k: keyof Choice) => (v: string) => setChoice((c) => ({ ...c, [k]: v }));

  const release = s?.release.id;
  const printer = s?.printer?.name;
  useEffect(() => {
    if (!release || lists.printers[release]) return;
    get<Printer[]>(releasePath(release, 'printers')).then((p) => setLists((l) => ({ ...l, printers: { ...l.printers, [release]: p } })), () => {});
  }, [release, lists.printers]);
  useEffect(() => {
    if (!release || !printer) return;
    const key = `${release}\n${printer}`;
    if (lists.presets[key]) return;
    Promise.all([get<Preset[]>(releasePath(release, 'processes', printer)), get<Preset[]>(releasePath(release, 'filaments', printer))]).then(
      ([processes, filaments]) => setLists((l) => ({ ...l, presets: { ...l.presets, [key]: { processes, filaments } } })),
      () => setLists((l) => ({ ...l, presets: { ...l.presets, [key]: 'failed' } })),
    );
  }, [release, printer, lists.presets]);

  if (!s) return null;
  const newest = s.release.id === newestOf(engines, s.g.slicer)?.id;
  return (
    <div className="picker">
      <div className="picker-fields">
        <Select label="Slicer" value={s.g.slicer} options={s.groups.map((g) => ({ value: g.slicer, label: slicerName(g.slicer) }))} onChange={set('slicer')} />
        <Select label="Slicer version" value={s.version.version} options={opts(s.g.versions.map((v) => v.version))} onChange={set('version')} />
        <Select label="Preset version" value={s.release.id} options={s.version.releases.map((r) => ({ value: r.id, label: r.profiles }))} onChange={set('release')} />
        {s.printer ? (
          <>
            <Select label="Printer" value={s.printer.name} options={opts(s.printers.map((p) => p.name))} onChange={set('printer')} />
            <Select label="Process" value={s.sample!.process} options={opts(s.processes)} onChange={set('process')} />
            <Select label="Filament" value={s.sample!.filament} options={opts(s.filaments)} onChange={set('filament')} />
            {s.plates.length > 0 && <Select label="Plate type" value={s.sample!.plate!} options={opts(s.plates)} onChange={set('plate')} />}
          </>
        ) : (
          <p className="picker-note">{s.loading ? `Loading the printers of ${s.release.id}.` : `${s.release.id} lists no printers that can be sliced.`}</p>
        )}
      </div>
      {s.failed && <p className="picker-note">The API didn&apos;t answer, so process and filament show the printer&apos;s defaults.</p>}
      {s.sample && (
        <>
          <Code title="curl" text={sampleCurl(s.sample)} />
          <Code title="request" text={JSON.stringify(sampleBody(s.sample), null, 2)} />
          <div className="table-wrap">
            <table>
              <thead><tr><th>engine_release</th><th>Runs on</th></tr></thead>
              <tbody>
                <tr><td><code>{`"${s.release.id}"`}</code></td><td>This release: {slicerName(s.g.slicer)} {s.version.version} with presets {s.release.profiles}.</td></tr>
                <tr><td><code>{`"${s.version.version}"`}</code></td><td>The release your org allows for {s.version.version}.</td></tr>
                <tr><td>left out</td><td>Your org&apos;s default {slicerName(s.g.slicer)} release.</td></tr>
              </tbody>
            </table>
          </div>
          {!newest && <p className="picker-note">This isn&apos;t the newest {slicerName(s.g.slicer)} release. On Latest it returns <Link href="/errors#engine_release_not_allowed"><code>engine_release_not_allowed</code></Link>. <Link href="/slicer-versions#choose-versions">Choose it</Link> first.</p>}
        </>
      )}
    </div>
  );
}

const BADGE: Record<Status, string> = { active: 'Active', deprecated: 'Retiring', retired: 'Retired' };
const Badge = ({ status }: { status: Status }) => <span className={`badge badge-${status}`}>{BADGE[status]}</span>;

/** Per slicer: each app version, its preset versions, status, release and retirement dates. */
export function SupportedVersions({ engines: initial }: { engines: Engine[] }) {
  const engines = useFreshEngines(initial);
  return group(usable(engines)).map((g) => (
    <section key={g.slicer}>
      <h3 id={`versions-${g.slicer}`}>{slicerName(g.slicer)}</h3>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Version</th><th>Preset versions</th><th>Status</th><th>Released</th><th>Retires</th></tr></thead>
          <tbody>
            {g.versions.map((v) => (
              <tr key={v.version}>
                <td><code>{v.version}</code></td>
                <td>{v.releases.map((r) => <div key={r.id}><code>{r.profiles}</code>{r.status !== v.releases[0].status && <> <Badge status={r.status} /></>}</div>)}</td>
                <td><Badge status={v.releases[0].status} /></td>
                <td>{longDate(v.released)}</td>
                <td>{v.releases[0].retires_at ? longDate(v.releases[0].retires_at) : v.releases[0].status === 'active' ? 'Not scheduled' : 'When no longer one of the 3 newest'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  ));
}

/** Printers per slicer on its newest release, with a filter box. */
export function SupportedPrinters({ engines: initialEngines, printers: initialPrinters }: { engines: Engine[]; printers: PrinterMap }) {
  const { engines, printers } = useFresh<{ engines: Engine[]; printers: PrinterMap }>({ engines: initialEngines, printers: initialPrinters }, async () => {
    const engines = await get<Engine[]>(enginesPath);
    const ids = group(usable(engines)).map((g) => newestOf(engines, g.slicer)!.id);
    return { engines, printers: Object.fromEntries(await Promise.all(ids.map(async (id) => [id, await get<Printer[]>(releasePath(id, 'printers'))]))) };
  });
  const [q, setQ] = useState('');
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const match = (p: Printer) => words.every((w) => `${p.name} ${p.printer_model ?? ''}`.toLowerCase().includes(w));
  return (
    <>
      <label className="live-filter">
        <Search size={14} aria-hidden="true" />
        <input type="search" placeholder="Filter printers, such as A1 0.4" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Filter printers" />
      </label>
      {group(usable(engines)).map((g) => {
        const release = newestOf(engines, g.slicer)!;
        const list = (printers[release.id] ?? []).filter(match);
        return (
          <section key={g.slicer}>
            <h2 id={g.slicer}>{slicerName(g.slicer)}</h2>
            <p className="live-meta"><code>{release.id}</code> · {list.length} {list.length === 1 ? 'printer' : 'printers'}</p>
            {list.length > 0 && (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Printer</th><th>Plate types</th><th>Default process and filament</th></tr></thead>
                  <tbody>
                    {list.map((p) => (
                      <tr key={p.name}>
                        <td><code>{p.name}</code>{p.unsupported && <div className="live-muted">Unsupported: {p.unsupported}</div>}</td>
                        <td>{p.plate_types?.join(', ') ?? 'None'}</td>
                        <td>{p.default_process}<div className="live-muted">{p.default_filament}</div></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        );
      })}
    </>
  );
}

/** Slicer and preset releases by day, newest first, with the vendor's notes; retiring releases first. */
export function EngineChangelog({ engines: initial }: { engines: Engine[] }) {
  const { days, retiring } = changelog(useFreshEngines(initial));
  return (
    <>
      {retiring.length > 0 && (
        <>
          <h3 id="retiring">Retiring</h3>
          <ul>{retiring.map((e) => <li key={e.id}>{retiringText(e)}</li>)}</ul>
        </>
      )}
      {days.map((d) => (
        <section key={d.date}>
          <h3 id={`engines-${d.date}`}>{longDate(d.date)}</h3>
          <ul>
            {d.changes.map((c) => (
              <li key={c.kind + c.engine.id}>
                {changeText(c)} <code className="live-muted">{c.engine.id}</code>
                {c.kind !== 'retired' && c.engine.notes && (
                  <details className="live-notes"><summary>Vendor notes</summary><p>{c.engine.notes}</p></details>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

