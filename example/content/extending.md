---
title: Extending Hummingbun
description: Advanced overview of configuration, content formats, templates, and plugins.
date: 2025-02-02
type: page
menu: main
weight: 50
toc: true
---

You do not need anything on this page to build a basic site. It is the map for
when Markdown, a few templates, and the defaults are no longer enough. If you
would like the gentler tour first, start with
[Introduction to Advanced](/introduction-to-advanced.html).

The core build is intentionally small. Everything a site needs to become
different is layered on top in this order:

1. **Configuration** — compose a base config with your own values and toggles.
2. **Content** — choose file extensions, use MDX, collections, and custom
   frontmatter.
3. **Templates** — type custom config through to your components and choose
   templates per entry.
4. **Plugins** — run build-time code at every step of the pipeline.

Each layer is optional. A site with only Markdown and a few templates works
without touching the others.

The Advanced pages cover each layer in detail:

- [Collections, Sorting & Taxonomies](/content-organization.html)
- [MDX & Components](/mdx.html)
- [Islands](/islands.html) and
  [Islands in Markdown & MDX](/islands-in-content.html)
- [Plugins](/plugins.html)
- [Generated Output & SEO](/site-output.html)
- [API Reference](/api-reference.html)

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

### Environment-specific toggles

Most behavior now has a config switch rather than an implicit default. A
preview script can opt into drafts, quiet logs, and a custom output directory
without touching content or templates:

```ts
await hummingbunBuild(
  {
    ...siteConfig,
    includeDrafts: process.env.PREVIEW === '1',
    quiet: process.env.CI === '1',
    distributionDir: process.env.PREVIEW === '1' ? 'dist-preview' : 'dist',
    generateSitemap: process.env.CI !== '1',
    generateRobotsTxt: process.env.CI !== '1',
  },
  Template,
  plugins,
);
```

A plugin's `config` hook can return the same kind of partial config when the
choice belongs in a reusable plugin.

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

### Named templates

`TemplateConfig` accepts an optional `PageTemplate` that falls back to
`PostTemplate`. Named templates live in `entryTemplates` and are selected with
`template: <name>` frontmatter:

```tsx
const Template: TemplateConfig<ExampleSiteConfig> = {
  PostTemplate: PostPage,
  PageTemplate: StaticPage,
  PostListTemplate: PostList,
  TaxonomyTemplate: TaxonomyIndex,
  NotFoundTemplate: NotFoundPage,
  entryTemplates: {
    landing: LandingPage,
  },
};
```

Template selection has three layers, from least to most dynamic:

1. **Default by kind** — posts use `PostTemplate`; pages use `PageTemplate`
   when present and otherwise fall back to `PostTemplate`.
2. **Frontmatter selection** — a file with `template: landing` uses the
   component registered under `entryTemplates.landing`. A missing named
   template throws a descriptive error.
3. **Plugin selection** — the `resolveTemplate` hook receives the currently
   selected component and the entry context (`post`, `isPage`, `templateName`,
   `collection`, `defaultTemplate`) and may return a replacement component.
   Hooks chain in plugin order; returning `undefined` keeps the current one.

This keeps a landing page or gallery layout out of the shared post template:

```ts
const plugin = definePlugin({
  name: 'site:landing',
  resolveTemplate(template, ctx) {
    if (ctx.post.frontmatter.landing === true) {
      return LandingTemplate;
    }
    return template;
  },
});
```

## 3. Turn Kinu off and choose your CSS source

Kinu is enabled by default, and `kinuStylesheetPath` is required while it is
enabled. Set `useKinu: false` to omit Kinu from the generated stylesheet and
use only your own CSS. `stylesheetPath` is also optional now:

```ts
await hummingbunBuild(
  {
    ...siteConfig,
    useKinu: false, // kinuStylesheetPath is no longer required
    stylesheetPath: undefined, // no local stylesheet to read
  },
  Template,
  plugins,
);
```

When Kinu is on, the stylesheet contains Kinu's CSS followed by
`stylesheetPath`, so your rules win on ties. When it is off, the stylesheet
contains `stylesheetPath` alone. The `styles` plugin hook can still append,
generate, or rewrite the concatenated CSS; it runs even when both sources are
absent. If the hook returns an empty string and there is no source CSS, no
stylesheet is written. Use `filenames.styles` when you need a content hash in
the output filename.

## 4. Choose content formats and renderers

Content files are discovered with `contentExtensions`, which defaults to
`['.md', '.mdx']`:

| Extension | Default body renderer |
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

