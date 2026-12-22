---
title: Extending Hummingbun
description: Compose configuration, content formats, templates, and plugins without forking the core.
date: 2025-02-02
type: page
menu: main
weight: 35
toc: true
---

The core build is intentionally small. Everything a site needs to become
different is layered on top in this order:

1. **Configuration** — compose a base config with your own values.
2. **Content** — choose file extensions, use MDX, and add custom frontmatter.
3. **Templates** — type custom config through to your components.
4. **Plugins** — run build-time code at every step of the pipeline.

Each layer is optional. A site with only Markdown and four templates works
without touching the others.

## 1. Compose the site config

The build signature accepts an ordinary object, so a site can keep a shared
base and spread project-specific values over it:

```ts
// site.config.ts
import type { SiteConfig } from 'hummingbun';

export const siteConfig: SiteConfig = {
  title: 'My Site',
  // ...the required fields...
};

// user.config.ts
export const userConfig = {
  searchIndexUrl: '/search-index.json',
};

// hummingbun.tsx
import { hummingbunBuild } from 'hummingbun';
import Template from './template';
import { plugins } from './plugins';
import { siteConfig } from './site.config';
import { userConfig } from './user.config';

await hummingbunBuild({ ...siteConfig, ...userConfig }, Template, plugins);
```

`SiteConfig` has an index signature, so extra keys are valid. The generic form
gives those keys real types:

```ts
import type { SiteConfig } from 'hummingbun';

export type ExampleSiteConfig = SiteConfig<{
  searchIndexUrl: string;
  repositoryUrl: string;
}>;
```

The example site keeps its base in `site.config.ts`, its custom values in
`user.config.ts`, and types the combined shape as `ExampleSiteConfig`. See
[Configuration](/configuration.html) for every core field.

## 2. Type custom config through templates

Prop types are generic over the site config. A template declared with
`TemplateConfig<ExampleSiteConfig>` sees `site.searchIndexUrl` and
`site.repositoryUrl` without casts:

```tsx
import type { PageProps, TemplateConfig } from 'hummingbun';
import type { ExampleSiteConfig } from '../site.config';

function Page({ site, children }: PageProps<ExampleSiteConfig>) {
  return (
    <html>
      <body>
        <a href={site.repositoryUrl}>Source</a>
        {children}
      </body>
    </html>
  );
}

const Template: TemplateConfig<ExampleSiteConfig> = { ... };
```

`PostPageProps<TSite>`, `PostListProps<TSite>`, `TaxonomyIndexProps<TSite>`,
and `NotFoundPageProps<TSite>` follow the same pattern. Plugin hook contexts
are generic as well, so a reusable plugin can declare the site fields it
needs. See [Templates](/templates.html) for the full prop contracts.

## 3. Turn Kinu off

Kinu is enabled by default, and `kinuStylesheetPath` is required while it is
enabled. Set `useKinu: false` to omit Kinu from the generated stylesheet and
use only your own CSS. `stylesheetPath` is still the required stylesheet:

```ts
await hummingbunBuild(
  {
    ...siteConfig,
    useKinu: false, // kinuStylesheetPath is no longer required
  },
  Template,
  plugins,
);
```

When Kinu is on, `styles.css` contains Kinu's CSS followed by
`stylesheetPath`, so your rules win on ties. When it is off, `styles.css`
contains `stylesheetPath` alone. The `styles` plugin hook can also append or
rewrite the concatenated CSS.

## 4. Choose content formats

Content files are discovered with `contentExtensions`, which defaults to
`['.md', '.mdx']`:

| Extension | Body renderer |
| --- | --- |
| `.mdx` | `@mdx-js/mdx` compiled with Preact's JSX runtime |
| everything else | `Bun.markdown.html` |

Add another Markdown-compatible extension if one of your tools uses it:

```ts
await hummingbunBuild(
  { ...siteConfig, contentExtensions: ['.md', '.mdx', '.markdown'] },
  Template,
  plugins,
);
```

MDX supports JSX, imports, and expressions. See [MDX & Components](/mdx.html)
for a working example. The example site's `mdx.mdx` page imports a Preact
component and is rendered to static HTML during the build.

## 5. Make frontmatter yours

Extra frontmatter keys are kept. They are available in `post.frontmatter` and
copied onto the post as top-level properties, so a template can read
`post.toc` or a plugin can check `post.frontmatter.search === false`:

```md
---
title: My Page
toc: true
search: false
series: extensibility
---
```

Core fields keep their parsed meaning; unknown keys are passed through. In
the example site the TOC plugin reads `toc`, and the search plugin checks
`search`. See [Content & Frontmatter](/content.html) for the full field list
and the reserved names.

## 6. Move rendering logic into plugins

When configuration, content, and templates are not enough, pass build-time
plugins as the third argument. A plugin is a plain object with a name and any
combination of pipeline hooks:

```ts
import { hummingbunBuild } from 'hummingbun';

await hummingbunBuild(
  { ...siteConfig, ...userConfig },
  Template,
  [
    {
      name: 'my-site:banner',
      transformHtml(html) {
        return html.replace('</body>', '<div class="banner"></div></body>');
      },
    },
  ],
);
```

Multiple plugins run in order, can be asynchronous, and can transform content,
HTML, CSS, sitemaps, robots, static files, and more. The
[Plugins](/plugins.html) page explains the data shape, every hook, and the
example site's search, code-block, TOC, and math plugins.

## How the example site is wired

```text
example/
├── hummingbun.tsx          # spread config + call the build
├── site.config.ts          # base SiteConfig and ExampleSiteConfig type
├── user.config.ts          # project-specific values
├── plugins/
│   ├── index.ts            # ordered plugin array
│   ├── code-blocks.ts      # transformBody
│   ├── math.ts             # transformMarkdown + transformBody + styles + buildEnd
│   ├── search-index.ts     # transformPost + buildEnd
│   └── toc.ts              # transformPost + custom frontmatter
├── components/
│   ├── Callout.tsx         # static MDX component
│   ├── Counter.tsx         # island component
│   ├── Island.tsx          # data-island wrapper for MDX
│   └── Search.tsx          # island component
└── content/                # .md and .mdx files
```

The rest of these docs describe each layer in detail. The example site is a
working reference for all of it.
