'use client';
import { Fragment, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import Link from 'next/link';
import { Check, ChevronDown, Search } from 'lucide-react';
import { LangSwitch, useLang } from './lang-tabs';
import { CopyButton } from './page-parts';
import {
  defaultPrinter, enginesPath, get, group, LANGS, newestOf, releaseNotesUrl, releasePath, retiringText, sampleBody,
  sampleCalls, slicerName, usable, type Engine, type Preset, type Printer, type PrinterMap, type Sample, type Status,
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
        slicer: g.slicer,
        // Send only as much as the choice needs: nothing for the newest, the version for its newest presets, else the id.
        release: release !== version.releases[0] ? release.id : version !== g.versions[0] ? version.version : null,
        printer: printer.name,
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
  const [lang] = useLang();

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
          <p className="picker-note">{s.loading ? 'Loading printers.' : `${slicerName(s.g.slicer)} ${s.version.version} with presets ${s.release.profiles} lists no printers that can be sliced.`}</p>
        )}
      </div>
      {s.failed && <p className="picker-note">The API didn&apos;t answer, so process and filament show the printer&apos;s defaults.</p>}
      {s.sample && (
        <>
          <LangSwitch />
          <Code title={LANGS.find((l) => l.id === lang)!.label} text={sampleCalls(s.sample, { file: 'bracket.stl' })[lang]} />
          {lang === 'curl' && <Code title="request" text={JSON.stringify(sampleBody(s.sample), null, 2)} />}
          <div className="table-wrap">
            <table>
              <thead><tr><th>engine_release</th><th>Runs on</th></tr></thead>
              <tbody>
                <tr className={s.sample.release === null ? 'row-current' : undefined}><td>left out</td><td>The newest {slicerName(s.g.slicer)} version your organisation allows, on its newest presets.</td></tr>
                <tr className={s.sample.release === s.version.version ? 'row-current' : undefined}><td><code>{`"${s.version.version}"`}</code></td><td>{s.version.version}, on the presets your organisation chose for it: the newest unless you fixed one.</td></tr>
                <tr className={s.sample.release === s.release.id ? 'row-current' : undefined}><td><code>{`"${s.release.id}"`}</code></td><td>Exactly {s.version.version} with presets {s.release.profiles}.</td></tr>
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
// "24 Nov 2026": short enough to stay on one line in the versions table.
const shortDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '—';

export function SupportedVersions({ engines: initial }: { engines: Engine[] }) {
  const engines = useFreshEngines(initial);
  const retiring = engines.filter((e) => e.status === 'deprecated').sort((a, b) => (a.retires_at ?? '9').localeCompare(b.retires_at ?? '9'));
  return (
    <>
      {retiring.length > 0 && (
        <div className="live-retiring" role="note">
          <p><strong>Retiring</strong></p>
          <ul>{retiring.map((e) => <li key={e.id}>{retiringText(e)}</li>)}</ul>
        </div>
      )}
      {group(usable(engines)).map((g) => (
        <section key={g.slicer}>
          <h3 id={`versions-${g.slicer}`}>{slicerName(g.slicer)}</h3>
          <div className="table-wrap">
            <table className="ver-table">
              <colgroup><col style={{ width: '17%' }} /><col style={{ width: '33%' }} /><col style={{ width: '14%' }} /><col style={{ width: '17%' }} /><col style={{ width: '19%' }} /></colgroup>
              <thead><tr><th>Version</th><th>Preset versions</th><th>Status</th><th>Released</th><th>Retires</th></tr></thead>
              <tbody>
                {g.versions.map((v) => (
                  <tr key={v.version}>
                    <td>
                      <code>{v.version}</code>
                      {releaseNotesUrl(g.slicer, v.version) && <div><a className="live-link" href={releaseNotesUrl(g.slicer, v.version)!} target="_blank" rel="noreferrer">Release notes</a></div>}
                    </td>
                    <td>
                      {v.releases.map((r) => (
                        <div key={r.id} className="live-preset">
                          <span className="ver-preset-line"><code>{r.profiles}</code>{shortDate(r.released_at) !== shortDate(v.released) && <> <span className="live-muted">{shortDate(r.released_at)}</span></>}</span>
                          {r.status !== v.releases[0].status && <> <Badge status={r.status} /></>}
                        </div>
                      ))}
                    </td>
                    <td><Badge status={v.releases[0].status} /></td>
                    <td className="ver-nowrap">{shortDate(v.released)}</td>
                    <td>{v.releases[0].retires_at ? <span className="ver-nowrap">{shortDate(v.releases[0].retires_at)}</span> : v.releases[0].status === 'active' ? '—' : 'When no longer one of the 3 newest'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </>
  );
}

// One row per printer: the name without its nozzle size, with every nozzle the slicer has a profile for.
// The full name a request sends is the row's name plus " 0.4 nozzle", or the name alone for "default".
function byPrinter(list: Printer[]) {
  const rows = new Map<string, { base: string; vendor: string; plates: string[]; nozzles: { name: string; size: string | null; unsupported?: string }[] }>();
  for (const p of list) {
    const [, base, size] = /^(.*?)(?: ([\d.]+) nozzle)?$/.exec(p.name)!;
    const row = rows.get(base) ?? { base, vendor: p.vendor ?? '', plates: p.plate_types ?? [], nozzles: [] };
    row.nozzles.push({ name: p.name, size: size ?? null, unsupported: p.unsupported ?? undefined });
    rows.set(base, row);
  }
  return [...rows.values()];
}

/** One slicer's printers on its newest release. The page writes the slicer's heading, so it shows under "On this page". */
export function SupportedPrinters({ slicer, engines: initialEngines, printers: initialPrinters }: { slicer: string; engines: Engine[]; printers: PrinterMap }) {
  const { engines, printers } = useFresh<{ engines: Engine[]; printers: PrinterMap }>({ engines: initialEngines, printers: initialPrinters }, async () => {
    const engines = await get<Engine[]>(enginesPath);
    const id = newestOf(engines, slicer)?.id;
    return { engines, printers: id ? { [id]: await get<Printer[]>(releasePath(id, 'printers')) } : {} };
  });
  const [q, setQ] = useState('');
  const release = newestOf(engines, slicer);
  if (!release) return null;
  const all = printers[release.id] ?? [];
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const rows = byPrinter(all.filter((p) => words.every((w) => `${p.name} ${p.printer_model ?? ''} ${p.vendor ?? ''}`.toLowerCase().includes(w))));
  const total = byPrinter(all).length;
  const plates = all.some((p) => p.plate_types?.length);
  // A slicer with presets from many brands (OrcaSlicer has about 70) lists them brand by brand. Sorting is stable, so names stay in order.
  const grouped = new Set(all.map((p) => p.vendor)).size > 1;
  if (grouped) rows.sort((a, b) => a.vendor.localeCompare(b.vendor));
  return (
    <>
      <p className="live-meta">Version <code>{release.version}</code>, presets <code>{release.profiles}</code> · {q ? `${rows.length} of ${total}` : total} {total === 1 ? 'printer' : 'printers'}</p>
      <label className="live-filter">
        <Search size={14} aria-hidden="true" />
        <input type="search" placeholder={`Filter ${slicerName(slicer)} printers`} value={q} onChange={(e) => setQ(e.target.value)} aria-label={`Filter ${slicerName(slicer)} printers`} />
      </label>
      {rows.length > 0 && (
        <div className="table-wrap printers-table">
          <table>
            <colgroup><col style={{ width: plates ? '34%' : '50%' }} /><col style={{ width: plates ? '28%' : '50%' }} />{plates && <col style={{ width: '38%' }} />}</colgroup>
            <thead><tr><th>Printer</th><th>Nozzles</th>{plates && <th>Plate types</th>}</tr></thead>
            <tbody>
              {rows.map((r, i) => (
                <Fragment key={r.base}>
                  {grouped && r.vendor !== rows[i - 1]?.vendor && <tr className="printers-vendor"><th colSpan={plates ? 3 : 2} scope="colgroup">{r.vendor}</th></tr>}
                  <tr>
                    <td>{r.base}</td>
                    <td>
                      <span className="nozzles">
                        {r.nozzles.map((n) => <code key={n.name} title={n.name} className={n.unsupported ? 'live-muted' : undefined}>{n.size ?? 'default'}</code>)}
                      </span>
                      {r.nozzles.filter((n) => n.unsupported).map((n) => <div key={n.name} className="live-muted">{n.size ?? 'default'}: {n.unsupported}</div>)}
                    </td>
                    {plates && <td>{r.plates.length ? r.plates.join(', ') : 'None'}</td>}
                  </tr>
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

