---
title: Plugins
description: Advanced build-time hooks that extend every step of hummingbunBuild.
date: 2025-02-03
type: page
menu: main
weight: 45
toc: true
---

You do not need plugins to build a basic site. They are the advanced, optional
way to run build-time code at each step of the pipeline.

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
| `site` | `TSite` | The resolved config copy, including custom fields and defaults. |
| `posts` | `Post[]` | Mutable list of published posts. |
| `pages` | `Post[]` | Mutable list of standalone pages. |
| `collections` | `Record<string, Post[]>` | Mutable collection entries keyed by collection name. |
| `drafts` | `Post[]` | Every draft entry processed, even when excluded from output. |
| `data` | `Record<string, unknown>` | Shared mutable state for this build. Use namespaced keys. |
| `emitFile(path, content)` | `Promise<void>` | Writes a string or bytes under `distributionDir`. Paths that escape the output directory are rejected. |
| `emitFileTo(directory, path, content)` | `Promise<void>` | Writes inside an approved output directory: `distributionDir` or an entry in `site.extraOutputDirs`. |

Content hooks receive a `ContentContext` with additional fields:

| Field | Notes |
| --- | --- |
| `path` | Path relative to `contentDir`, including the extension. |
| `extension` | Lowercase extension with the dot, e.g. `.md` or `.mdx`. |
| `slug` | Path relative to `contentDir` without the extension. |
| `frontmatter` | The parsed frontmatter object, updated as the chain runs. |
| `isDraft` | Whether the current frontmatter marks the entry as a draft. |
| `post` | The `Post` once it exists; available during `transformPost`. |

The HTML hook receives an `HtmlContext` with the output path, the document
`kind` (`post`, `page`, `collection`, `listing`, `taxonomy`, or `not-found`),
and the data that produced it: `post`, `collection`, `title`, `page`,
`totalPages`, `basePath`, `items`, `label`, and `names` when relevant.

`resolveTemplate` receives a `TemplateResolutionContext` with the same build
fields plus `post`, `isPage`, `templateName`, `collection`, and
`defaultTemplate`.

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

Hooks run at these pipeline points:

| Hook | When it runs | Return value |
| --- | --- | --- |
| `config(site, ctx)` | Once, before content is read. | Partial site config to shallow-merge, or `undefined`. |
| `buildStart(ctx)` | Once after config hooks, before content is read. | Side effect. |
| `transformSource(source, ctx)` | Per file, before frontmatter is parsed. | Replacement source string. |
| `parseFrontmatter(source, ctx)` | Per file, before the built-in parser. | `{ frontmatter, body }` to parse the file yourself, or `undefined` to try the next parser. |
| `transformFrontmatter(frontmatter, ctx)` | Per file, after frontmatter is parsed. | Replacement frontmatter object. |
| `transformMarkdown(markdown, ctx)` | Per file, before Markdown or MDX rendering. | Replacement source string. |
| `renderMarkdown(source, ctx)` | Per non-MDX Markdown file. | Replacement HTML, or `undefined` to use the next renderer. |
| `renderMdx(source, ctx)` | Per MDX file. | Replacement HTML, or `undefined` to use the next renderer. |
| `transformBody(html, ctx)` | Per file, after the body is rendered. | Replacement HTML string. |
| `transformPost(post, ctx)` | Per file, after the `Post` is created. | Replacement `Post`. Drafts run through this too. |
| `contentLoaded(ctx)` | Once after every file is loaded. | Side effect; content arrays are mutable. |
| `collections(collections, ctx)` | Once after content is loaded. | Replacement collection definition array. |
| `menu(menu, ctx)` | Once after page menu entries are appended. | Replacement menu array. |
| `islands(entrypoints, ctx)` | Once before templates render and islands bundle. | Replacement entrypoint array. |
| `sort(entries, ctx)` | Once after configured sorting and before listings/render. | Replacement `{ posts, pages, collections }` or a mutation. |
| `taxonomies(definitions, ctx)` | Once after sorting, before taxonomy pages. | Replacement taxonomy definition array. |
| `resolveTemplate(template, ctx)` | Per entry, before rendering. | Replacement Preact template component. |
| `transformHtml(html, ctx)` | Every generated HTML document before writing. | Replacement HTML string. |
| `sitemap(entries, ctx)` | Before the sitemap is serialized, when enabled. | Replacement URL array. |
| `robotsTxt(text, ctx)` | Before the robots file is written, when enabled. | Replacement text. |
| `styles(css, ctx)` | Before the stylesheet is written. Runs even when the source CSS is empty. | Replacement CSS text. |
| `transformStaticFile(file, ctx)` | Per file copied from `staticDir`. | Replacement `{ path, content }`, `null` to skip it, or `undefined`. |
| `transformBundledIsland(island, ctx)` | Per emitted island artifact before writing. | Replacement artifact, `null` to skip it, or `undefined`. |
| `buildEnd(ctx)` | Once after every page, asset, style, and island artifact is written. | Side effect. |

