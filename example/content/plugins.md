---
title: Plugins
description: Build-time hooks that extend every step of hummingbunBuild.
date: 2025-02-03
type: page
menu: main
weight: 34
toc: true
---

A plugin is a plain object with a name and any combination of build-time
hooks. Plugins run during the build, not in the browser. They receive the
resolved site config, the posts and pages being built, and helpers for
emitting files, so they can shape content, HTML, JSON, CSS, fonts, sitemaps,
and anything else the site needs.

Plugins are passed as the third argument to `hummingbunBuild`:

```ts
import { hummingbunBuild } from 'hummingbun';
import Template from './template';
import { plugins } from './plugins';

await hummingbunBuild({ ...siteConfig, ...userConfig }, Template, plugins);
```

The argument is an array, so a site can compose as many plugins as it likes.
Omitting it runs the core pipeline with no plugins.

## The plugin shape

```ts
import { definePlugin } from 'hummingbun';

export function searchIndexPlugin() {
  return definePlugin({
    name: 'my-site:search-index',
    enforce: 'normal',
    transformPost(post, ctx) {
      // inspect post, collect data, or mutate it
    },
    async buildEnd(ctx) {
      await ctx.emitFile('search-index.json', '[]');
    },
  });
}
```

| Field | Meaning |
| --- | --- |
| `name` | Required label used in error messages. |
| `enforce` | Optional ordering: `pre`, `normal` (default), or `post`. Plugins with the same value keep array order. |
| Hooks | Any of the lifecycle hooks in the table below. Each is optional. |

Every hook can be synchronous or return a promise. A transform hook keeps the
previous value when it returns `undefined`; return the new value to replace it.
Mutating the value in place is also allowed. Errors thrown by a hook are
wrapped with the plugin name and hook name.

`definePlugin()` is an identity helper exported by the package. It gives
TypeScript a place to infer the plugin's site-config type and makes plugin
factories read cleanly.

## Context

Every hook receives a context object with these core fields:

| Field | Type | Notes |
| --- | --- | --- |
| `site` | `TSite` | The resolved config copy, including custom fields. `useKinu` and `contentExtensions` already have their defaults. |
| `posts` | `Post[]` | Mutable list of posts. |
| `pages` | `Post[]` | Mutable list of standalone pages. |
| `data` | `Record<string, unknown>` | Shared mutable state for this build. Use namespaced keys. |
| `emitFile(path, content)` | `Promise<void>` | Writes a string or bytes under `distributionDir`. Paths that escape the output directory are rejected. |

Content hooks receive a `ContentContext` with additional fields:

| Field | Notes |
| --- | --- |
| `path` | Path relative to `contentDir`, including the extension. |
| `extension` | Lowercase extension with the dot, e.g. `.md` or `.mdx`. |
| `slug` | Path relative to `contentDir` without the extension. |
| `frontmatter` | The parsed frontmatter object, updated as the chain runs. |
| `post` | The `Post` once it exists; available during `transformPost`. |

The HTML hook receives an `HtmlContext` with the output path, the document
`kind` (`post`, `page`, `listing`, `taxonomy`, or `not-found`), and the data
that produced it: `post`, `title`, `page`, `totalPages`, `basePath`, `items`,
`label`, and `names` when relevant.

Contexts are generic over the site config. The example plugin array is typed
`HummingbunPlugin<ExampleSiteConfig>[]`, so a plugin that needs a custom field
can declare the same type and read `ctx.site.searchIndexUrl` without a cast.
A plugin that only needs core fields can stay a plain `HummingbunPlugin` and
work across sites. The same type can be passed to `definePlugin`:

```ts
const plugin = definePlugin<ExampleSiteConfig>({
  name: 'site:search',
  transformPost(post, ctx) {
    // ctx.site.searchIndexUrl is a string here
  },
});
```

## Hooks

| Hook | When it runs | Return value |
| --- | --- | --- |
| `config(site, ctx)` | Once, before content is read. | Partial site config to shallow-merge, or `undefined`. |
| `buildStart(ctx)` | Once after config hooks, before content is read. | Side effect. |
| `transformSource(source, ctx)` | Per file, before frontmatter is parsed. | Replacement source string. |
| `transformFrontmatter(frontmatter, ctx)` | Per file, after frontmatter is parsed and before draft filtering. | Replacement frontmatter object. |
| `transformMarkdown(markdown, ctx)` | Per file, before Markdown or MDX rendering. | Replacement source string. |
| `transformBody(html, ctx)` | Per file, after the body is rendered. | Replacement HTML string. |
| `transformPost(post, ctx)` | Per file, after the `Post` is created, before sorting and rendering. | Replacement `Post`. |
| `contentLoaded(ctx)` | Once after every file is loaded. | Side effect; `ctx.posts` and `ctx.pages` are mutable. |
| `menu(menu, ctx)` | Once after page menu entries are appended. | Replacement menu array. |
| `islands(entrypoints, ctx)` | Once before templates render and island entrypoints bundle. | Replacement entrypoint array. |
| `transformHtml(html, ctx)` | Every generated HTML document, after template rendering and before writing. | Replacement HTML string. |
| `sitemap(entries, ctx)` | Before `sitemap.xml` is serialized. | Replacement URL array. |
| `robotsTxt(text, ctx)` | Before `robots.txt` is written. | Replacement text. |
| `styles(css, ctx)` | Before `styles.css` is written. | Replacement CSS text. |
| `transformStaticFile(file, ctx)` | Per file copied from `staticDir`. | Replacement `{ path, content }`, `null` to skip it, or `undefined`. |
| `buildEnd(ctx)` | Once after every page, asset, style, and island bundle is written. | Side effect. |

