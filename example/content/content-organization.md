---
title: Collections, Sorting & Taxonomies
description: Advanced content organization with collections, custom sorting, and taxonomies.
date: 2025-02-05
type: page
menu: main
weight: 40
toc: true
---

A basic site publishes all posts on one listing and sorts them by date. Once
you have more content, this page covers the optional ways to organize it:
collections, custom sorting, taxonomies, and the main posts listing.

Everything here is configured in `site.collections`, `site.sort`,
`site.taxonomies`, and `site.postsIndex`. None of it is required for a site
that uses the defaults.

## Collections

A content collection gives a section of content its own listing, sorting, and
previous/next chain while keeping it out of the main posts listing. Collections
are defined in `site.collections`, either as a map or an array:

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

Collection entries:

- Are grouped in `ctx.collections` by collection name.
- Do not appear on the main posts listing or in taxonomies.
- Get a paginated listing by default, and previous/next links within their own
  collection.
- Are included in `sitemap.xml` unless the collection sets `sitemap: false`.
- Still use `PostTemplate`/`PageTemplate` or a per-entry template, and can be
  rendered through a custom template selected by `resolveTemplate`.

Any referenced collection must be defined in config or registered by a plugin's
`collections` hook; otherwise the build throws a descriptive error. The hook
runs after `contentLoaded`, so it can inspect `ctx.collections` and then add
definitions. See [Plugins](/plugins.html#registering-taxonomies-and-collections).

## Sorting

Configure sorting with `site.sort`:

```ts
sort: {
  posts: { key: 'weight', order: 'asc' },
  pages: 'title',
},
```

- A string key sorts by `date`, `title`, `weight`, `slug`, or any custom
  post/frontmatter key. A `-asc` or `-desc` suffix is also accepted.
- `{ key, order }` and `{ by, order }` are equivalent. `order` is `"asc"` or
  `"desc"`.
- A comparator receives two posts and returns a negative, zero, or positive
  number.
- Unspecified order defaults to descending for `date` and `weight`, and
  ascending for other keys. Posts and pages both default to date descending.
- Collection definitions can override the sorting for their entries.

The `sort` plugin hook runs after configured sorting and before listings,
taxonomy pages, and previous/next links are generated. It receives
`{ posts, pages, collections }` and can mutate or replace them, which is how
"pinned posts" or alphabetical indexes are built. See
[Plugins](/plugins.html#sorting-and-pinning).

## Taxonomies

Taxonomies read values from posts. Pages and collection entries do not
contribute to taxonomy listings.

An object form is merged over the built-in `categories` and `tags`; `false`
disables a built-in taxonomy. An array form is the complete list, so
`taxonomies: []` disables all taxonomy generation.

```ts
taxonomies: {
  categories: false,
  tags: { title: 'Topics' },
  authors: { key: 'author', title: 'Authors' },
},
```

| Option | Default | Notes |
| --- | --- | --- |
| `name` | required | Output directory and default post property, e.g. `authors`. |
| `key` | `name` | Post property or frontmatter key that holds the values. |
| `title` | `name` | Human-readable title passed to `TaxonomyTemplate`. |
| `enabled` | `true` | Set to `false` to keep a definition registered but skip its pages and sitemap entries. |

Disabling a taxonomy skips its index, its value listings, and its sitemap
entries. Custom taxonomy names become output directories such as
`authors/ada/index.html`; the same pagination and `PostListTemplate` used by
categories and tags apply. Plugins can add definitions through the
`taxonomies` hook as well.

## Main posts listing

`postsIndex` controls the paginated listing that normally writes the site's
root `index.html`. It accepts a boolean or an object:

```ts
postsIndex: false, // no paginated posts listing at all
postsIndex: { basePath: 'blog', title: 'Blog', pageSize: 10 },
```

| Option | Default | Notes |
| --- | --- | --- |
| `basePath` | `""` | Directory for the listing. `blog` writes `blog/index.html` and `blog/page/2.html`. |
| `title` | `"Posts"` | Title passed to `PostListTemplate`. |
| `pageSize` | `site.pageSize` | Cards per page for this listing. |

Disabling or moving the listing leaves the root `index.html` free for your own
homepage content or a plugin. The sitemap follows the listing's `basePath`, and
when the listing is disabled no listing URL is added to the sitemap.

## Pagination and output paths

The main listing, each collection listing, and each taxonomy listing are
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

Taxonomy index pages are written at `<name>/index.html` for every enabled
taxonomy. Listing and taxonomy paths always use directory-style output,
independent of `urlStyle`.

Entry output paths follow `site.urlStyle`: `<slug>.html` by default, or
`<slug>/index.html` when set to `"directory"`. Use `entryUrl(post.slug, site)`
in templates so links match the chosen style. See
[Configuration](/configuration.html#urls-and-generated-filenames) and
[Generated Output & SEO](/site-output.html).
