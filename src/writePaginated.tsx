import render from 'preact-render-to-string';

import { absoluteUrl, joinPath } from './helpers/helpers';
import { assertSafeRelativePath } from './paths';
import { writeOutput } from './output';
import type {
  HtmlInfo,
  HtmlTransformer,
  Post,
  SiteConfig,
  SiteConfigBase,
  TemplateConfig,
} from './types';

async function writePaginated<TSite extends SiteConfigBase = SiteConfig>({
  site,
  templates,
  basePath,
  title,
  items,
  pageSize = site.pageSize,
  transformHtml,
}: {
  site: TSite;
  templates: TemplateConfig<TSite>;
  basePath: string;
  title: string;
  items: Post[];
  pageSize?: number;
  transformHtml?: HtmlTransformer;
}) {
  if (basePath) {
    assertSafeRelativePath(basePath, 'writePaginated basePath');
  }

  if (!Number.isFinite(pageSize) || pageSize < 1) {
    throw new Error("[hummingbun] writePaginated pageSize must be at least 1");
  }
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  for (let page = 1; page <= totalPages; page++) {
    const slice = items.slice((page - 1) * pageSize, page * pageSize);
    const pagePath =
      page === 1
        ? basePath
          ? joinPath(basePath, 'index.html')
          : '/'
        : joinPath(basePath, 'page', `${page}.html`);
    let html =
      '<!doctype html>' +
      render(
        <templates.PostListTemplate
          site={site}
          title={title}
          posts={slice}
          page={page}
          totalPages={totalPages}
          basePath={basePath}
          canonicalUrl={absoluteUrl(pagePath, site.siteUrl)}
        />,
      );
    const outputPath =
      page === 1
        ? basePath
          ? `${basePath}/index.html`
          : 'index.html'
        : `${basePath ? `${basePath}/` : ''}page/${page}.html`;

    if (transformHtml) {
      const info: HtmlInfo = {
        path: outputPath,
        kind: 'listing',
        title,
        page,
        totalPages,
        basePath,
        items: slice,
      };
      html = await transformHtml(html, info);
    }

    await writeOutput(site.distributionDir, outputPath, html);
  }
}

export default writePaginated;
