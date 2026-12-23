---
title: Generated Output & SEO
description: Advanced reference for what Hummingbun writes to the distribution directory.
date: 2025-01-15
type: page
menu: main
weight: 20
toc: true
---

This is a reference for the generated site. You can build and publish without
reading it; come back when you need to change output paths, SEO files, or
plugin-emitted artifacts.

After a successful build, the distribution directory contains the complete
static site. For the example site it looks roughly like this:

```text
dist/
├── index.html
├── page/2.html
├── what-is-hummingbun.html
├── getting-started.html
├── mdx.html
├── extending.html
├── plugins.html
├── islands-in-content.html
├── hummingbun-2-1-0.html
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
├── search-index.json
├── favicon.png
├── fonts/
│   ├── ubuntu-400.woff2
│   ├── ubuntu-500.woff2
│   ├── ubuntu-700.woff2
│   ├── ubuntu-mono-400.woff2
│   ├── ubuntu-mono-700.woff2
│   ├── Ubuntu-Font-Licence.txt
│   └── KaTeX_*.woff2
└── islands.js
```

## HTML files

- `index.html` — page 1 of the main post listing. Disable it with
  `postsIndex: false` or move it with `postsIndex: { basePath: 'blog' }`.
- `page/<n>.html` — later pages of a listing. Later pages live under the
  listing's base path, e.g. `blog/page/2.html` or `docs/page/2.html`.
- `<slug>.html` — one file per post, page, and collection entry with the
  default `urlStyle: "flat"`. With `urlStyle: "directory"` these become
  `<slug>/index.html` and their URLs become `/<slug>/`.
- `404.html` — rendered with `NotFoundTemplate`. Omit `NotFoundTemplate` or
  set `generate404: false` to skip it; `filenames.notFound` changes the path.
- `<taxonomy>/index.html` — one index per enabled taxonomy, e.g.
  `categories/index.html`, `tags/index.html`, or `authors/index.html`.
- `<taxonomy>/<name>/index.html` — paginated listings for each taxonomy
  value. Taxonomy pages always use directory-style output.
- `<collection>/index.html` — default listing for a collection when its
  `listing` is enabled.

Listings use `PostListTemplate`; posts, pages, and collection entries use
`PostTemplate`/`PageTemplate` or a per-entry template; the 404 page uses
`NotFoundTemplate`.

## Pagination

`pageSize` controls the main listing and taxonomy listings. A collection or
`postsIndex` can override it with `pageSize`. Page 1 is written as
`index.html`; later pages use `page/<n>.html` under the same directory. Set
`postsIndex: false` to emit no main listing at all.

## Sitemap

When `generateSitemap` is not `false`, the build writes the sitemap to
`filenames.sitemap` (default `sitemap.xml`). It includes:

- The main listing (at its configured `basePath`) when enabled, with
  `priority` 1.0.
- Every post and collection entry (`priority` 0.8).
- Every standalone page (`priority` 0.6).
- Every enabled collection's listing (`priority` 0.6).
- The index page and value listings of every enabled taxonomy (`priority`
  0.5).

It does not include `404.html` or additional pagination URLs (`page/2.html`,
etc.). Disabled taxonomies and collections with `sitemap: false` are omitted,
and custom taxonomy names are included automatically. Entry URLs follow
`urlStyle`; listing and taxonomy URLs use trailing slashes.

A plugin's `sitemap` hook can add, remove, or rewrite structured entries before
XML serialization. If `generateSitemap` is `false`, the hook does not run.

## Robots

When `generateRobotsTxt` is not `false`, `robots.txt` disallows a list of AI
crawlers (GPTBot, ClaudeBot, CCBot, PerplexityBot, and others), allows the rest
of the site, and points to `<siteUrl>/<filenames.sitemap>`. Set
`generateSitemap: false` and no `Sitemap:` line is emitted. `filenames.robotsTxt`
changes the output path.

The block list lives in `src/buildRobotsTxt.tsx` in the library. A plugin can
rewrite the final text with the `robotsTxt` hook, or a custom pipeline can
call the exported `buildRobotsTxt` helper with its own `transform` callback.
If `generateRobotsTxt` is `false`, the hook does not run.

## Styles and static files

- Stylesheet — `kinuStylesheetPath` followed by `stylesheetPath` when
  `useKinu` is `true` (the default), or `stylesheetPath` alone when it is
  `false`. Either input is optional. The `styles` plugin hook runs on the
  concatenated text before writing; when the result is non-empty it is written
  to `filenames.styles` (default `styles.css`). If there is no CSS and no hook
  produces CSS, no stylesheet is written.
- Static files — every file in `staticDir` is copied to the same relative path
  under `distributionDir`. Set `copyStatic: false` or omit `staticDir` to skip
  the scan and copy pass. `transformStaticFile` hooks can transform, rename, or
  skip an individual file, but they are not called at all when the pass is
  skipped.
- Island artifacts — bundled to the filename derived from the entrypoint
  basename, e.g. `islands.tsx` → `islands.js`. Set `site.islandBuild` to
  override Bun options such as `minify`, `sourcemap`, or `splitting`. Each
  emitted artifact passes through `transformBundledIsland` before it is
  written.

The example `Page.tsx` links the stylesheet using
`asset(outputFileName(site, 'styles'))`, so custom filenames keep working.

## Files emitted by plugins

Plugins can write extra artifacts with `ctx.emitFile(path, content)`. The
example site uses this for:

- `search-index.json` — generated by the search plugin for the sidebar search
  island.
- `fonts/KaTeX_*.woff2` — emitted by the math plugin alongside the KaTeX CSS
  it appends to the stylesheet.

The paths passed to `emitFile` are relative to `distributionDir`. The build
rejects paths that would escape the output directory.

For reports, caches, or deployment manifests outside the web root, configure
`extraOutputDirs` and use `ctx.emitFileTo(directory, path, content)`:

```ts
await hummingbunBuild(
  { ...siteConfig, extraOutputDirs: ['reports'] },
  Template,
  [
    {
      name: 'site:manifest',
      async buildEnd(ctx) {
        await ctx.emitFileTo(
          'reports',
          'manifest.json',
          JSON.stringify({ posts: ctx.posts.length }, null, 2),
        );
      },
    },
  ],
);
```

Only `distributionDir` and the directories listed in `extraOutputDirs` are
approved; traversal and unapproved paths are rejected.

## Build logging

The build prints `Build completed in <seconds>s` to stdout by default. Use
`quiet: true` to suppress it, or provide `logger: { log(message) }` (or a
function) to route the message elsewhere. Hooks still run when quiet is
enabled.

## What is not built in

- **RSS/Atom feeds**: `rssUrl` is a reserved config field, but no feed writer
  exists. A plugin's `buildEnd` hook can emit a feed with `ctx.emitFile`, or
  add a custom build script.
- **Automatic output cleaning**: the build overwrites files but does not delete
  stale ones. Remove `dist/` when you delete or rename content.
- **Taxonomy entries for pages or collections**: only posts contribute to
  category/tag/custom taxonomy listings.
- **Automatic collection definitions**: a referenced collection must be
  defined or registered by a plugin, otherwise the build throws.
