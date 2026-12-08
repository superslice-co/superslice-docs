// The engine catalogue as scripts/snapshot-engines.mjs saved it at build time, for server rendering, search and llms.txt.
import data from '@/data/engines.json';
import { group, longDate, newestOf, retiringText, sampleCalls, sampleFor, slicerName, usable, type Engine, type PrinterMap } from './live';

export const SNAPSHOT = data as { taken_at: string; engines: Engine[]; printers: PrinterMap };
const { engines, printers } = SNAPSHOT;

export const slicers = () => group(usable(engines)).map((g) => g.slicer);
export const newestPrinters = (slicer: string) => {
  const e = newestOf(engines, slicer);
  return e ? { release: e.id, printers: printers[e.id] ?? [] } : null;
};

const asOf = `From the engine catalogue on ${longDate(SNAPSHOT.taken_at)}.`;

// Markdown stand-ins for the live components, so llms.txt and "Copy for AI" carry the same facts as the page.
const MARKDOWN: Record<string, (slicer?: string) => string> = {
  EnginePicker() {
    const e = usable(engines)[0];
    const sample = e && sampleFor(e, printers[e.id] ?? []);
    if (!sample) return '';
    const code = sampleCalls(sample, { file: 'bracket.stl' });
    return `${asOf} Every value below is a real name on ${e.id}.\n\n\`\`\`bash\n${code.curl}\n\`\`\`\n\n\`\`\`ts\n${code.node}\n\`\`\`\n\n\`\`\`python\n${code.python}\n\`\`\``;
  },
  SupportedVersions() {
    const retiring = engines.filter((e) => e.status === 'deprecated');
    return (retiring.length ? `**Retiring**\n\n${retiring.map((e) => `- ${retiringText(e)}`).join('\n')}\n\n` : '') + group(usable(engines)).map((g) => [
      `### ${slicerName(g.slicer)}`, '',
      '| Version | Preset versions | Released | Retires |', '|---|---|---|---|',
      ...g.versions.map((v) => `| ${v.version} | ${v.releases.map((r) => `${r.profiles} (${r.status}, ${longDate(r.released_at)})`).join(', ')} | ${longDate(v.released)} | ${longDate(v.releases[0].retires_at)} |`),
    ].join('\n')).join('\n\n') + `\n\n${asOf}`;
  },
  SupportedPrinters(slicer) {
    const n = slicer && newestPrinters(slicer);
    return n ? `On ${n.release}, the newest version and presets. ${asOf}\n\n${n.printers.map((p) => `- ${p.name}${p.unsupported ? ` (unsupported: ${p.unsupported})` : ''}`).join('\n')}` : '';
  },
};

/** Replaces each self-closing live component tag on its own line with its Markdown. */
export const liveMarkdown = (md: string) =>
  md.replace(/^[ \t]*<(EnginePicker|SupportedVersions|SupportedPrinters)(?:[ \t]+slicer="([^"]+)")?[ \t]*\/>[ \t]*$/gm, (_, name: string, slicer?: string) => MARKDOWN[name](slicer));

/** Extra search records: every printer on the printers page, every version on the slicer versions page. */
export function liveSearch(url: string): { headings: { id: string; content: string }[]; contents: { heading: string; content: string }[] } {
  if (url === '/printers') {
    const ss = slicers();
    return {
      headings: ss.map((s) => ({ id: s, content: `${slicerName(s)} printers` })),
      contents: ss.flatMap((s) => newestPrinters(s)!.printers.map((p) => ({ heading: s, content: p.name }))),
    };
  }
  if (url === '/slicer-versions') {
    return { headings: [], contents: usable(engines).map((e) => ({ heading: 'supported-versions', content: `${slicerName(e.slicer)} ${e.version}, presets ${e.profiles}: ${e.id}` })) };
  }
  return { headings: [], contents: [] };
}
