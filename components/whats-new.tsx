import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { source } from '@/lib/source';

type Entry = { date: string; title: string; text: string; anchor: string };

// Each "## <date>" section of the changelog is one entry; its first sentence is the headline.
async function entries(): Promise<Entry[]> {
  const page = source.getPage(['changelog']);
  if (!page) return [];
  const md = await page.data.getText('processed');
  // Dated API entries only; the slicer and preset section has its own heading.
  return md.split(/^## /m).slice(1).filter((block) => /^\d{1,2} \w+ \d{4}/.test(block)).map((block) => {
    const [heading, ...rest] = block.split('\n');
    const [, date, id] = /^(.*?)\s*(?:\[#([^\]]+)\])?\s*$/.exec(heading)!;
    const para = rest.join('\n').trim().split(/\n\s*\n/)[0].replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
    const [title, ...more] = para.split(/(?<=\.)\s+/);
    return { date, title, text: more.join(' '), anchor: id ?? date.toLowerCase().replace(/\s+/g, '-') };
  });
}

/** The newest changes as stacked print layers, newest on top, like the landing page's L01 tags. */
export async function WhatsNew() {
  const list = (await entries()).slice(0, 4);
  if (!list.length) return null;
  return (
    <section className="home-section">
      <div className="section-row">
        <h2>What&apos;s new</h2>
        <Link href="/changelog" className="section-link">Full changelog<ChevronRight size={14} aria-hidden="true" /></Link>
      </div>
      <ol className="layers">
        {list.map((e, i) => (
          <li key={e.anchor}>
            <Link href={`/changelog#${e.anchor}`} className="layer">
              <span className="layer-tag">L{String(list.length - i).padStart(2, '0')}</span>
              <span className="layer-date">{e.date}</span>
              <span className="layer-body">
                <span className="tile-title">{e.title}</span>
                {e.text && <span className="tile-text">{e.text}</span>}
              </span>
              <ChevronRight size={16} aria-hidden="true" className="layer-go" />
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
