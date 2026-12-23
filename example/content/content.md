---
title: Content & Frontmatter
description: Markdown, MDX, frontmatter, posts, pages, collections, drafts, sorting, taxonomies, and pagination.
date: 2025-01-12
type: page
menu: main
weight: 60
toc: true
---

Every file in `contentDir` whose extension is listed in `contentExtensions`
becomes an entry. The default extensions are `.md` and `.mdx`. The file path
relative to `contentDir`, without its extension, is used as the slug. For
example, `content/notes/hello.md` becomes `/notes/hello.html` with the default
`urlStyle: "flat"`, or `/notes/hello/` with `urlStyle: "directory"`.

## Frontmatter

Frontmatter is optional. A file with no frontmatter block is still rendered;
its title defaults to the slug and its whole body is used as content. This is
handy for quick notes and for content generated or transformed by a plugin.

The built-in parser tries YAML first:

```md
---
title: Hello World
date: 2025-02-01
description: A short summary for cards and metadata
tags: [guide, bun]
categories: [notes]
image: /cover.png
authorAvatar: /avatar.png
draft: false
---

Body content goes here. It is converted to HTML with
`Bun.markdown.html` (or compiled as MDX for `.mdx` files).
```

YAML is the default. TOML is also supported and is selected automatically when
the block is not a YAML mapping. The old `=` heuristic is gone: a valid YAML
value such as `url: https://example.com/?ref=twitter` no longer triggers TOML
parsing.

```md
---
title = "TOML post"
date = 2025-02-02
tags = ["guide", "toml"]
---
```

### Frontmatter parser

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

The package also exports `parseFrontmatter(source, options)`,
`parseFrontmatterBlock(block, format)`, and
`splitFrontmatter(source, delimiters)` for custom parsers that want to reuse
the built-in behavior.

## Supported fields

| Field | Type | Behavior |
| --- | --- | --- |
| `title` | `string` | Card, page title, and menu label. Defaults to the slug. |
| `date` | `string` | Default sort key (newest first) and sitemap `lastmod`. |
| `description` | `string` | Card text, meta description fallback, and excerpt source. |
| `image` | `string` | Stored on the post for templates; not used by core. |
| `authorAvatar` | `string` | Stored on the post; defaults to `site.authorAvatar`. |
| `category` / `categories` | `string` or `string[]` | Builds category listings and the category index. |
| `tags` | `string` or `string[]` | Builds tag listings and the tag index. |
| `draft` | `true` or `"true"` | Excluded from output unless `includeDrafts` is enabled, but still visible to content hooks. |
| `type` | `"page"` | Makes the file a standalone page instead of a post. |
| `isPage` | `true` or `"true"` | Legacy alias for `type: page`. |
| `collection` | `string` | Places the entry in a named content collection. |
| `template` | `string` | Selects a named template from `templates.entryTemplates`. |
| `menu` | `"main"` | On a page, adds the page to the site menu. |
| `weight` | `number` | Sort key for pages/posts and menu ordering; higher menu values come first. |
| `island` | `string` | Exposed to templates as `post.island`. |

`collection` and `template` are now core keys, so they are parsed onto the
`Post` as `post.collection` and `post.templateName`. `draft` and `weight` are
also available as `post.draft` and `post.weight`.

## Custom frontmatter

Any frontmatter key that is not in the core table is preserved:

```md
---
title: Custom fields
toc: true
search: false
series: extensibility
---

This page uses a custom `toc` field.
```

Custom fields are available in two places:

- `post.frontmatter` contains the full parsed object.
- Each custom key is also copied onto the `Post` as a top-level property, so
  `post.toc` and `post.series` exist as well.

Core and control keys are reserved and are not copied as extra post
properties: `title`, `date`, `slug`, `body`, `description`, `image`,
`authorAvatar`, `category`, `categories`, `tags`, `draft`, `type`, `isPage`,
`collection`, `template`, `menu`, `weight`, `island`, `readingTime`, `menuName`,
`menuWeight`, and `frontmatter`. Use `post.frontmatter` if you need the raw
values of those keys.

Because the post type is open, templates can read custom fields directly. A
typed cast keeps the template honest:

```tsx
const toc = post.toc as TocEntry[] | undefined;
```

The example site uses this pattern. `toc: true` opts into the TOC plugin,
`search: false` opts a page out of the search index, and both are ordinary
frontmatter fields with no core changes. See [Plugins](/plugins.html).

## Posts, pages, and collections

**Posts** (the default):

- Appear on the main paginated listing.
- Contribute to category and tag listings.
- Are included in `sitemap.xml`.
- Receive `previous`/`next` links in `PostTemplate`.

**Pages** (`type: page`):

- Are written to their own output path.
- Do not appear on the main or collection listings.
- Are included in `sitemap.xml` and can be added to the menu with
  `menu: main`.
- Use `templates.PageTemplate` when provided, otherwise `templates.PostTemplate`.

**Collection entries** (`collection: <name>`):

- Are grouped in `ctx.collections` by collection name.
- Do not appear on the main posts listing or in taxonomies.
- Get a paginated listing by default, and previous/next links within their own
  collection.
- Are included in `sitemap.xml` unless the collection sets `sitemap: false`.
- Still use `PostTemplate`/`PageTemplate` or a per-entry template, and can be
  rendered through a custom template selected by `resolveTemplate`.

## Collections

Collections are defined in `site.collections`, either as a map or an array:

```ts
collections: {
  docs: {
    title: 'Documentation',
    listing: { basePath: 'docs', title: 'Docs', pageSize: 20 },
    sort: { key: 'weight', order: 'asc' },
    previousNext: true,
    sitemap: true,
  },
  changelog: { listing: false },
},
```

| Field | Default | Notes |
| --- | --- | --- |
| `name` | required | Matches `collection` frontmatter. |
| `title` | `name` | Default listing title. |
| `listing` | enabled | `false` skips the listing; an object customizes `basePath` (default `name`), `title`, and `pageSize` (default `site.pageSize`). |
| `sort` | `site.sort.posts` | Sort order for the collection's entries. |
| `previousNext` | `true` | Whether entries receive previous/next neighbors. |
| `sitemap` | `true` | Include entries and the listing in the sitemap. |

Content opts in with one frontmatter line:

```md
---
title: Installation
date: 2025-02-01
collection: docs
---
```

Any referenced collection must be defined in config or registered by a plugin's
`collections` hook; otherwise the build throws a descriptive error. The hook
runs after `contentLoaded`, so it can inspect `ctx.collections` and then add
definitions. Collection listings use `PostListTemplate` and the same
pagination as the main listing. Previous/next links follow the collection's
sorted order; pages rendered with `previousNext: false` receive no neighbors.

## Sorting

Configure sorting with `site.sort`:

```ts
sort: {
  posts: { key: 'weight', order: 'asc' },
  pages: 'title',
},
```

Supported keys are `date`, `title`, `weight`, `slug`, or any custom
post/frontmatter key. You can use a string key (optionally with an `-asc` or
`-desc` suffix), an object `{ key, order }` / `{ by, order }`, or a comparator
`(a, b) => number`. The default is date descending. `weight` reads the parsed
frontmatter number when present. Collection definitions can override the
sorting for their entries.