`islands` runs before templates render, so an entrypoint added there is also
available through `site.islandEntrypoints` when templates emit script tags.
`buildEnd` is the place to emit extra artifacts with `ctx.emitFile`; the
search plugin on this site writes its JSON there.

`transformHtml` covers post, page, collection entry, listing, taxonomy, and
404 documents. If `generate404`/`generateSitemap`/`generateRobotsTxt` is
disabled, the corresponding template work and hooks are skipped.

## Draft-aware content hooks

Draft files are no longer short-circuited after frontmatter parsing. They run
through `transformMarkdown`, `renderMarkdown`/`renderMdx`, `transformBody`, and
`transformPost`, then are kept out of the output arrays unless
`includeDrafts` is enabled. This means a spellcheck or broken-link plugin can
inspect unfinished content:

```ts
const seenDrafts: string[] = [];

definePlugin({
  name: 'site:check-drafts',
  transformPost(post, ctx) {
    if (ctx.isDraft) seenDrafts.push(ctx.path);
  },
  buildEnd(ctx) {
    // ctx.drafts also contains every draft entry.
    console.log(`${ctx.drafts.length} draft(s) inspected`);
  },
});
```

Guard any output that should only contain published entries with
`if (post.draft) return;`. The example search plugin does exactly that.

## Recipes from the example site

The example site ships five small plugins. Each one is a real file in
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

`search-index.ts` collects entries with `transformPost`, skips drafts, resets
its array in `buildStart`, and emits JSON in `buildEnd`. It is typed with
`HummingbunPlugin<ExampleSiteConfig>`, so it reads the custom
`ctx.site.searchIndexUrl` field directly:

