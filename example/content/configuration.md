---
title: Configuration
description: The core fields accepted by hummingbunBuild.
date: 2025-01-11
type: page
menu: main
weight: 90
toc: true
---

`hummingbunBuild(site, templates, plugins?)` takes a `SiteConfig` object, a
`TemplateConfig` object, and an optional array of plugins. Paths are resolved
relative to the current working directory, so run the build from the site root.

A basic site needs the core fields below, plus `kinuStylesheetPath` unless it
sets `useKinu: false`. Everything else is optional and is covered in the
[Advanced section](/introduction-to-advanced.html) when you need it.

`SiteConfig` is extensible. Extra keys are valid and are passed to templates
and plugins; use the generic form, `SiteConfig<{ ... }>`, when you want those
keys typed. See [Extending Hummingbun](/extending.html) for that pattern.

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

```ts
await hummingbunBuild(
  {
    // ...core fields...
    includeDrafts: process.env.PREVIEW === '1',
    generateSitemap: false,
    generateRobotsTxt: false,
  },
  Template,
  plugins,
);
```

Drafts are still processed through content hooks even when `includeDrafts` is
`false`. See [Content & Frontmatter](/content.html#drafts) for the basics and
[Plugins](/plugins.html#draft-aware-content-hooks) for the hook details.

## Content options

| Field | Default | Notes |
| --- | --- | --- |
| `contentExtensions` | `['.md', '.mdx']` | Extensions scanned in `contentDir`. `.mdx` renders as MDX; other extensions render as Markdown. |
| `readingTimeWpm` | `200` | Words per minute used to compute `post.readingTime`. Must be greater than 0. |

Collections, sorting, taxonomies, and the main listing are optional content
organization features. See
[Collections, Sorting & Taxonomies](/content-organization.html).

## Styles with Kinu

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
produces CSS, no stylesheet file is written. Plugins can still generate CSS
through the `styles` hook.

In a normal project both packages live in the project's own `node_modules`, so
`node_modules/kinu/dist/index.css` works. The example lives in a Bun workspace
whose dependencies are hoisted to the repository root, so its config uses
`../node_modules/kinu/dist/index.css`. Paths are always resolved from the
directory where you run the build.

## URLs and generated filenames

| Field | Default | Notes |
| --- | --- | --- |
| `urlStyle` | `"flat"` | `flat` writes `<slug>.html`; `directory` writes `<slug>/index.html`. Menu links and sitemap entry URLs follow the same style. |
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
`'robotsTxt'`). Use `entryUrl(post.slug, site)` for entry links so they follow
`urlStyle`. Use `listingUrl(basePath)` for listing links; listings and taxonomy
pages always use directory-style URLs with a trailing slash. The full output
tree is described in [Generated Output & SEO](/site-output.html).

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

The example documentation site groups its sidebar into Basics and Advanced
with the `docsNav` custom config field in `user.config.ts`; this is a template
convention, not a core option.

## Going further

These options are intentionally documented with the features they enable:

- Collections, sorting, taxonomies, and `postsIndex` —
  [Collections, Sorting & Taxonomies](/content-organization.html).
- Frontmatter parsers, Markdown/MDX renderer overrides, and custom config
  typing — [Extending Hummingbun](/extending.html).
- Island entrypoints and `islandBuild` — [Islands](/islands.html).
- `extraOutputDirs`, `transformBundledIsland`, and other plugin output
  helpers — [Plugins](/plugins.html) and
  [Generated Output & SEO](/site-output.html).
- Build logging, sitemap, robots, and static file details —
  [Generated Output & SEO](/site-output.html).
