import { DocsLayout } from 'fumadocs-ui/layouts/docs';
import { DocsBody, DocsDescription, DocsPage, DocsTitle } from 'fumadocs-ui/page';
import { notFound } from 'next/navigation';
import { OpenAPIPage } from '@/components/api-page';
import { DitherField } from '@/components/dither-field';
import { getMDXComponents } from '@/components/mdx';
import { openapi } from '@/lib/openapi';
import { source } from '@/lib/source';

type Props = { params: Promise<{ slug?: string[] }> };

export default async function Page({ params }: Props) {
  const page = source.getPage((await params).slug);
  if (!page) notFound();
  const MDX = page.data.body;
  const preloaded = page.data._openapi ? await openapi.preloadOpenAPIPage(page) : {};

  return (
    <DocsLayout
      tree={source.getPageTree()}
      nav={{
        title: (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/superslice-horizontal-black.svg" alt="Superslice" height={20} className="h-5 w-auto dark:hidden" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/superslice-horizontal-white.svg" alt="Superslice" height={20} className="hidden h-5 w-auto dark:block" />
            <span className="font-mono text-xs text-fd-muted-foreground">docs</span>
          </>
        ),
        url: '/',
      }}
      links={[{ text: 'App', url: 'https://app.superslice.co', external: true }]}
    >
      <DitherField />
      <DocsPage toc={page.data.toc} full={page.data.full}>
        <DocsTitle>{page.data.title}</DocsTitle>
        <DocsDescription>{page.data.description}</DocsDescription>
        <DocsBody>
          <MDX components={getMDXComponents({ OpenAPIPage: (props) => <OpenAPIPage {...props} {...preloaded} /> })} />
        </DocsBody>
      </DocsPage>
    </DocsLayout>
  );
}

export function generateStaticParams() {
  return source.generateParams();
}

export async function generateMetadata({ params }: Props) {
  const page = source.getPage((await params).slug);
  if (!page) notFound();
  return { title: page.data.title, description: page.data.description };
}
