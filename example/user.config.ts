import type { ExampleSiteConfig } from './site.config';

/**
 * Project-specific configuration. The site's build script spreads this over
 * the base config, so teams can keep personal or environment-specific values
 * separate from the shared site definition.
 */
export const userConfig = {
  searchIndexUrl: '/search-index.json',
  repositoryUrl: 'https://github.com/andirkh/hummingbun',
} satisfies Pick<ExampleSiteConfig, 'searchIndexUrl' | 'repositoryUrl'>;
