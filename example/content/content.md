---
title: Content & Frontmatter
description: Markdown fields, posts, pages, drafts, taxonomies, and pagination.
date: 2025-01-12
type: page
menu: main
weight: 60
---

Every Markdown file in `contentDir` becomes either a post or a standalone
page. The file path relative to `contentDir`, without `.md`, is used as the
slug. For example, `content/notes/hello.md` becomes `/notes/hello.html`.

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
`Bun.markdown.html`.
```

If the frontmatter block contains an `=` character it is parsed as TOML
instead. YAML is the more common choice.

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

## Markdown and raw HTML

Bodies are rendered with `Bun.markdown.html`. Raw HTML in Markdown is preserved,
which is how the island markup on the [Islands](/islands.html) page is added.
Tables, fenced code blocks, lists, and links are supported.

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