```ts
const entries: SearchEntry[] = [];

definePlugin<ExampleSiteConfig>({
  name: 'example:search-index',
  buildStart() {
    entries.length = 0;
  },
  transformPost(post, ctx) {
    if (post.draft) return;
    if (post.frontmatter.search === false) return;
    entries.push({
      title: post.title,
      url: entryUrl(post.slug, ctx.site),
      kind: post.isPage ? 'page' : post.collection ? 'collection' : 'post',
      tags: post.tags,
      text: stripHtml(post.body).slice(0, 1200),
    });
  },
  async buildEnd(ctx) {
    const indexFile = ctx.site.searchIndexUrl.replace(/^\/+/, '');
    await ctx.emitFile(indexFile, JSON.stringify(entries, null, 2));
  },
});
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

### Syntax highlighting and labelled code blocks

`syntax-highlight.ts` uses `transformBody` to color fenced code blocks before
`code-blocks.ts` wraps them. It reads the language from the Markdown fence,
decodes the HTML entities in the code, and runs `highlight.js` with aliases for
common languages such as `ts`, `tsx`, `sh`, `yml`, `html`, and `toml`. The
result is ordinary `<span>` markup; only text colors are added, so the
code-block background stays in CSS.

`code-blocks.ts` runs next and wraps each highlighted `<pre><code>` block in a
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

`math.ts` renders `$...$` and `$$...$$` with KaTeX. It uses five hooks:
`buildStart` resets its math counter and placeholder map, `transformMarkdown`
replaces TeX with plain placeholders before Markdown or MDX parses the file,
`transformBody` restores the placeholder to KaTeX HTML, `styles` appends
KaTeX's stylesheet, and `buildEnd` emits the KaTeX WOFF2 fonts through
`ctx.emitFile`. The placeholder step keeps TeX braces away from MDX
expressions and stops Markdown from interpreting TeX punctuation, so the same
math works in both `.md` and `.mdx`.

Inline math: $e^{i\pi} + 1 = 0$.

Display math:

$$
\int_0^\infty e^{-x^2}\,dx = \frac{\sqrt{\pi}}{2}
$$

The plugin is imported as a normal build-time dependency; its content transforms
run once per file, while its CSS and font steps run once per build. Its CSS is
concatenated into the generated stylesheet (or `filenames.styles`), and its
fonts are written to `dist/fonts/`. No math runtime is shipped to the browser;
the output is HTML plus CSS.

## Extending the pipeline

### Custom frontmatter parser

Return `{ frontmatter, body }` from `parseFrontmatter` to bypass the default
parser for one or more files. The first plugin returning a result wins; return
`undefined` to fall through to the next plugin, `frontmatter.parse`, and the
built-in parser:

```ts
definePlugin({
  name: 'site:frontmatter',
  parseFrontmatter(source, ctx) {
    if (!source.startsWith('+++')) return;
    const [block, ...rest] = source.slice(3).split('+++');
    return {
      frontmatter: { title: block?.trim() || ctx.slug },
      body: rest.join('+++'),
    };
  },
});
```

For site-wide parser or delimiter changes, use the
`frontmatter: { format, delimiters, parse, detect }` config options instead.
See [Extending Hummingbun](/extending.html#custom-frontmatter-parser).

### Custom Markdown and MDX renderers

`renderMarkdown` and `renderMdx` replace the body renderer for a file. Return
a string to take over; return `undefined` to keep looking:

```ts
definePlugin({
  name: 'site:renderers',
  renderMarkdown(source, ctx) {
    if (ctx.path.endsWith('.mdown')) return customMarkdown(source);
  },
  renderMdx(source, ctx) {
    if (ctx.frontmatter.renderer === 'custom') return customMdx(source);
  },
});
```

For MDX remark/rehype plugins or a global renderer, configure `site.mdx`:

```ts
mdx: {
  remarkPlugins: [remarkMath],
  rehypePlugins: [rehypeKatex],
},
markdown: {
  render: (source) => myMarkdownToHtml(source),
},
```

This is the supported path for math, footnotes, and syntax highlighting
without regex replacements on HTML strings.

### Sorting and pinning

The `sort` hook runs after configured sorting and before previous/next links
and listings are built:

```ts
definePlugin({
  name: 'site:pinned',
  sort(entries) {
    const pinned = entries.posts.filter(
      (post) => post.frontmatter.pinned === true,
    );
    entries.posts = [
      ...pinned,
      ...entries.posts.filter((post) => post.frontmatter.pinned !== true),
    ];
    return entries;
  },
});
```

Mutating the arrays in place and returning the entries object both work.
Configured sorting is available through `site.sort`; collection entry sort is
in `site.collections`.

### Dynamic templates

`resolveTemplate` chooses the Preact component for each entry:

```ts
definePlugin({
  name: 'site:templates',
  resolveTemplate(template, ctx) {
    if (ctx.post.frontmatter.layout === 'landing') return LandingTemplate;
    if (ctx.post.isPage) return PageTemplate;
    return template;
  },
});
```

The hook receives the currently selected template as its first argument and
the entry context as its second. Return a component to replace it or
`undefined` to keep it. Named templates can also be selected declaratively with
`template` frontmatter and `templates.entryTemplates`.

### Registering taxonomies and collections

Plugins can register archive groups through the `taxonomies` hook, and custom
content collections through the `collections` hook:

```ts
definePlugin({
  name: 'site:archives',
  taxonomies(definitions) {
    return [
      ...definitions,
      { name: 'authors', key: 'author', title: 'Authors' },
    ];
  },
  collections(definitions) {
    return [
      ...definitions,
      {
        name: 'docs',
        title: 'Documentation',
        listing: { basePath: 'docs', title: 'Docs' },
        sort: { key: 'weight', order: 'asc' },
      },
    ];
  },
});
```

Registered taxonomies run through `buildTaxonomy` automatically, use
`PostListTemplate`, and are added to the sitemap when enabled. Registered
collections get their own pagination, previous/next behavior, and sitemap
entries. The `collections` hook runs after content loading, so it can inspect
`ctx.collections` before defining the final list.

### Post-processing bundled island JavaScript

`transformBundledIsland` runs for each artifact produced by `Bun.build`
(entrypoints, chunks, source maps, and assets) before it is written:

```ts
definePlugin({
  name: 'site:island-banner',
  transformBundledIsland(island) {
    if (island.path.endsWith('.js') && typeof island.content === 'string') {
      return {
        ...island,
        content: `/* © My Site */\n${island.content}`,
      };
    }
  },
});
```

The artifact's `path` is relative to `distributionDir`, `content` is a string
for text artifacts and a `Uint8Array` for binary assets, and `entrypoint` is
the source entrypoint that produced it. Return a replacement object, `null` to
skip writing the artifact, or `undefined` to keep it. Configure bundler
options such as `minify`, `sourcemap`, or `splitting` with `site.islandBuild`.

### Writing outside the web root

`ctx.emitFile` always stays inside `distributionDir` for safety. When a plugin
needs to write a build report, cache, or deployment manifest elsewhere, add
the directory to `site.extraOutputDirs` and call `ctx.emitFileTo`:

```ts
definePlugin({
  name: 'site:reports',
  async buildEnd(ctx) {
    await ctx.emitFileTo(
      'reports',
      'manifest.json',
      JSON.stringify(ctx.data),
    );
  },
});
```

```ts
await hummingbunBuild(
  { ...siteConfig, extraOutputDirs: ['reports'] },
  Template,
  plugins,
);
```

`directory` must resolve to `distributionDir` or an approved extra directory;
unapproved paths and traversal attempts throw. `path` is resolved inside that
directory.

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
partial object shallow-merged into `site` before the next hook runs. This is a
good place to turn environment-specific behavior on or off:

```ts
const preview = definePlugin({
  name: 'site:preview',
  config() {
    if (process.env.PREVIEW === '1') {
      return { includeDrafts: true, quiet: true };
    }
  },
});
```

The `data` bag is another way for plugins to coordinate without sharing module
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
