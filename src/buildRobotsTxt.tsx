import { write } from 'bun';
import type {
  SiteConfig,
  SiteConfigBase,
  TextTransformer,
} from './types';

async function buildRobotsTxt<TSite extends SiteConfigBase = SiteConfig>({
  site,
  transform,
}: {
  site: TSite;
  transform?: TextTransformer;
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
  let robots = `${rules}\n\nUser-agent: *\nAllow: /\n\nSitemap: ${site.siteUrl}/sitemap.xml\n`;
  if (transform) {
    robots = await transform(robots);
  }
  await write(`${site.distributionDir}/robots.txt`, robots);
}

export default buildRobotsTxt;
