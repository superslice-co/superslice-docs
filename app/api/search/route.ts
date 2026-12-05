import { createFromSource } from "fumadocs-core/search/server";
import { liveSearch } from "@/lib/snapshot";
import { source } from "@/lib/source";

export const revalidate = false;
// Pages index as usual, plus the printers and versions that the live components render.
export const { staticGET: GET } = createFromSource(source, {
  buildIndex(page) {
    const live = liveSearch(page.url);
    const { headings, contents } = page.data.structuredData;
    return {
      id: page.url,
      url: page.url,
      title: page.data.title,
      description: page.data.description,
      structuredData: { headings: [...headings, ...live.headings], contents: [...contents, ...live.contents] },
    };
  },
});