`islands` runs before the templates render, so an entrypoint added there is
also available through `site.islandEntrypoints` when templates emit script
tags. `buildEnd` is the place to emit extra artifacts with `ctx.emitFile`; the
search plugin on this site writes its JSON there.

## Recipes from the example site

The example site ships four small plugins. Each one is a real file in
`example/plugins/`.

### Table of contents from custom frontmatter

`toc.ts` uses `transformPost`. Content opts in with a custom frontmatter
field, `toc: true`. The plugin adds ids to headings and stores entries on
`post.toc`:

```ts
transformPost(post) {
  if (post.frontmatter.toc !== true) return;
  post.body = post.body.replace(
    /<h([2-4])([^>]*)>([\s\S]*?)<\/h\1>/g,
    (match, depth, attrs, inner) => {
      // compute an id, collect { id, text, depth }, and return the heading
    },
  );
}
```

`PostPage.tsx` reads `post.toc` and renders the box at the top of this page.
The custom field is the opt-in switch; the plugin owns the implementation.

### Search index for an island

`search-index.ts` collects entries with `transformPost`, resets its array in
`buildStart`, and emits JSON in `buildEnd`. It is typed with
`HummingbunPlugin<ExampleSiteConfig>`, so it reads the custom
`ctx.site.searchIndexUrl` field directly:

```ts
buildStart() {
  entries.length = 0;
},
transformPost(post) {
  if (post.frontmatter.search === false) return;
  entries.push({
    title: post.title,
    url: `/${post.slug}.html`,
    tags: post.tags,
    text: stripHtml(post.body).slice(0, 1200),
  });
},
async buildEnd(ctx) {
  const indexFile = ctx.site.searchIndexUrl.replace(/^\/+/, '');
  await ctx.emitFile(indexFile, JSON.stringify(entries, null, 2));
}
```

The example config sets `searchIndexUrl: '/search-index.json'`, so the output
is `dist/search-index.json`. The `search` island reads the same custom config
field, fetches that file, and filters it in the browser. Type into the search
box in the sidebar to try it. This is the full chain: custom config →
plugin-generated JSON → island.

The Search component lives in `example/components/Search.tsx`. It is
registered in `example/islands.tsx`, rendered by the page shell, and imported
with props in `content/islands-in-content.mdx`. See
[Islands in Markdown & MDX](/islands-in-content.html) for the props pattern.

If the island should not make a network request, a `transformHtml` hook can
instead inject the JSON into the document, for example as a
`<script type="application/json">` block, or inject the island markup itself.
The emitted file and the inline approach use the same `transformPost`
collection step; only the delivery mechanism differs.

### Labelled code blocks

`code-blocks.ts` uses `transformBody` to wrap each `<pre><code>` block in a
`<figure>` with a language label:

```ts
const preCodePattern =
  /<pre><code(?: class="language-([^"]+)")?>([\s\S]*?)<\/code><\/pre>/g;

transformBody(html) {
  return html.replace(preCodePattern, (_match, language, code) => {
    const name = language || 'text';
    return (
      `<figure class="code-block" data-language="${name}">` +
      `<figcaption class="code-block-label">${name.toUpperCase()}</figcaption>` +
      `<pre><code class="language-${name}">${code}</code></pre>` +
      '</figure>'
    );
  });
}
```

The CSS lives in `static/main.css`. The code sample you are reading was
wrapped by this plugin during the build.

### LaTeX math

`math.ts` renders `$...$` and `$$...$$` with KaTeX. It uses four hooks:
`transformMarkdown` replaces TeX with plain placeholders before Markdown or
MDX parses the file, `transformBody` restores the placeholder to KaTeX HTML,
`styles` appends KaTeX's stylesheet, and `buildEnd` emits the KaTeX WOFF2
fonts through `ctx.emitFile`. The placeholder step keeps TeX braces away from
MDX expressions and stops Markdown from interpreting TeX punctuation, so the
same math works in both `.md` and `.mdx`.

Inline math: $e^{i\pi} + 1 = 0$.

Display math:

$$
\int_0^\infty e^{-x^2}\,dx = \frac{\sqrt{\pi}}{2}
$$

The plugin is imported as a normal build-time dependency and runs once per
content file. Its CSS is concatenated into `dist/styles.css`, and its fonts
are written to `dist/fonts/`. No math runtime is shipped to the browser; the
output is HTML plus CSS.

## Composing plugins

Plugins are sorted by `enforce` (`pre`, then normal plugins in array order,
then `post`) and each transform hook chains through the sorted list. Use
`enforce` when one plugin's output must be seen by another's hook:

```ts
import { definePlugin } from 'hummingbun';

const stripComments = definePlugin({
  name: 'my-site:strip-comments',
  enforce: 'pre',
  transformBody(html) {
    return html.replace(/<!--[\s\S]*?-->/g, '');
  },
});

const minify = definePlugin({
  name: 'my-site:minify',
  enforce: 'post',
  transformHtml(html) {
    return html.replace(/\n\s*/g, '\n');
  },
});
```

`config` hooks are applied in the same sorted order, with each returned
partial object shallow-merged into `site` before the next hook runs. The
`data` bag is another way for plugins to coordinate without sharing module
state.

## What plugins do not do

Plugins are build-time code. They do not run in the browser and are not a
replacement for [islands](/islands.html). A plugin can generate JSON, inject
island markup, add entrypoints, or rewrite HTML; interactive behavior still
lives in an island component and its client entrypoint.

Plugins are trusted JavaScript. They can import packages, read files, perform
network requests, and emit arbitrary files. Keep plugins to code you would
trust at build time, just as you would with a custom build script. The complete
type and export list is in the [API Reference](/api-reference.html).
