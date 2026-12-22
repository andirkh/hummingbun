# hummingbun

Static site generator for Bun.

## Install

```sh
bun add hummingbun
```

## Use

```ts
import { hummingbunBuild } from "hummingbun";

await hummingbunBuild(site, templates);
```

Content lives in Markdown, pages are rendered with Preact templates, and the
result is a static site ready for any host.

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

## Create a site

```sh
bun create hummingbun my-site
cd my-site
bun install
bun run build
```

## Example and docs

The `example/` directory is a complete site that documents configuration,
content, templates, islands, generated output, the API, and deployment. It is
deployed to [hummingbun.pouffer.com](https://hummingbun.pouffer.com).

## Repository layout

- `src/` and `index.ts` — the published Hummingbun library.
- `create/` — the `create-hummingbun` scaffolder package.
- `example/` — the demo/docs site (a Bun workspace).

## Development

```sh
bun install
bun run build     # build example/dist
bun run dev       # rebuild the example on changes
bun run typecheck # type-check the library and example
```
