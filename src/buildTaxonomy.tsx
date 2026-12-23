import render from 'preact-render-to-string';

import type {
  HtmlInfo,
  HtmlTransformer,
  Post,
  SiteConfig,
  SiteConfigBase,
  TemplateConfig,
} from './types';
import { toArray } from './helpers/helpers';
import { assertSafeRelativePath } from './paths';
import { writeOutput } from './output';
import writePaginated from './writePaginated';

async function buildTaxonomy<TSite extends SiteConfigBase = SiteConfig>({
  site,
  templates,
  posts,
  label,
  key,
  title,
  transformHtml,
}: {
  site: TSite;
  templates: TemplateConfig<TSite>;
  posts: Post[];
  label: string;
  key: string;
  title?: string;
  transformHtml?: HtmlTransformer;
}) {
  const map = new Map<string, Post[]>();
  for (const post of posts) {
    const ownValue = Object.prototype.hasOwnProperty.call(post, key)
      ? post[key]
      : undefined;
    const rawValue = ownValue ?? post.frontmatter[key];
    for (const name of toArray(rawValue)) {
      if (typeof name !== 'string' || !name) continue;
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
        title={title ?? label}
      />,
    );

  if (transformHtml) {
    const info: HtmlInfo = {
      path: `${label}/index.html`,
      kind: 'taxonomy',
      label,
      names,
      title: title ?? label,
    };
    indexHtml = await transformHtml(indexHtml, info);
  }

  await writeOutput(
    site.distributionDir,
    `${label}/index.html`,
    indexHtml,
  );

  return names;
}

export default buildTaxonomy;