The `sort` plugin hook runs after configured sorting and before listings,
taxonomy pages, and previous/next links are generated. It receives
`{ posts, pages, collections }` and can mutate or replace them, which is how
"pinned posts" or alphabetical indexes are built. See
[Plugins](/plugins.html#sorting-and-pinning).

## Drafts

```md
---
title: Work in Progress
draft: true
---
```

Drafts are never written to the output by default. They are not counted in
pagination, taxonomies, listings, menus, or the sitemap. However, drafts now
run through the full content pipeline (`transformSource` through
`transformPost`), so plugins can inspect unfinished content while still
excluding it from the site:

- `ctx.drafts` contains every draft entry.
- `ctx.isDraft` is available in content hooks.
- `post.draft` is `true` on the `Post` returned by `transformPost`.

Set `includeDrafts: true` (or return it from a plugin's `config` hook for a
local preview) to include drafts in output and listings without editing their
frontmatter. A `transformPost` hook can also flip `post.draft` if a plugin has
its own inclusion rule.

## Markdown and MDX

`.md` bodies are rendered with `Bun.markdown.html`. `.mdx` bodies are compiled
with `@mdx-js/mdx` and rendered with Preact's JSX runtime. MDX supports JSX,
imports, and expressions; imports resolve relative to the content file. The
compiled output is static HTML, so no MDX runtime is shipped.
`@mdx-js/mdx` is already a dependency of Hummingbun, so no extra install is
needed.

```mdx
---
title: A mixed page
---

import Callout from '../components/Callout.tsx';

<Callout title="Hello">This is a Preact component.</Callout>
```

Set `contentExtensions` in the site config to add extensions. Any extension
other than `.mdx` is treated as Markdown:

```ts
await hummingbunBuild(
  { ...siteConfig, contentExtensions: ['.md', '.mdx', '.markdown'] },
  Template,
);
```

### Replacing the renderers

The Markdown and MDX engines are replaceable:

```ts
markdown: {
  render(source, ctx) {
    return myMarkdownParser(source);
  },
},
mdx: {
  remarkPlugins: [remarkMath],
  rehypePlugins: [rehypeKatex],
  render(source, ctx) {
    // optional full replacement for @mdx-js/mdx
  },
},
```

The render context contains `path`, `extension`, `slug`, `absolutePath`, and
`frontmatter`. Plugins can also supply per-file `renderMarkdown` and
`renderMdx` hooks; the first hook returning a string wins. `transformMarkdown`
still runs before the renderer and `transformBody` runs after it. This lets
you pass ecosystem remark/rehype plugins to MDX instead of rewriting HTML
strings.

See [MDX & Components](/mdx.html), [Islands in Markdown & MDX](/islands-in-content.html),
and [Extending](/extending.html).

## Reading time

Reading time is calculated from the stripped body HTML:

```text
readingTime = max(1, ceil(words / readingTimeWpm))
```

Set `readingTimeWpm` in the site config to change the default 200 words per
minute. Code-heavy tutorials, non-English content, and long-form articles can
tune this without replacing the core calculation. Plugins can still overwrite
`post.readingTime` in `transformPost`.

## Trust and safety

Hummingbun treats content, templates, and plugins as trusted build-time code.

- Markdown keeps raw HTML. Scripts, iframes, or event handlers in content are
  written to the page.
- MDX is evaluated during the build. It can import modules and run JavaScript.
- Plugins run during the build with your process's file access.
- `post.body` is inserted into templates as HTML, not sanitized.
- Island props and emitted files such as `search-index.json` are public in the
  final site.

Do not build content or plugins from untrusted authors without sanitizing them
first. Never put secrets in content, config, or island props.

## Markdown and raw HTML

Bodies are rendered with `Bun.markdown.html` (for `.md`). Raw HTML in Markdown
is preserved, which is how the island markup on the [Islands](/islands.html)
page is added. Tables, fenced code blocks, lists, and links are supported.

Hummingbun also derives:

- `post.readingTime` using `readingTimeWpm`, with HTML stripped first.
- `excerpt(post)`: the first 150 characters of plain text, available from the
  package.

## Pagination and taxonomies

The main listing, each collection listing, and each category/tag listing are
paginated by `site.pageSize` unless overridden. Page 1 is written as
`index.html`; later pages use `page/<n>.html` under the same directory:

```text
dist/index.html
dist/page/2.html
dist/docs/index.html
dist/docs/page/2.html
dist/categories/guide/index.html
dist/categories/guide/page/2.html
dist/tags/bun/index.html
```

Use `postsIndex` to move or disable the main listing, and `taxonomies` to
disable categories/tags or add custom taxonomies. The taxonomy index pages are
written at `<name>/index.html` for every enabled taxonomy. Names come from the
configured `key` (default `category`/`categories` and `tags`); scalar and array
values are both supported.

Entry output paths follow `site.urlStyle`: `<slug>.html` by default, or
`<slug>/index.html` when set to `"directory"`. Use `entryUrl(post.slug, site)`
in templates so links match the chosen style. See
[Configuration](/configuration.html#urls-and-generated-filenames) and
[Generated Output & SEO](/site-output.html).
