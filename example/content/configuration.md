---
title: Configuration
description: Every field accepted by hummingbunBuild and how to extend it.
date: 2025-01-11
type: page
menu: main
weight: 70
toc: true
---

`hummingbunBuild(site, templates, plugins?)` takes a `SiteConfig` object, a
`TemplateConfig` object, and an optional array of plugins. Paths are resolved
relative to the current working directory, so run the build from the site root.

`SiteConfig` is extensible. Extra keys are valid and are passed to templates
and plugins; use the generic form, `SiteConfig<{ ... }>`, when you want those
keys typed. The [Extending](/extending.html) page walks through composing a
base config with project-specific values.

## Core fields

Every core field is required unless marked optional. Additional fields are
allowed.

| Field | Type | Notes |
| --- | --- | --- |
| `title` | `string` | Site name, used in titles and headers. |
| `subtitle` | `string` | Short tagline passed to templates. |
| `description` | `string` | Default meta description. |
| `copyright` | `string` | Footer text. |
| `orgName` | `string` | Carried for templates; not rendered by core. |
| `authorAvatar` | `string` | Fallback for a post's `authorAvatar` frontmatter. |
| `authorName` | `string` | Used by the example template's SEO metadata. |
| `authorUrl` | `string` | Carried for templates; not rendered by core. |
| `language` | `string` | `lang` attribute on the `<html>` element. |
| `googleSiteVerification` | `string` | Example `Head` emits the meta tag when non-empty. |
| `bingSiteVerification` | `string` | Carried for templates; not rendered by core. |
| `rssUrl` | `string` | Optional, reserved for templates. There is no built-in RSS writer. |
| `menu` | `{ name, url }[]` | Base navigation. Pages with `menu: main` are appended and sorted by `weight` descending unless `mergePageMenu` is `false`. |
| `pageSize` | `number` | Default cards per paginated listing. Must be at least 1. |
| `siteUrl` | `string` | Absolute site origin, used for canonical URLs, Open Graph tags, sitemap, and robots file. Avoid a trailing slash. |
| `contentDir` | `string` | Directory scanned for content files. |
| `distributionDir` | `string` | Output directory, usually `dist`. |
| `staticDir` | `string` | Optional. Files are copied into `distributionDir`, preserving relative paths. Omit it to skip static copying. |
| `stylesheetPath` | `string` | Optional. CSS file read at build time. Omit it to skip reading a stylesheet. |

## Feature toggles

Every toggle has a default that preserves the original behavior.

| Field | Default | Notes |
| --- | --- | --- |
| `includeDrafts` | `false` | Include `draft: true` entries in output, listings, and the sitemap. |
| `generateSitemap` | `true` | Write the sitemap. |
| `generateRobotsTxt` | `true` | Write the robots file. |
| `generate404` | `true` | Render `NotFoundTemplate` to the 404 output path. Also skipped automatically when `NotFoundTemplate` is omitted. |
| `copyStatic` | `true` | Scan and copy `staticDir`. Skipped automatically when `staticDir` is omitted. |
| `mergePageMenu` | `true` | Merge pages with `menu: main` into `site.menu`. Set to `false` to keep only the configured menu items. |
| `quiet` | `false` | Suppress the build-duration message on stdout. |
| `logger` | `console.log` | Custom logger: either `{ log(message) }` or `(message) => void`. Ignored when `quiet` is `true`. |

```ts
await hummingbunBuild(
  {
    // ...core fields...
    includeDrafts: process.env.PREVIEW === '1',
    generateSitemap: false,
    generateRobotsTxt: false,
    quiet: true,
  },
  Template,
  plugins,
);
```

