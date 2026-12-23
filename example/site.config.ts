import type { SiteConfig } from 'hummingbun';

/**
 * Everything the example site adds on top of the core SiteConfig. The generic
 * form is optional: plain `SiteConfig` also accepts unknown keys, but this
 * gives templates and plugins concrete types for the custom fields.
 */
export type DocsNavSection = {
  title: string;
  slugs: string[];
};

export type ExampleSiteConfig = SiteConfig<{
  /** URL of the search index emitted by the example search plugin. */
  searchIndexUrl: string;
  /** Repository link shown in the footer. */
  repositoryUrl: string;
  /** Grouped sidebar navigation for the documentation pages. */
  docsNav: DocsNavSection[];
}>;

export const siteConfig: SiteConfig = {
  title: 'Hummingbun',
  subtitle: 'A modular tool to create a web :)',
  description: 'Fast, Modular, Simple static sites with Bun and Preact',
  copyright: '© Hummingbun by andirkh',
  orgName: 'Hummingbun',
  authorAvatar: '',
  authorName: 'Hummingbun',
  authorUrl: 'https://hummingbun.pouffer.com',
  language: 'en',
  googleSiteVerification: '',
  bingSiteVerification: '',
  siteUrl: 'https://hummingbun.pouffer.com',
  contentDir: 'content',
  staticDir: 'static',
  distributionDir: 'dist',
  useKinu: true,
  kinuStylesheetPath: '../node_modules/kinu/dist/index.css',
  stylesheetPath: 'static/main.css',
  contentExtensions: ['.md', '.mdx'],
  menu: [{ name: 'Home', url: '/' }],
  postsIndex: { title: 'Last Update' },
  pageSize: 2,
  islandEntrypoints: ['islands.tsx'],
};
