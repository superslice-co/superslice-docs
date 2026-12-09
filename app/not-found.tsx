import { Related } from '@/components/guide-parts';
import { Shell } from '@/components/shell';
import { tabsOf } from '@/lib/nav';
import { source } from '@/lib/source';

export const metadata = { title: 'Page not found', robots: { index: false } };

export default function NotFound() {
  return (
    <Shell tabs={tabsOf(source.getPageTree())} active="guides" url="">
      <div className="page">
        <article className="article">
          <header className="page-head">
            <div>
              <h1>Page not found</h1>
              <p className="lede">This page doesn't exist, or it moved. Search with ⌘K, or start from one of these.</p>
            </div>
          </header>
          <Related
              links={[
                ['Quickstart', '/quickstart', 'Your first slice in three steps.'],
                ['SDKs', '/sdks', 'Libraries for Node.js, Python, Go and five more.'],
                ['API reference', '/api/post-slices', 'Every endpoint, with request and response.'],
                ['Errors', '/errors', 'What each error code means and what to do.'],
                ['Shopify app', '/shopify', 'Set up instant quotes on your Shopify store.'],
                ['WooCommerce plugin', '/woocommerce', 'Set up instant quotes on your WooCommerce shop.'],
              ]}
            />
        </article>
      </div>
    </Shell>
  );
}
