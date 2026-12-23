---
title: API Reference
description: Advanced reference for exports, helpers, plugin contracts, and subpaths available from the hummingbun package.
date: 2025-01-16
type: page
menu: main
weight: 10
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

Scans `contentDir`, renders every post/page/collection entry and enabled
listing, writes the requested SEO and 404 files, copies static assets when
enabled, bundles island entrypoints, and runs plugin hooks at each stage.
`SiteConfig` accepts additional project-specific keys; use the generic
`SiteConfig<{ ... }>` form to type them. `plugins` is optional and can contain
any number of plugins. See [Configuration](/configuration.html) for the full
option list and [Plugins](/plugins.html) for hooks.

## Lower-level build functions

```ts
writePaginated({
  site,
  templates,
  basePath,
  title,
  items,
  pageSize?, // defaults to site.pageSize
  transformHtml?, // (html, info) => html | Promise<html>
}): Promise<void>
```

Renders one paginated listing. `basePath` is the directory relative to
`distributionDir` without a leading slash, e.g. `tags/bun` or `""`. The
optional `pageSize` overrides `site.pageSize` for this listing. The optional
`transformHtml` callback runs on each listing document before it is written.

```ts
buildTaxonomy({
  site,
  templates,
  posts,
  label, // any taxonomy name, e.g. "categories", "tags", "authors"
  key,   // post property/frontmatter key holding the values
  title?, // human-readable title passed to TaxonomyTemplate
  transformHtml?,
}): Promise<string[]>
```

Builds listings and an index for a taxonomy, returning the sorted values.
`label` is the output directory and `key` is the property to read. The optional
`transformHtml` callback runs on taxonomy listings and on the index page.

```ts
buildSitemap({
  site,
  posts,
  pages?, // optional
  categoryNames?, // legacy categories list
  tagNames?, // legacy tags list
  taxonomies?, // [{ name, names }] complete list
  collections?, // [{ name, entries, listing }]
  mainListing?, // { basePath } or false; defaults to the root
  transformEntries?, // (entries) => entries | Promise<entries>
}): Promise<void>
```

Writes `filenames.sitemap` (default `sitemap.xml`). `taxonomies` takes
precedence over the legacy `categoryNames`/`tagNames` options. `collections`
adds collection entries and their listings; `mainListing` describes the main
listing or disables its sitemap entry. `transformEntries` can add, remove, or
rewrite URLs before XML serialization.

```ts
buildRobotsTxt({
  site,
  transform?, // (text) => text | Promise<text>
  sitemap?, // URL string or false to omit the Sitemap line
}): Promise<void>
```

Writes `filenames.robotsTxt` (default `robots.txt`), optionally replacing the
text before writing. By default the sitemap URL uses `<siteUrl>/<filenames.sitemap>`
and is omitted when `site.generateSitemap` is `false`.

## Plugin helper

```ts
definePlugin<TSite extends SiteConfigBase = SiteConfig>(
  plugin: HummingbunPlugin<TSite>,
): HummingbunPlugin<TSite>
```

An identity helper that gives TypeScript a place to infer a plugin's site
config type. It is optional; a plain object works too. The plugin data shape
and every hook are documented on the [Plugins](/plugins.html) page.

## Frontmatter helpers

```ts
parseFrontmatter(source, options?): {
  frontmatter: Record<string, unknown>;
  body: string;
}
splitFrontmatter(source, delimiters?): {
  block: string;
  body: string;
} | null
parseFrontmatterBlock(block, format?): Record<string, unknown>
```

These expose the built-in splitter and parsers. `parseFrontmatter` accepts
`format` and `delimiters` from `FrontmatterOptions`, making it useful inside
custom parser plugins. The custom `parse` and `detect` callbacks are build-time
options handled by `hummingbunBuild`; the plugin `parseFrontmatter` hook can
call `parseFrontmatter` as its fallback. `format` defaults to `"auto"`, which
tries YAML first and falls back to TOML only when the block is not a YAML
mapping.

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
| `defaultOutputFilenames` | Default paths for `styles`, `notFound`, `sitemap`, and `robotsTxt`. |
| `outputFileName(site, key)` | Resolves a generated core filename from `site.filenames`. |
| `entryOutputPath(slug, styleOrSite?)` | Output path for an entry: `<slug>.html` or `<slug>/index.html`. |
| `entryUrl(slug, styleOrSite?)` | Site-relative URL matching `entryOutputPath`, e.g. `/about/` or `/about.html`. |
| `listingUrl(basePath)` | Site-relative listing URL with a trailing slash, e.g. `/docs/`. |

`entryUrl` accepts either a `urlStyle` string (`"flat"` / `"directory"`) or
the `site` object. In templates, pass the site so `site.urlStyle` is followed:

```tsx
<a href={entryUrl(post.slug, site)}>{post.title}</a>
<link rel="stylesheet" href={asset(outputFileName(site, 'styles'))} />
```

It is normally called as `absoluteUrl("/slug.html", site.siteUrl)` when an
absolute canonical URL is required. Use `absoluteUrl(entryUrl(slug, site), site.siteUrl)`
for entries.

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

- Configuration and content: `SiteConfig`, `SiteConfigBase`, `PostsIndexConfig`,
  `Post`, `MenuItem`
- Templates: `TemplateConfig`, `PostPageProps`, `PostListProps`,
  `TaxonomyIndexProps`, `NotFoundPageProps`, `PageProps`
- Plugins and hooks: `HummingbunPlugin`, `BuildContext`, `ContentContext`,
  `HtmlContext`, `HtmlInfo`, `HtmlKind`, `HtmlTransformer`,
  `TemplateResolutionContext`, `EntryTemplateComponent`, `SitemapEntry`,
  `SitemapTransformer`, `StaticFile`, `TextTransformer`
- Configuration helpers: `SortConfig`, `SortEntries`, `SortKey`, `SortOrder`,
  `SortSpec`, `TaxonomiesConfig`, `TaxonomyDefinition`, `SitemapTaxonomy`,
  `CollectionDefinition`, `CollectionListingConfig`, `CollectionsConfig`,
  `SitemapCollection`, `FrontmatterOptions`, `FrontmatterParser`,
  `FrontmatterResult`, `FrontmatterFormat`, `FrontmatterDelimiters`,
  `FrontmatterDetector`, `FrontmatterContext`, `MarkdownOptions`, `MdxOptions`,
  `ContentRenderer`, `ContentRenderContext`, `BuildLogger`,
  `OutputFilenames`, `OutputFilenameKey`, `UrlStyle`, `BundledIsland`,
  `IslandBuildOptions`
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
| `src/config.ts` | Config normalization and defaults. |
| `src/frontmatter.ts` | YAML/TOML frontmatter splitting and parsing. |
| `src/sort.ts` | Built-in sort keys and comparators. |
| `src/output.ts` | Boundary-checked file writers used by the pipeline. |
| `src/writePaginated.tsx` | Paginated listing writer. |
| `src/buildTaxonomy.tsx` | Taxonomy generation. |
| `src/buildSitemap.tsx` | Sitemap writer. |
| `src/buildRobotsTxt.tsx` | Robots writer. |
| `src/plugins.ts` | Plugin ordering, hook runners, and `definePlugin`. |
| `src/islands.tsx` | Client-side island mounting helper. |
| `src/helpers/helpers.ts` | Shared utilities and URL/output helpers. |
| `src/types/` | TypeScript types, including the plugin contract and config options. |
| `create/` | `create-hummingbun` scaffolder package. |
| `example/` | This demo site, including example plugins. |
