---
title: Generated Output & SEO
description: What Hummingbun writes to the distribution directory.
date: 2025-01-15
type: page
menu: main
weight: 30
---

After a successful build, the distribution directory contains the complete
static site. For the example site it looks roughly like this:

```text
dist/
├── index.html
├── page/2.html
├── what-is-hummingbun.html
├── getting-started.html
├── 404.html
├── categories/
│   ├── index.html
│   ├── guides/index.html
│   └── notes/index.html
├── tags/
│   ├── index.html
│   └── guide/index.html
├── sitemap.xml
├── robots.txt
├── styles.css
├── main.css
├── favicon.png
├── fonts/
│   ├── ubuntu-400.woff2
│   ├── ubuntu-500.woff2
│   ├── ubuntu-700.woff2
│   ├── ubuntu-mono-400.woff2
│   ├── ubuntu-mono-700.woff2
│   └── Ubuntu-Font-Licence.txt
└── islands.js
```

## HTML files

- `index.html` — page 1 of the homepage post listing.
- `page/<n>.html` — later pages of the homepage listing. Only emitted when
  there is more than one page.
- `<slug>.html` — one file per post and standalone page.
- `404.html` — rendered with `NotFoundTemplate`.
- `categories/index.html`, `tags/index.html` — taxonomy indexes.
- `categories/<name>/index.html`, `tags/<name>/index.html` — paginated
  listings for each taxonomy value.

Listings use `PostListTemplate`; posts, pages, and 404 use the remaining
templates.

## Sitemap

`sitemap.xml` includes:

- The homepage.
- Every post (`priority` 0.8).
- Every standalone page (`priority` 0.6).
- The category and tag index pages, and each category/tag listing.

It does not include `404.html` or the additional pagination URLs
(`page/2.html`, etc.). Taxonomy URLs are written with trailing slashes.

## Robots

`robots.txt` disallows a list of AI crawlers (GPTBot, ClaudeBot, CCBot,
PerplexityBot, and others), allows the rest of the site, and points to
`<siteUrl>/sitemap.xml`.

The block list lives in `src/buildRobotsTxt.tsx` in the library. A site that
embeds Hummingbun can customize the behavior by writing its own file after the
build, or by calling the exported `buildRobotsTxt` helper in a custom
pipeline.

## Styles and static files

- `styles.css` — `kinuStylesheetPath` followed by `stylesheetPath`.
- Every file in `staticDir` — copied to the same relative path under
  `distributionDir`. This is why `static/main.css`, `static/favicon.png`, and
  the self-hosted Ubuntu fonts in `static/fonts/` appear in the output even
  though the example `Page.tsx` only links `/styles.css`.
- Island entrypoints — bundled to `<entrypoint basename>.js`.

## What is not built in

- **RSS/Atom feeds**: `rssUrl` is a reserved config field, but no feed writer
  exists. Add one in a custom build script if needed.
- **Automatic output cleaning**: the build overwrites files but does not delete
  stale ones. Remove `dist/` when you delete or rename content.
- **Taxonomy entries for pages**: only posts contribute to category and tag
  listings.