Drafts are still processed through content hooks even when `includeDrafts` is
`false`. That lets a spellcheck or link-checker plugin inspect unfinished
content through `ctx.drafts`, `ctx.isDraft`, and `post.draft` without writing
the draft to the site. See [Content & Frontmatter](/content.html#drafts).

## Content, collections, and sorting

| Field | Default | Notes |
| --- | --- | --- |
| `contentExtensions` | `['.md', '.mdx']` | Extensions scanned in `contentDir`. `.mdx` renders as MDX; other extensions render as Markdown. |
| `readingTimeWpm` | `200` | Words per minute used to compute `post.readingTime`. Must be greater than 0. |
| `sort` | date descending | `{ posts?, pages? }` sorting. See below. |
| `collections` | none | Named content collections. See [Content & Frontmatter](/content.html#collections). |
| `postsIndex` | enabled at the root | Configure or disable the paginated posts listing. |
| `taxonomies` | `categories` and `tags` | Disable built-in taxonomies or register custom ones. |

### Main posts listing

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

### Taxonomies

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

### Sorting

`sort.posts` and `sort.pages` accept a property name, an object, or a custom
comparator:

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

Collections can override `sort` per collection. The `sort` plugin hook runs
after configured sorting and can reorder the final arrays before previous/next
links and listings are generated.

## Rendering and frontmatter

| Field | Notes |
| --- | --- |
| `frontmatter.format` | `"auto"` (default), `"yaml"`, or `"toml"`. `auto` parses YAML first and falls back to TOML only when the block is not a YAML mapping, so YAML values containing `=` (such as query-string URLs) are safe. |
| `frontmatter.delimiters` | A delimiter string such as `"+++"`, or `{ open, close }`. Defaults to `---`. |
| `frontmatter.parse` | Custom `(source, context) => { frontmatter, body } \| undefined` parser. |
| `frontmatter.detect` | Optional delimiter check: return `false` to treat the whole file as body. |
| `markdown.render` | Replace `Bun.markdown.html` with `(source, context) => html`. |
| `mdx.remarkPlugins` | Remark plugins passed to `@mdx-js/mdx` evaluation. |
| `mdx.rehypePlugins` | Rehype plugins passed to `@mdx-js/mdx` evaluation. |
| `mdx.render` | Replace MDX evaluation with `(source, context) => html`. |

The render callback context contains `path`, `extension`, `slug`,
`absolutePath`, and the parsed `frontmatter`. Plugins can override per file
with `parseFrontmatter`, `renderMarkdown`, and `renderMdx` hooks. See
[Content & Frontmatter](/content.html#frontmatter-parser) and
[Plugins](/plugins.html).

Custom frontmatter parser example:

```ts
frontmatter: {
  delimiters: '+++',
  parse(source, ctx) {
    if (!source.startsWith('+++')) return;
    // return { frontmatter: {...}, body: '...' }
  },
},
```

The `parseFrontmatter` plugin hook runs first; then the configured
`frontmatter.parse`; then the built-in parser. The exported
`parseFrontmatter(source, options)` helper reuses the built-in parser.

## URLs and generated filenames

| Field | Default | Notes |
| --- | --- | --- |
| `urlStyle` | `"flat"` | `flat` writes `<slug>.html`; `directory` writes `<slug>/index.html`. Menu and sitemap URLs follow the same style. |
| `filenames.styles` | `"styles.css"` | Generated stylesheet path, relative to `distributionDir`. |
| `filenames.notFound` | `"404.html"` | Generated 404 path. |
| `filenames.sitemap` | `"sitemap.xml"` | Generated sitemap path. |
| `filenames.robotsTxt` | `"robots.txt"` | Generated robots path. |

```ts
urlStyle: 'directory',
filenames: {
  styles: 'assets/site.a1b2c3.css',
  notFound: '404/index.html',
  sitemap: 'meta/sitemap.xml',
  robotsTxt: 'meta/robots.txt',
},
```

Filenames are relative to `distributionDir`, may contain subdirectories, and
are validated against path traversal. The robots file points at the configured
sitemap filename, and templates can resolve the same names with
`outputFileName(site, 'styles')` (or `'notFound'`, `'sitemap'`,
`'robotsTxt'`). Use `entryUrl(post.slug, site)` for entry links and
`listingUrl(basePath)` for listing links so they follow `urlStyle`.

## Islands and build overrides

`islandEntrypoints` lists client entrypoints bundled for islands. The bundle
defaults remain `target: "browser"` and `minify: true`, but `islandBuild` can
override Bun's bundler options:

```ts
islandBuild: {
  minify: false,
  sourcemap: 'external',
  splitting: true,
},
```

Entrypoints, output directory, naming, root, and write mode stay controlled by
Hummingbun. Every emitted artifact (JavaScript, chunks, source maps, assets)
passes through the `transformBundledIsland` hook before it is written, so a
plugin can add license banners or wrappers. See
[Plugins](/plugins.html#hooks).

`extraOutputDirs` approves additional directories for
`ctx.emitFileTo(directory, path, content)`. It does not relax `ctx.emitFile`,
which always writes inside `distributionDir`.

## Kinu

Kinu is on by default. With `useKinu: true` (or omitted),
`kinuStylesheetPath` is required and the generated stylesheet contains Kinu's
stylesheet followed by `stylesheetPath`. Your CSS comes last and wins on equal
specificity.

To build without Kinu, set `useKinu: false` and leave out
`kinuStylesheetPath`:

```ts
await hummingbunBuild(
  {
    // ...other configuration...
    useKinu: false,
    stylesheetPath: 'static/main.css',
  },
  Template,
);
```

`stylesheetPath` is optional as well. When neither Kinu nor `stylesheetPath`
produces CSS, no stylesheet file is written. The `styles` plugin hook still
runs on the empty string, so a plugin can generate CSS from another source.
When it returns an empty string, no stylesheet is written.

In a normal project both packages live in the project's own `node_modules`, so
`node_modules/kinu/dist/index.css` works. The example lives in a Bun workspace
whose dependencies are hoisted to the repository root, so its config uses
`../node_modules/kinu/dist/index.css`. Paths are always resolved from the
directory where you run the build.

## How menu entries are collected

1. Start with the `menu` array from the config.
2. Scan `contentDir` for files matching `contentExtensions`.
3. Unless `mergePageMenu` is `false`, append `{ name: title, url }` for every
   page with `type: page` and `menu: main`. The URL follows `urlStyle`, so
   `about.md` becomes `/about.html` or `/about/`.
4. Sort the appended page entries by `weight` descending.
5. Run the `menu` plugin hooks, which may replace the final array.

The build copies the menu before appending, so calling `hummingbunBuild` twice
in the same process does not duplicate entries. The caller's config object is
never mutated: plugin `config` hooks and generated menu/page updates apply to a
build-local copy.

## Directory and menu example

```ts
import { hummingbunBuild } from 'hummingbun';
import Template from './template';
import { plugins } from './plugins';

await hummingbunBuild(
  {
    // ...title, description, author fields...
    siteUrl: 'https://example.com',
    contentDir: 'content',
    staticDir: 'static',
    distributionDir: 'dist',
    useKinu: true,
    kinuStylesheetPath: 'node_modules/kinu/dist/index.css',
    stylesheetPath: 'static/main.css',
    contentExtensions: ['.md', '.mdx'],
    menu: [{ name: 'Home', url: '/' }],
    pageSize: 10,
    islandEntrypoints: ['islands.tsx'],
    postsIndex: { basePath: '', title: 'Posts' },
    taxonomies: { categories: true, tags: true },
    urlStyle: 'flat',
  },
  Template,
  plugins,
);
```

`pageSize` controls the main listing, collection listings, and every
category/tag listing unless a listing overrides it. With `pageSize: 2` and
three posts, the build emits `dist/index.html` plus `dist/page/2.html`.

## What the build reads and writes

- Reads every file under `contentDir` whose extension is in
  `contentExtensions`. Frontmatter is optional and parsed with the configured
  parser.
- Reads `stylesheetPath` when set, and reads `kinuStylesheetPath` only when
  `useKinu !== false`.
- Scans `staticDir` only when `copyStatic !== false` and `staticDir` is set.
- Bundles each island entrypoint with Bun's browser target and the
  `islandBuild` overrides.
- Writes posts, pages, and collection entries at the `urlStyle` path, the paginated main
  listing at `postsIndex.basePath` (unless disabled), collection listings,
  taxonomy pages (unless disabled), the 404 page (unless disabled or no
  template), the sitemap and robots file (unless disabled), the stylesheet
  (when CSS exists), static files, island artifacts, and anything a plugin
  emits.
- Runs plugin hooks at each stage. See [Plugins](/plugins.html).

The output directory is not cleared automatically. Remove old files when you
delete or rename content.
