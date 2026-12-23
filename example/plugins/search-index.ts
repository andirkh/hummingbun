import { entryUrl, stripHtml } from 'hummingbun';
import type { HummingbunPlugin } from 'hummingbun';
import type { SearchEntry } from '../components/Search';
import type { ExampleSiteConfig } from '../site.config';

/**
 * Collects every published post and page while content is loaded, then emits
 * a JSON file in `buildEnd`. The output URL comes from the custom
 * `site.searchIndexUrl` config field, and the browser-side `search` island
 * fetches that same URL.
 */
export function searchIndexPlugin(): HummingbunPlugin<ExampleSiteConfig> {
  const entries: SearchEntry[] = [];

  return {
    name: 'example:search-index',
    buildStart() {
      entries.length = 0;
    },
    transformPost(post, ctx) {
      // Content can opt out with custom frontmatter: `search: false`.
      if (post.frontmatter.search === false) return;
      // Drafts still run through content hooks; keep them out of the index.
      if (post.draft) return;

      entries.push({
        title: post.title,
        url: entryUrl(post.slug, ctx.site),
        description:
          post.description ||
          stripHtml(post.body).slice(0, 160).replace(/\s+/g, ' '),
        kind: post.isPage ? 'page' : post.collection ? 'collection' : 'post',
        tags: post.tags,
        text: stripHtml(post.body).slice(0, 1200),
      });
    },
    async buildEnd(ctx) {
      const indexFile = ctx.site.searchIndexUrl.replace(/^\/+/, '');
      await ctx.emitFile(
        indexFile,
        `${JSON.stringify(
          entries.sort((a, b) => a.title.localeCompare(b.title)),
          null,
          2,
        )}\n`,
      );
    },
  };
}
