---
title: API Reference
description: Exports, helpers, and subpaths available from the hummingbun package.
date: 2025-01-16
type: page
menu: main
weight: 20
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

## Build functions

```ts
hummingbunBuild(site: SiteConfig, templates: TemplateConfig): Promise<void>
```

Scans `contentDir`, renders every post/page/listing/taxonomy, writes SEO
files, copies static assets, and bundles island entrypoints.

```ts
writePaginated({
  site,
  templates,
  basePath,
  title,
  items,
}): Promise<void>
```

Renders one paginated listing. `basePath` is the directory relative to
`distributionDir` without a leading slash, e.g. `tags/bun` or `""`.

```ts
buildTaxonomy({
  site,
  templates,
  posts,
  label,
  key,
}): Promise<string[]>
```

Builds listings and an index for `categories` or `tags`, returning the sorted
names. `label` and `key` are both `"categories" | "tags"`.

```ts
buildSitemap({
  site,
  posts,
  pages, // optional
  categoryNames,
  tagNames,
}): Promise<void>
```

Writes `sitemap.xml`.

```ts
buildRobotsTxt({ site }): Promise<void>
```

Writes `robots.txt`.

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

## Types

The root entry point exports:

- `SiteConfig`, `Post`, `TemplateConfig`
- `PostPageProps`, `PostListProps`, `TaxonomyIndexProps`,
  `NotFoundPageProps`, `PageProps`

See [Templates](/templates.html) for their fields.

## Package layout

| Path | Contents |
| --- | --- |
| `index.ts` | Public exports for the server/build API. |
| `src/hummingbunBuild.tsx` | Core build pipeline. |
| `src/writePaginated.tsx` | Paginated listing writer. |
| `src/buildTaxonomy.tsx` | Category/tag generation. |
| `src/buildSitemap.tsx` | Sitemap writer. |
| `src/buildRobotsTxt.tsx` | Robots writer. |
| `src/islands.tsx` | Client-side island mounting helper. |
| `src/helpers/helpers.ts` | Shared utilities. |
| `src/types/` | TypeScript types. |
| `create/` | `create-hummingbun` scaffolder package. |
| `example/` | This demo site. |
