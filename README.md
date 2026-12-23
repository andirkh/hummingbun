# hummingbun

Static site generator for Bun.

## Install

```sh
bun add hummingbun
```

## Use

```ts
import { hummingbunBuild } from "hummingbun";
import Template from "./template";
import { plugins } from "./plugins";

await hummingbunBuild({ ...siteConfig, ...userConfig }, Template, plugins);
```

`SiteConfig` is extensible: spread a shared base with your own fields, and use
`SiteConfig<{ ... }>` if you want them typed in templates and plugins. Content
is written in Markdown or MDX, arbitrary frontmatter is preserved, and pages
are rendered with Preact templates. Kinu CSS is enabled by default and can be
turned off with `useKinu: false`.

The build is configurable without plugin workarounds: disable or relocate the
main paginated listing (`postsIndex`), disable `categories`/`tags` or register
custom taxonomies (`taxonomies`), define named content collections
(`collections`), preview drafts (`includeDrafts`), skip SEO files, the 404
page, or static copying, use flat or directory URLs (`urlStyle`), rename
generated core files (`filenames`), and tune sorting and reading time.

## Plugins

A plugin is a plain object with a name and any combination of build-time
hooks. Pass one or many as the third argument:

```ts
const searchIndex = {
  name: "my-site:search-index",
  transformPost(post, ctx) {
    // collect data while content loads
  },
  async buildEnd(ctx) {
    await ctx.emitFile("search-index.json", "[]");
  },
};

await hummingbunBuild(site, Template, [searchIndex]);
```

Hooks cover content loading, custom frontmatter parsing, Markdown/MDX
renderers, post processing, sorting, taxonomy and collection registration,
template resolution, HTML, CSS, static files, sitemaps, robots, bundled island
JavaScript, and the end of the build. Plugins can write to `distributionDir`
with `emitFile`, or to approved extra directories with `emitFileTo`. Plugins
can be ordered with `enforce` and share state through the build context. The
example site uses plugins for a table of contents, a search index for an
island, labelled code blocks, and KaTeX math.

## Islands

Interactive Preact components are bundled from the entrypoints listed in
`site.islandEntrypoints`. Mark elements with `data-island` and mount them from
a client entrypoint:

```tsx
import { mountIslands } from "hummingbun/islands";

mountIslands({ counter: Counter });
```

```html
<div data-island="counter" data-props='{"start": 0}'></div>
```

Components can also be imported into MDX with props. The example's
`Island` wrapper keeps the build-time fallback and client props in sync. See
`example/content/islands-in-content.mdx`.

> **Trust model:** Markdown raw HTML, MDX, templates, and plugins are trusted
> build-time code. Do not build content or plugins from untrusted sources, and
> never put secrets in content, config, or island props.

## Create a site

```sh
bun create hummingbun my-site
cd my-site
bun install
bun run build
```

## Example and docs

The `example/` directory is a complete site whose documentation starts with a
basic path (getting started, configuration, content, templates, deployment)
and then moves to advanced topics, starting with a gentle introduction to what
collections, MDX, plugins, and islands make possible. The advanced pages cover
extending, plugins, collections, taxonomies, MDX, islands, generated output,
and the API. It also includes the v2.1.0 changelog and a guide to importing
components and passing props to islands inside Markdown and MDX content. It is
deployed to
[hummingbun.pouffer.com](https://hummingbun.pouffer.com).

## Repository layout

- `src/` and `index.ts` — the published Hummingbun library.
- `create/` — the `create-hummingbun` scaffolder package.
- `example/` — the demo/docs site (a Bun workspace), including example
  plugins and plugins documentation.

## Development

```sh
bun install
bun run build     # build example/dist
bun run dev       # rebuild the example on changes
bun run typecheck # type-check the library and example
```