Both engines are replaceable. Use `markdown.render` for a custom Markdown
renderer, and `mdx.remarkPlugins`/`mdx.rehypePlugins` to use the MDX AST
ecosystem. A full MDX replacement is available as `mdx.render`:

```ts
await hummingbunBuild(
  {
    ...siteConfig,
    markdown: {
      render: (source) => customMarkdownParser(source),
    },
    mdx: {
      remarkPlugins: [remarkMath],
      rehypePlugins: [rehypeKatex],
    },
  },
  Template,
  plugins,
);
```

This is how to add math, footnotes, or syntax highlighting without
post-processing HTML strings. Plugins can also intercept per file with
`renderMarkdown` and `renderMdx` hooks. See
[Content & Frontmatter](/content.html) and [Plugins](/plugins.html).

MDX supports JSX, imports, and expressions. See [MDX & Components](/mdx.html)
for a working example. The example site's `mdx.mdx` page imports a Preact
component and is rendered to static HTML during the build.

## 5. Make frontmatter yours

### Custom frontmatter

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
`search`. See [Content & Frontmatter](/content.html) for the core field list.

Core and control keys are reserved and are not copied as extra post
properties: `title`, `date`, `slug`, `body`, `description`, `image`,
`authorAvatar`, `category`, `categories`, `tags`, `draft`, `type`, `isPage`,
`collection`, `template`, `menu`, `weight`, `island`, `readingTime`, `menuName`,
`menuWeight`, and `frontmatter`. Use `post.frontmatter` if you need the raw
values of those keys.

### Custom frontmatter parser

The parser is configurable and hookable:

- `site.frontmatter.delimiters` accepts a string (`"+++"`) or
  `{ open, close }`. The default is `---`.
- `site.frontmatter.format` is `"auto"` (default), `"yaml"`, or `"toml"`.
- `site.frontmatter.parse` can replace splitting/parsing with a custom
  `(source, context) => { frontmatter, body } | undefined` function.
- `site.frontmatter.detect` is an optional delimiter check. Returning `false`
  treats the entire source as the body.
- The `parseFrontmatter` plugin hook runs before the configured parser and
  receives the raw source plus the content context. The first non-`undefined`
  result wins.

```ts
await hummingbunBuild(
  {
    ...siteConfig,
    frontmatter: {
      delimiters: '+++',
      parse(source, ctx) {
        // return { frontmatter, body } or undefined
      },
    },
  },
  Template,
  plugins,
);
```

The built-in parser tries YAML first and falls back to TOML when the block is
not a YAML mapping, so YAML query-string values like `?ref=twitter` no longer
trigger TOML mode.

The package also exports `parseFrontmatter(source, options)`,
`parseFrontmatterBlock(block, format)`, and `splitFrontmatter(source, delimiters)`
for custom parsers that want to reuse the built-in behavior. See
[Plugins](/plugins.html#custom-frontmatter-parser).

## 6. Add collections, taxonomy, and sorting

A content collection gives a section of content its own listing, sorting, and
previous/next chain while keeping it out of the main posts listing:

```ts
await hummingbunBuild(
  {
    ...siteConfig,
    collections: {
      docs: {
        title: 'Documentation',
        listing: { basePath: 'docs', title: 'Docs' },
        sort: { key: 'weight', order: 'asc' },
      },
    },
    taxonomies: {
      categories: false,
      tags: { title: 'Topics' },
      authors: { key: 'author', title: 'Authors' },
    },
    sort: {
      posts: { key: 'weight', order: 'asc' },
      pages: 'title',
    },
  },
  Template,
  plugins,
);

// content/install.md
// ---
// collection: docs
// weight: 1
// ---
```

`postsIndex` can similarly move the main listing to `/blog` or disable it, and
`taxonomies: []` disables taxonomy generation entirely. Plugins can register
new taxonomies and collections with hooks, reorder entries with `sort`, and
choose templates with `resolveTemplate`. See
[Collections, Sorting & Taxonomies](/content-organization.html) and
[Plugins](/plugins.html).

## 7. Move rendering logic into plugins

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
HTML, CSS, sitemaps, robots, static files, bundled island JavaScript, and more.
Plugins can also supply frontmatter parsers, renderers, templates, sorting,
taxonomies, collections, and writes outside the web root. The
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
│   ├── syntax-highlight.ts # transformBody (highlight.js)
│   ├── code-blocks.ts      # transformBody
│   ├── math.ts             # transformMarkdown + transformBody + styles + buildEnd
│   ├── search-index.ts     # transformPost + buildEnd (draft-aware, entryUrl)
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
