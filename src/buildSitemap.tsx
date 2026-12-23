import {
  absoluteUrl,
  entryUrl,
  escapeXml,
  listingUrl,
  outputFileName,
  toISODate,
} from './helpers/helpers';
import { writeOutput } from './output';
import type {
  Post,
  SitemapCollection,
  SitemapEntry,
  SitemapTaxonomy,
  SitemapTransformer,
  SiteConfig,
  SiteConfigBase,
} from './types';

async function buildSitemap<TSite extends SiteConfigBase = SiteConfig>({
  site,
  posts,
  pages = [],
  categoryNames,
  tagNames,
  taxonomies,
  collections = [],
  mainListing,
  transformEntries,
}: {
  site: TSite;
  posts: Post[];
  pages?: Post[];
  /** Legacy taxonomy list for the `/categories/` index. */
  categoryNames?: string[];
  /** Legacy taxonomy list for the `/tags/` index. */
  tagNames?: string[];
  /** Complete taxonomy list. Takes precedence over categoryNames/tagNames. */
  taxonomies?: SitemapTaxonomy[];
  /** Collection entries and listings to include. */
  collections?: SitemapCollection[];
  /**
   * Main paginated listing. Defaults to the site root; `false` omits the
   * homepage entry.
   */
  mainListing?: { basePath: string } | false;
  transformEntries?: SitemapTransformer;
}) {
  const urls: SitemapEntry[] = [];

  const resolvedMainListing =
    mainListing === undefined ? { basePath: '' } : mainListing;
  if (resolvedMainListing !== false) {
    urls.push({
      loc: absoluteUrl(
        listingUrl(resolvedMainListing.basePath),
        site.siteUrl,
      ),
      changefreq: 'daily',
      priority: '1.0',
    });
  }

  for (const post of posts) {
    urls.push({
      loc: absoluteUrl(entryUrl(post.slug, site), site.siteUrl),
      lastmod: toISODate(post.date),
      changefreq: 'monthly',
      priority: '0.8',
    });
  }

  for (const page of pages) {
    urls.push({
      loc: absoluteUrl(entryUrl(page.slug, site), site.siteUrl),
      lastmod: toISODate(page.date),
      changefreq: 'monthly',
      priority: '0.6',
    });
  }

  for (const collection of collections) {
    for (const entry of collection.entries) {
      urls.push({
        loc: absoluteUrl(entryUrl(entry.slug, site), site.siteUrl),
        lastmod: toISODate(entry.date),
        changefreq: 'monthly',
        priority: '0.8',
      });
    }
    if (collection.listing !== false) {
      urls.push({
        loc: absoluteUrl(
          listingUrl(collection.listing?.basePath ?? collection.name),
          site.siteUrl,
        ),
        changefreq: 'weekly',
        priority: '0.6',
      });
    }
  }

  const resolvedTaxonomies: SitemapTaxonomy[] =
    taxonomies ??
    [
      ...(categoryNames
        ? [{ name: 'categories', names: categoryNames }]
        : []),
      ...(tagNames ? [{ name: 'tags', names: tagNames }] : []),
    ];

  for (const taxonomy of resolvedTaxonomies) {
    urls.push({
      loc: absoluteUrl(listingUrl(taxonomy.name), site.siteUrl),
      changefreq: 'weekly',
      priority: '0.5',
    });
    for (const name of taxonomy.names) {
      urls.push({
        loc: absoluteUrl(
          listingUrl(`${taxonomy.name}/${name}`),
          site.siteUrl,
        ),
        changefreq: 'weekly',
        priority: '0.5',
      });
    }
  }

  let finalUrls = urls;
  if (transformEntries) {
    finalUrls = await transformEntries(urls);
  }
  const xmlBody = finalUrls
    .map((url) => {
      const lastmod = url.lastmod
        ? `\n    <lastmod>${escapeXml(url.lastmod)}</lastmod>`
        : '';
      return `  <url>\n    <loc>${escapeXml(url.loc)}</loc>${lastmod}\n    <changefreq>${url.changefreq}</changefreq>\n    <priority>${url.priority}</priority>\n  </url>`;
    })
    .join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${xmlBody}\n</urlset>\n`;
  await writeOutput(
    site.distributionDir,
    outputFileName(site, 'sitemap'),
    xml,
  );
}

export default buildSitemap;
