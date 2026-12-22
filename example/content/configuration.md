---
title: Configuration
description: Every field accepted by hummingbunBuild.
date: 2025-01-11
type: page
menu: main
weight: 70
---

`hummingbunBuild(site, templates)` takes a `SiteConfig` object followed by a
`TemplateConfig` object. Paths are resolved relative to the current working
directory, so run the build from the site root.

## SiteConfig

Every field is required unless marked optional.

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
| `menu` | `{ name, url }[]` | Base navigation. Pages with `menu: main` are appended and sorted by `weight` descending. |
| `pageSize` | `number` | Cards per paginated listing. Must be at least 1. |
| `siteUrl` | `string` | Absolute site origin, used for canonical URLs, Open Graph tags, sitemap, and robots file. Avoid a trailing slash. |
| `contentDir` | `string` | Directory scanned for `**/*.md`. |
| `staticDir` | `string` | All files are copied into `distributionDir`, preserving relative paths. |
| `distributionDir` | `string` | Output directory, usually `dist`. |
| `kinuStylesheetPath` | `string` | Kinu CSS file read at build time. |
| `stylesheetPath` | `string` | Your CSS file read at build time. |
| `islandEntrypoints` | `string[]` | Client entrypoints bundled for islands. See [Islands](/islands.html). |

Kinu's stylesheet and your `stylesheetPath` are concatenated, in that order,
into `dist/styles.css`. Your file therefore comes last and wins on equal
specificity.

In a normal project both packages live in the project's own `node_modules`, so
`node_modules/kinu/dist/index.css` works. The example lives in a Bun workspace
whose dependencies are hoisted to the repository root, so its config uses
`../node_modules/kinu/dist/index.css`. Paths are always resolved from the
directory where you run the build.

## Directory and menu example

```ts
await hummingbunBuild(
  {
    // ...title, description, author fields...
    siteUrl: 'https://example.com',
    contentDir: 'content',
    staticDir: 'static',
    distributionDir: 'dist',
    kinuStylesheetPath: 'node_modules/kinu/dist/index.css',
    stylesheetPath: 'static/main.css',
    menu: [{ name: 'Home', url: '/' }],
    pageSize: 10,
    islandEntrypoints: ['islands.tsx'],
  },
  Template,
);
```

`pageSize` controls the main listing and every category/tag listing. With
`pageSize: 2` and three posts, the build emits `dist/index.html` plus
`dist/page/2.html`.

## How menu entries are collected

1. Start with the `menu` array from the config.
2. Scan `contentDir` for Markdown files.
3. For every file with `type: page` and `menu: main`, append
   `{ name: title, url: "/<slug>.html" }`.
4. Sort the appended page entries by `weight` descending.

The build copies the menu before appending, so calling `hummingbunBuild` twice
in the same process does not duplicate entries.

## What the build reads and writes

- Reads every `.md` file under `contentDir`.
- Requires both stylesheet files to exist.
- Bundles each island entrypoint with Bun's browser target.
- Writes posts, pages, listings, taxonomies, `404.html`, `sitemap.xml`,
  `robots.txt`, `styles.css`, static files, and island bundles under
  `distributionDir`.

The output directory is not cleared automatically. Remove old files when you
delete or rename content.
