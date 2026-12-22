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

## SiteConfig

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
| `menu` | `{ name, url }[]` | Base navigation. Pages with `menu: main` are appended and sorted by `weight` descending. |
| `pageSize` | `number` | Cards per paginated listing. Must be at least 1. |
| `siteUrl` | `string` | Absolute site origin, used for canonical URLs, Open Graph tags, sitemap, and robots file. Avoid a trailing slash. |
| `contentDir` | `string` | Directory scanned for content files. |
| `staticDir` | `string` | All files are copied into `distributionDir`, preserving relative paths. |
| `distributionDir` | `string` | Output directory, usually `dist`. |
| `stylesheetPath` | `string` | Your CSS file, read at build time. |
| `useKinu` | `boolean` | Optional, defaults to `true`. Set to `false` to omit Kinu's CSS. |
| `kinuStylesheetPath` | `string` | Required unless `useKinu` is `false`. Kinu's CSS file, read at build time. |
| `contentExtensions` | `string[]` | Optional, defaults to `['.md', '.mdx']`. `.mdx` renders as MDX; other extensions render as Markdown. |
| `islandEntrypoints` | `string[]` | Client entrypoints bundled for islands. See [Islands](/islands.html). |
| *anything else* | *unknown* | Passed through to templates, plugins, and hooks. |

## Kinu

Kinu is on by default. With `useKinu: true` (or omitted),
`kinuStylesheetPath` is required and `styles.css` contains Kinu's stylesheet
followed by `stylesheetPath`. Your CSS comes last and wins on equal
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

`styles.css` then contains `stylesheetPath` alone. The `styles` plugin hook
can still append or rewrite the result.

In a normal project both packages live in the project's own `node_modules`, so
`node_modules/kinu/dist/index.css` works. The example lives in a Bun workspace
whose dependencies are hoisted to the repository root, so its config uses
`../node_modules/kinu/dist/index.css`. Paths are always resolved from the
directory where you run the build.

## Content formats

`contentExtensions` controls which files under `contentDir` become pages or
posts. The default covers both Markdown and MDX:

```ts
await hummingbunBuild(
  { ...siteConfig, contentExtensions: ['.md', '.mdx'] },
  Template,
);
```

`.mdx` files are compiled with `@mdx-js/mdx` and rendered with Preact's JSX
runtime; every other configured extension is rendered with
`Bun.markdown.html`. Frontmatter, slugs, menus, taxonomy, and pagination work
the same for both. See [MDX & Components](/mdx.html).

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
  },
  Template,
  plugins,
);
```

`pageSize` controls the main listing and every category/tag listing. With
`pageSize: 2` and three posts, the build emits `dist/index.html` plus
`dist/page/2.html`.

## How menu entries are collected

1. Start with the `menu` array from the config.
2. Scan `contentDir` for files matching `contentExtensions`.
3. For every file with `type: page` and `menu: main`, append
   `{ name: title, url: "/<slug>.html" }`.
4. Sort the appended page entries by `weight` descending.
5. Run the `menu` plugin hooks, which may replace the final array.

The build copies the menu before appending, so calling `hummingbunBuild` twice
in the same process does not duplicate entries. The caller's config object is
never mutated: plugin `config` hooks and generated menu/page updates apply to
a build-local copy.

## What the build reads and writes

- Reads every file under `contentDir` whose extension is in
  `contentExtensions`. Frontmatter is optional.
- Reads `stylesheetPath`, and reads `kinuStylesheetPath` only when
  `useKinu !== false`.
- Bundles each island entrypoint with Bun's browser target.
- Writes posts, pages, listings, taxonomies, `404.html`, `sitemap.xml`,
  `robots.txt`, `styles.css`, static files, island bundles, and anything a
  plugin emits with `ctx.emitFile`.
- Runs plugin hooks at each stage. See [Plugins](/plugins.html).

The output directory is not cleared automatically. Remove old files when you
delete or rename content.
