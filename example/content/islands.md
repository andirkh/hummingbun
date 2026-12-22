---
title: Islands
description: Add client-side Preact interactivity to selected parts of static pages.
date: 2025-01-14
type: page
menu: main
weight: 40
---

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

This page renders the live example from `example/islands.tsx`:

<div class="island-demo" data-island="counter" data-props='{"start": 4, "step": 2}'>
  <button type="button" disabled>Loading counter island…</button>
</div>

Try the buttons. The rest of the page is plain HTML; only the counter is
interactive.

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

## Notes and limits

- `mountIslands` uses Preact's `render`, not `hydrate`. The markup inside
  `[data-island]` is a fallback that gets replaced.
- Islands are mounted once when the script runs. Call `mountIslands` again if
  you inject new elements later; already-mounted elements are skipped.
- The script is loaded on every page that uses the example `Page.tsx`. Keep
  entrypoints small, or make the script tag conditional in your own template.
- Only the browser bundle is built. Server-side rendering of island components
  is up to your template.
- `data-props` must be a JSON object. Arrays and primitives are ignored.
