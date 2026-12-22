---
title: Content & Frontmatter
description: Markdown, MDX, custom frontmatter, posts, pages, drafts, taxonomies, and pagination.
date: 2025-01-12
type: page
menu: main
weight: 60
toc: true
---

Every file in `contentDir` whose extension is listed in `contentExtensions`
becomes a post or a standalone page. The default extensions are `.md` and
`.mdx`. The file path relative to `contentDir`, without its extension, is used
as the slug. For example, `content/notes/hello.md` becomes
`/notes/hello.html`.

## Frontmatter

Frontmatter is parsed as YAML by default:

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

If the frontmatter block contains an `=` character it is parsed as TOML
instead. YAML is the more common choice.

Frontmatter is optional. A file with no `---` block is still rendered; its
title defaults to the slug and its whole body is used as content. This is
handy for quick notes and for content that is generated or transformed by a
plugin.

## Supported fields

| Field | Type | Behavior |
| --- | --- | --- |
| `title` | `string` | Card, page title, and menu label. Defaults to the slug. |
| `date` | `string` | Sort key (newest first) and sitemap `lastmod`. |
| `description` | `string` | Card text, meta description fallback, and excerpt source. |
| `image` | `string` | Stored on the post for templates; not used by core. |
| `authorAvatar` | `string` | Stored on the post; defaults to `site.authorAvatar`. |
| `category` / `categories` | `string` or `string[]` | Builds category listings and the category index. |
| `tags` | `string` or `string[]` | Builds tag listings and the tag index. |
| `draft` | `true` or `"true"` | The file is skipped completely. |
| `type` | `"page"` | Makes the file a standalone page instead of a post. |
| `isPage` | `true` or `"true"` | Legacy alias for `type: page`. |
| `menu` | `"main"` | On a page, adds the page to the site menu. |
| `weight` | `number` | Menu ordering for pages; higher values come first. |
| `island` | `string` | Exposed to templates as `post.island`. |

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
`menu`, `weight`, `island`, `readingTime`, `menuName`, `menuWeight`, and
`frontmatter`. Use `post.frontmatter` if you need the raw values of those
keys.

Because the post type is open, templates can read custom fields directly. A
typed cast keeps the template honest:

```tsx
const toc = post.toc as TocEntry[] | undefined;
```

The example site uses this pattern. `toc: true` opts into the TOC plugin,
`search: false` opts a page out of the search index, and both are ordinary
frontmatter fields with no core changes. See [Plugins](/plugins.html).

## Posts vs pages

**Posts** (the default):

- Appear on the paginated homepage.
- Appear in category and tag listings.
- Are included in `sitemap.xml`.
- Are sorted newest first, and receive `previous`/`next` links in
  `PostTemplate`.

**Pages** (`type: page`):

- Are written to their own `<slug>.html` file.
- Do not appear on the homepage or in taxonomy listings.
- Are included in `sitemap.xml` and can be added to the menu with
  `menu: main`.
- Are also rendered with `PostTemplate`, with `post.isPage === true`.

Both posts and pages are rendered through the same `PostTemplate` component,
so check `post.isPage` when the design should differ.

## Drafts

```md
---
title: Work in Progress
draft: true
---
```

Draft files are skipped before any HTML is generated. They are not counted in
pagination or sitemaps.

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

See [MDX & Components](/mdx.html), [Islands in Markdown & MDX](/islands-in-content.html),
and [Extending](/extending.html).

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

- `readingTime`: `max(1, ceil(words / 200))`, with HTML stripped first.
- `excerpt(post)`: the first 150 characters of plain text, available from the
  package.

## Pagination and taxonomies

The homepage and each category/tag listing are paginated by `site.pageSize`.
Page 1 is written as `index.html`; later pages use `page/<n>.html` under the
same directory:

```text
dist/index.html
dist/page/2.html
dist/categories/guide/index.html
dist/categories/guide/page/2.html
dist/tags/bun/index.html
```

The taxonomy index pages are always written at `categories/index.html` and
`tags/index.html`. Names come from `category`/`categories` and `tags`; array
values are supported.
