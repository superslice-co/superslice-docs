import Link from 'next/link';
import { notFound } from 'next/navigation';
import { findNeighbour } from 'fumadocs-core/page-tree';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { OpenAPIPage } from '@/components/api-page';
import { getMDXComponents } from '@/components/mdx';
import { CopyPage, Toc } from '@/components/page-parts';
import { Shell } from '@/components/shell';
import { tabFor, tabsOf } from '@/lib/nav';
import { openapi } from '@/lib/openapi';
import { source } from '@/lib/source';

type Props = { params: Promise<{ slug?: string[] }> };

export default async function Page({ params }: Props) {
  const page = source.getPage((await params).slug);
  if (!page) notFound();
  const tree = source.getPageTree();
  const MDX = page.data.body;
  const isApi = Boolean(page.data._openapi);
  const home = page.url === '/';
  const preloaded = isApi ? await openapi.preloadOpenAPIPage(page) : {};
  const markdown = isApi ? '' : await page.data.getText('processed');
  const { previous, next } = findNeighbour(tree, page.url);

  return (
    <Shell tabs={tabsOf(tree)} active={tabFor(page.url)} url={page.url}>
      <div className={home ? 'page page-home' : 'page'}>
        <article className="article">
          {!home && (
            <header className="page-head">
              <div>
                <h1>{page.data.title}</h1>
                {page.data.description && <p className="lede">{page.data.description}</p>}
              </div>
              {markdown && <CopyPage markdown={`# ${page.data.title}\n\n${markdown}`} />}
            </header>
          )}
          <div className="prose">
            <MDX components={getMDXComponents({ OpenAPIPage: (props) => <OpenAPIPage {...props} {...preloaded} /> })} />
          </div>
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
  return { title: page.url === '/' ? { absolute: 'Superslice docs' } : page.data.title, description: page.data.description };
}
