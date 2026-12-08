import Link from 'next/link';
import { notFound } from 'next/navigation';
import { findNeighbour } from 'fumadocs-core/page-tree';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Feedback } from '@/components/feedback';
import { getMDXComponents } from '@/components/mdx';
import { CopyPage, Toc } from '@/components/page-parts';
import { Shell } from '@/components/shell';
import { tabFor, tabTree, tabsOf } from '@/lib/nav';
import { liveMarkdown } from '@/lib/snapshot';
import { source } from '@/lib/source';

type Props = { params: Promise<{ slug?: string[] }> };

export default async function Page({ params }: Props) {
  const page = source.getPage((await params).slug);
  if (!page) notFound();
  const tree = source.getPageTree();
  const MDX = page.data.body;
  const tab = tabFor(page.url);
  const isApi = tab === 'api';
  const home = page.url === '/';
  const markdown = isApi ? '' : liveMarkdown(await page.data.getText('processed'));
  const { previous, next } = findNeighbour(tabTree(tree, tab), page.url);

  return (
    <Shell tabs={tabsOf(tree)} active={tab} url={page.url}>
      {!home && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs(page.url, page.data.title)) }} />}
      <div className={home ? 'page page-home' : page.data.full ? 'page page-full' : 'page'}>
        <article className="article">
          {!home && (
            <header className="page-head">
              <div>
                <h1>{page.data.title}</h1>
                {page.data.description && <p className="lede">{page.data.description}</p>}
              </div>
              {markdown && <CopyPage markdown={`# ${page.data.title}\n\n${markdown}`} url={page.url} />}
            </header>
          )}
          <div className="prose">
            <MDX components={getMDXComponents()} />
          </div>
          <Feedback page={page.url} />
          <nav className="pager" aria-label="Previous and next page">
            {previous ? <Link href={previous.url} className="pager-link"><span className="pager-dir"><ChevronLeft size={14} aria-hidden="true" />Previous</span><span className="pager-title">{previous.name}</span></Link> : <span />}
            {next && <Link href={next.url} className="pager-link pager-next"><span className="pager-dir">Next<ChevronRight size={14} aria-hidden="true" /></span><span className="pager-title">{next.name}</span></Link>}
          </nav>
        </article>
        {!home && !page.data.full && <aside className="toc-col"><Toc items={page.data.toc} /></aside>}
      </div>
    </Shell>
  );
}

export function generateStaticParams() {
  return source.generateParams();
}

export async function generateMetadata({ params }: Props) {
  const page = source.getPage((await params).slug);
  if (!page) notFound();
  return {
    title: page.url === '/' ? { absolute: 'Superslice Docs' } : page.data.title,
    description: page.data.description,
    alternates: { canonical: page.url },
    // Repeats the layout's openGraph: a page's openGraph replaces it rather than merging.
    openGraph: { type: 'article', url: page.url, siteName: 'Superslice Docs', images: [{ url: '/og.png', width: 1200, height: 630 }] },
  };
}

const SITE = 'https://docs.superslice.co';

/** schema.org breadcrumbs: Docs, then the section's own page when there is one (/shopify, /sdks), then this page. */
function breadcrumbs(url: string, title: string) {
  const parts = url.split('/').filter(Boolean);
  const parent = parts.length > 1 ? source.getPage(parts.slice(0, -1)) : undefined;
  const crumbs: [string, string][] = [['Docs', '/'], ...(parent ? [[parent.data.title, parent.url] as [string, string]] : []), [title, url]];
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${SITE}${path === '/' ? '' : path}` })),
  };
}
