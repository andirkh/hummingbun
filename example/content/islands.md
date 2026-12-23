---
title: Islands
description: Advanced client-side Preact interactivity for selected parts of static pages.
date: 2025-01-14
type: page
menu: main
weight: 30
toc: true
---

Islands are optional. A site with only static pages does not need any client
JavaScript.

An island is a small Preact component that is mounted in the browser on an
otherwise static page. Hummingbun does not hydrate pages automatically: it
bundles the client entrypoints you list, and those scripts mount themselves
into elements marked with `data-island`.

## 1. Add a client entrypoint

Create `islands.tsx` next to your build script:

```tsx
import { mountIslands } from 'hummingbun/islands';
import { useState } from 'preact/hooks';

function Counter({ start = 0 }: { start?: number }) {
  const [count, setCount] = useState(start);

  return (
    <div class="island-counter">
      <button onClick={() => setCount((value) => value - 1)}>−</button>
      <output>{count}</output>
      <button onClick={() => setCount((value) => value + 1)}>+</button>
    </div>
  );
}

mountIslands({ counter: Counter });
```

The registry maps the value of `data-island` to a Preact component.
`mountIslands` scans the document for `[data-island]`, reads `data-props` as
JSON, and renders the matching component into each element. Unknown island
names and malformed props produce console warnings instead of crashing.

## 2. Build the entrypoint

List the client entrypoints in `SiteConfig`:

```ts
await hummingbunBuild(
  {
    // ...other configuration...
    islandEntrypoints: ['islands.tsx'],
  },
  Template,
);
```

Each entrypoint is bundled with `Bun.build` for the browser, minified, and
written to the distribution directory using the entrypoint's basename. The
build and the templates share `islandScriptFile()`, so `islands.tsx` becomes
`dist/islands.js`, and templates can load it as `/islands.js`.

The example `Page.tsx` renders a script tag for every configured entrypoint:

```tsx
{(site.islandEntrypoints ?? []).map((entrypoint) => (
  <script
    key={entrypoint}
    type="module"
    src={`/${islandScriptFile(entrypoint)}`}
  />
))}
```

Entrypoints are resolved relative to the site root, so run the build from the
directory containing `hummingbun.tsx`.

## 3. Mark up the page

Add an element with `data-island` and optional JSON props:

```html
<div
  class="island-demo"
  data-island="counter"
  data-props='{"start": 4, "step": 2}'
>
  <button type="button" disabled>Loading counter island…</button>
</div>
```

The inner HTML is a static fallback. When the client script runs,
`mountIslands` renders the Preact component into the element and replaces the
fallback.

This page renders the live Counter island from `example/components/Counter.tsx`
(registered in `example/islands.tsx`):

<div class="island-demo" data-island="counter" data-props='{"start": 4, "step": 2}'>
  <button type="button" disabled>Loading counter island…</button>
</div>

Try the buttons. The rest of the page is plain HTML; only the counter is
interactive. This page is a `.md` file, so the props travel in `data-props` as
JSON instead of being passed by an import. See
[Islands in Markdown & MDX](/islands-in-content.html) for importing components
in `.mdx` and for the full props rules.

## Frontmatter metadata

A post or page can also set `island` in its frontmatter:

```md
---
title: Interactive Demo
island: counter
---
```

This is exposed to templates as `post.island`. Core does not render island
markup from it; use it when a template needs to choose a wrapper, pick a
client script, or display metadata.

## Build-time data for islands

Islands become much more useful when the build prepares their data. The
example site does this in three pieces:

1. The **search plugin** collects every published post, page, and collection
   entry in `transformPost`, skips drafts, and writes `dist/search-index.json`
   with `ctx.emitFile` in `buildEnd`. See [Plugins](/plugins.html).
2. `site.searchIndexUrl` is a custom config field that holds the URL of that
   JSON file. The template passes it to the island as JSON props:

   ```tsx
   <Island
     class="site-search"
     name="search"
     component={Search}
     props={{
       src: site.searchIndexUrl,
       placeholder: 'Search docs…',
     }}
   />
   ```

3. The client entrypoint registers a `search` component, reads the `src`
   prop, and fetches the index lazily when the field receives focus. Type into
   the search box in the sidebar to try it.

The key split is that the plugin runs at build time and the island runs in the
browser. The island receives a small JSON prop pointing at a larger generated
artifact; it does not need to know how the index was produced.

A plugin can also add island entrypoints through its `islands` hook. The hook
runs before templates render, so `site.islandEntrypoints` already contains the
final list when `Page.tsx` emits script tags.

## Bundler options and post-processing

`site.islandBuild` passes overrides to `Bun.build`, such as `minify: false`,
`sourcemap: 'external'`, or `splitting: true`. The defaults remain
`target: 'browser'` and `minify: true`.

Every artifact emitted for an island (the script, chunks, source maps, and
assets) runs through the `transformBundledIsland` hook before it is written.
A plugin can add a license banner or wrapper without editing the client
entrypoint:

```ts
definePlugin({
  name: 'site:banner',
  transformBundledIsland(island) {
    if (island.path.endsWith('.js') && typeof island.content === 'string') {
      return { ...island, content: `/* © My Site */\n${island.content}` };
    }
  },
});
```

See [Configuration](/configuration.html) and
[Plugins](/plugins.html#post-processing-bundled-island-javascript).

## Notes and limits

- `mountIslands` uses Preact's `render`, not `hydrate`. The markup inside
  `[data-island]` is a fallback that gets replaced.
- Islands are mounted once when the script runs. Call `mountIslands` again if
  you inject new elements later; already-mounted elements are skipped.
- The script is loaded on every page that uses the example `Page.tsx`. Keep
  entrypoints small, or make the script tag conditional in your own template.
- The browser bundle is built separately. The example `Island` wrapper renders
  a build-time fallback and serializes the same props into `data-props`.
- `data-props` must be a JSON object. Arrays and primitives are ignored.
- The example loads its island script on every page and the search field
  fetches `search-index.json` only after the first interaction.
