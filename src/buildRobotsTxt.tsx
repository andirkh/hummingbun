import { outputFileName } from './helpers/helpers';
import { writeOutput } from './output';
import type {
  SiteConfig,
  SiteConfigBase,
  TextTransformer,
} from './types';

async function buildRobotsTxt<TSite extends SiteConfigBase = SiteConfig>({
  site,
  transform,
  sitemap,
}: {
  site: TSite;
  transform?: TextTransformer;
  /**
   * Override the sitemap URL written into the file. Pass `false` to omit it.
   * Defaults to `<siteUrl>/<filenames.sitemap>`, or omitted when
   * `generateSitemap` is false.
   */
  sitemap?: string | false;
}) {
  const aiUserAgents = [
    'GPTBot',
    'OAI-SearchBot',
    'ChatGPT-User',
    'ClaudeBot',
    'Claude-SearchBot',
    'anthropic-ai',
    'Google-Extended',
    'Applebot-Extended',
    'Bytespider',
    'CCBot',
    'PerplexityBot',
    'Amazonbot',
  ];
  const rules = aiUserAgents
    .map((userAgent) => `User-agent: ${userAgent}\nDisallow: /`)
    .join('\n\n');
  const sitemapUrl =
    sitemap === undefined
      ? site.generateSitemap === false
        ? false
        : `${site.siteUrl}/${outputFileName(site, 'sitemap')}`
      : sitemap;
  let robots = `${rules}\n\nUser-agent: *\nAllow: /${
    sitemapUrl ? `\n\nSitemap: ${sitemapUrl}` : ''
  }\n`;
  if (transform) {
    robots = await transform(robots);
  }
  await writeOutput(
    site.distributionDir,
    outputFileName(site, 'robotsTxt'),
    robots,
  );
}

export default buildRobotsTxt;
