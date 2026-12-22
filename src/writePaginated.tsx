import render from 'preact-render-to-string';

import { absoluteUrl, joinPath } from './helpers/helpers';
import { assertSafeRelativePath } from './paths';
import type {
  HtmlInfo,
  HtmlTransformer,
  Post,
  SiteConfig,
  SiteConfigBase,
  TemplateConfig,
} from './types';
import { write } from 'bun';

async function writePaginated<TSite extends SiteConfigBase = SiteConfig>({
  site,
  templates,
  basePath,
  title,
  items,
  transformHtml,
}: {
  site: TSite;
  templates: TemplateConfig<TSite>;
  basePath: string;
  title: string;
  items: Post[];
  transformHtml?: HtmlTransformer;
}) {
  if (basePath) {
    assertSafeRelativePath(basePath, 'writePaginated basePath');
  }

  const totalPages = Math.max(1, Math.ceil(items.length / site.pageSize));
  for (let page = 1; page <= totalPages; page++) {
    const slice = items.slice((page - 1) * site.pageSize, page * site.pageSize);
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

    await write(`${site.distributionDir}/${outputPath}`, html);
  }
}

export default writePaginated;
