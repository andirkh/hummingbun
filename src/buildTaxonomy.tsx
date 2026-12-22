import render from 'preact-render-to-string';

import type {
  HtmlInfo,
  HtmlTransformer,
  Post,
  SiteConfig,
  SiteConfigBase,
  TemplateConfig,
} from './types';
import { write } from 'bun';
import { assertSafeRelativePath } from './paths';
import writePaginated from './writePaginated';

async function buildTaxonomy<TSite extends SiteConfigBase = SiteConfig>({
  site,
  templates,
  posts,
  label,
  key,
  transformHtml,
}: {
  site: TSite;
  templates: TemplateConfig<TSite>;
  posts: Post[];
  label: 'categories' | 'tags';
  key: 'categories' | 'tags';
  transformHtml?: HtmlTransformer;
}) {
  const map = new Map<string, Post[]>();
  for (const post of posts) {
    for (const name of post[key]) {
      if (!map.has(name)) map.set(name, []);
      map.get(name)!.push(post);
    }
  }
  for (const [name, group] of map) {
    // Taxonomy names come from frontmatter and become output directory
    // segments. Reject traversal before they reach the filesystem.
    assertSafeRelativePath(name, `${label} taxonomy name`);
    await writePaginated({
      site,
      templates,
      basePath: `${label}/${name}`,
      title: name,
      items: group,
      transformHtml,
    });
  }

  const names = [...map.keys()].sort();

  let indexHtml =
    '<!doctype html>' +
    render(
      <templates.TaxonomyTemplate
        site={site}
        label={label}
        names={[...map.keys()].sort()}
      />,
    );

  if (transformHtml) {
    const info: HtmlInfo = {
      path: `${label}/index.html`,
      kind: 'taxonomy',
      label,
      names,
      title: label,
    };
    indexHtml = await transformHtml(indexHtml, info);
  }

  await write(`${site.distributionDir}/${label}/index.html`, indexHtml);

  return names;
}

export default buildTaxonomy;
