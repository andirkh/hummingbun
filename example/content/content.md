---
title: Content & Frontmatter
description: Markdown, frontmatter, posts, pages, and drafts.
date: 2025-01-12
type: page
menu: main
weight: 80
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
handy for quick notes.

YAML is the default:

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

TOML is also supported and is selected automatically when the block is not a
YAML mapping:

```md
---
title = "TOML post"
date = 2025-02-02
tags = ["guide", "toml"]
---
```

The frontmatter delimiter defaults to `---`. Custom delimiters, custom parsers,
and the plugin `parseFrontmatter` hook are covered in
[Extending Hummingbun](/extending.html#custom-frontmatter-parser).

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

`collection` and `template` are parsed onto the `Post` as `post.collection`
and `post.templateName`. `draft` and `weight` are available as `post.draft`
and `post.weight`.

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

Templates can read those fields directly. A typed cast keeps the template
honest:

```tsx
const toc = post.toc as TocEntry[] | undefined;
```

Reserved core keys and the raw frontmatter rules are listed in
[Extending Hummingbun](/extending.html#custom-frontmatter). For an example,
the TOC plugin reads `toc` and the search plugin checks `search`; see
[Plugins](/plugins.html).

## Posts and pages

**Posts** (the default):

- Appear on the main paginated listing.
- Contribute to category and tag listings.
- Are included in `sitemap.xml`.
- Receive `previous`/`next` links in `PostTemplate`.

**Pages** (`type: page`):

- Are written to their own output path.
- Do not appear on the main posts listing.
- Are included in `sitemap.xml` and can be added to the menu with
  `menu: main`.
- Use `templates.PageTemplate` when provided, otherwise `templates.PostTemplate`.

Collections are an optional way to group; they do not affect the basic post and
page behavior above. See
[Collections, Sorting & Taxonomies](/content-organization.html#collections)
when you are ready for them.

## Drafts

```md
---
title: Work in Progress
draft: true
---
```

Drafts are never written to the output by default. They are not counted in
pagination, taxonomies, listings, menus, or the sitemap.

Set `includeDrafts: true` to include drafts in output and listings without
editing their frontmatter. Drafts still run through the content pipeline, so
plugins can inspect unfinished content; see
[Plugins](/plugins.html#draft-aware-content-hooks) for the plugin-side hooks
(`ctx.drafts`, `ctx.isDraft`, and `post.draft`).

## Markdown, MDX, and raw HTML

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

Raw HTML in Markdown is preserved. Tables, fenced code blocks, lists, and links
are supported. To import components, use MDX; see
[MDX & Components](/mdx.html) and
[Islands in Markdown & MDX](/islands-in-content.html).

Hummingbun also derives `post.readingTime` from the stripped body HTML, and
exports `excerpt(post)` for the first 150 plain-text characters.

## Pagination

The main listing and each collection or taxonomy listing are paginated by
`site.pageSize` unless overridden. Page 1 is written as `index.html`; later
pages use `page/<n>.html` under the same directory:

```text
dist/index.html
dist/page/2.html
dist/categories/guide/index.html
dist/categories/guide/page/2.html
```

Moving or disabling the main listing, plus custom taxonomy pagination, is
covered in [Collections, Sorting & Taxonomies](/content-organization.html).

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

## Where to go next

- [Collections, Sorting & Taxonomies](/content-organization.html) — grouping,
  custom listings, and optional ordering.
- [MDX & Components](/mdx.html) — importing components into content.
- [Extending Hummingbun](/extending.html) — custom frontmatter parsers and
  renderers.
- [Templates](/templates.html) — how entries become pages.
