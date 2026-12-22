---
title: API Reference
description: Exports, helpers, plugin contracts, and subpaths available from the hummingbun package.
date: 2025-01-16
type: page
menu: main
weight: 20
toc: true
---

The package exposes two subpaths:

```ts
import { hummingbunBuild } from 'hummingbun';
import { mountIslands } from 'hummingbun/islands';
```

The main entry point is for server-side builds and templates. The
`hummingbun/islands` entry point is a small browser-safe helper for client
entrypoints; keep it separate so client bundles do not pull in the Bun-based
build code.

## Build function

```ts
hummingbunBuild<TSite extends SiteConfigBase = SiteConfig>(
  site: TSite,
  templates: TemplateConfig<TSite>,
  plugins?: readonly HummingbunPlugin<TSite>[],
): Promise<void>
```

Scans `contentDir`, renders every post/page/listing/taxonomy, writes SEO
files, copies static assets, bundles island entrypoints, and runs plugin hooks
at each stage. `SiteConfig` accepts additional project-specific keys; use the
generic `SiteConfig<{ ... }>` form to type them. `plugins` is optional and can
contain any number of plugins. See [Plugins](/plugins.html).

## Lower-level build functions

```ts
writePaginated({
  site,
  templates,
  basePath,
  title,
  items,
  transformHtml?, // (html, info) => html | Promise<html>
}): Promise<void>
```

Renders one paginated listing. `basePath` is the directory relative to
`distributionDir` without a leading slash, e.g. `tags/bun` or `""`. The
optional `transformHtml` callback runs on each listing document before it is
written.

```ts
buildTaxonomy({
  site,
  templates,
  posts,
  label,
  key,
  transformHtml?,
}): Promise<string[]>
```

Builds listings and an index for `categories` or `tags`, returning the sorted
names. `label` and `key` are both `"categories" | "tags"`. The optional
`transformHtml` callback runs on taxonomy listings and on the index page.

```ts
buildSitemap({
  site,
  posts,
  pages, // optional
  categoryNames,
  tagNames,
  transformEntries?, // (entries) => entries | Promise<entries>
}): Promise<void>
```

Writes `sitemap.xml`. `transformEntries` can add, remove, or rewrite URLs
before XML serialization.

```ts
buildRobotsTxt({
  site,
  transform?, // (text) => text | Promise<text>
}): Promise<void>
```

Writes `robots.txt`, optionally replacing the text before writing.

## Plugin helper

```ts
definePlugin<TSite extends SiteConfigBase = SiteConfig>(
  plugin: HummingbunPlugin<TSite>,
): HummingbunPlugin<TSite>
```

An identity helper that gives TypeScript a place to infer a plugin's site
config type. It is optional; a plain object works too. The plugin data shape
and every hook are documented on the [Plugins](/plugins.html) page.

## Server helpers

All helpers are exported from the package root:

| Helper | Purpose |
| --- | --- |
| `toArray(value)` | Wraps a scalar in an array; falsy becomes `[]`. |
| `toISODate(value)` | Parses a date and returns `YYYY-MM-DD`, or `""`. |
| `toBoolean(value)` | True for `true` or `"true"`. |
| `asset(path)` | Prefixes relative paths with `/`. |
| `absoluteUrl(path, siteUrl)` | Joins a path to the site origin; `path` defaults to `"/"`. |
| `stripHtml(html)` | Removes tags and normalizes whitespace. |
| `excerpt(post)` | First 150 plain-text characters of a post body. |
| `escapeXml(value)` | Escapes XML entities. |
| `joinPath(...parts)` | Joins and URI-encodes path segments with a leading slash. |
| `islandScriptFile(entrypoint)` | Output filename for an island entrypoint, e.g. `islands.js`. |

It is normally called as `absoluteUrl("/slug.html", site.siteUrl)`.

## Client islands helper

```ts
mountIslands(
  registry: Record<string, ComponentType<any>>,
  root?: ParentNode,
): void
```

Scans `root` (the document by default) for `[data-island]`, parses each
element's `data-props` object, and renders the registered Preact component
into that element. Also exports the `IslandRegistry` type.

See [Islands in Markdown & MDX](/islands-in-content.html) for passing props
from Markdown and MDX content.

## Types

The root entry point exports:

- Configuration and content: `SiteConfig`, `SiteConfigBase`, `Post`
- Templates: `TemplateConfig`, `PostPageProps`, `PostListProps`,
  `TaxonomyIndexProps`, `NotFoundPageProps`, `PageProps`
- Plugins and hooks: `HummingbunPlugin`, `BuildContext`, `ContentContext`,
  `HtmlContext`, `HtmlInfo`, `HtmlKind`, `HtmlTransformer`, `SitemapEntry`,
  `SitemapTransformer`, `StaticFile`, `TextTransformer`, `MenuItem`
- Utility: `MaybePromise`

The prop and config types take an optional site-config type parameter, e.g.
`SiteConfig<{ searchIndexUrl: string }>`, `TemplateConfig<MySiteConfig>`, and
`PageProps<MySiteConfig>`. `HummingbunPlugin<TSite>` and its contexts are
generic the same way. See [Templates](/templates.html) and
[Extending](/extending.html) for examples.

## Package layout

| Path | Contents |
| --- | --- |
| `index.ts` | Public exports for the server/build API. |
| `src/hummingbunBuild.tsx` | Core build pipeline and plugin hook scheduling. |
| `src/writePaginated.tsx` | Paginated listing writer. |
| `src/buildTaxonomy.tsx` | Category/tag generation. |
| `src/buildSitemap.tsx` | Sitemap writer. |
| `src/buildRobotsTxt.tsx` | Robots writer. |
| `src/plugins.ts` | Plugin ordering, hook runners, and `definePlugin`. |
| `src/islands.tsx` | Client-side island mounting helper. |
| `src/helpers/helpers.ts` | Shared utilities. |
| `src/types/` | TypeScript types, including the plugin contract. |
| `create/` | `create-hummingbun` scaffolder package. |
| `example/` | This demo site, including example plugins. |
