---
title: Deployment
description: Build locally and publish the generated site with GitHub Actions.
date: 2025-01-17
type: page
menu: main
weight: 60
toc: true
---

Hummingbun produces plain HTML, CSS, JavaScript, and XML. Any static host can
serve the contents of the distribution directory.

## Build locally

In a scaffolded site, build from the site directory:

```bash
bun install
bun run build
```

Preview the output with any static file server, for example:

```bash
python3 -m http.server 4173 --directory dist
```

Then open `http://localhost:4173`.

### Working on this repository

The root scripts delegate to the `example/` workspace:

```bash
bun install        # install library + example workspace
bun run build      # build example/dist
bun run dev        # rebuild example on changes
bun run typecheck  # type-check library and example
```

Serve the example with:

```bash
python3 -m http.server 4173 --directory example/dist
```

## Watch mode

```bash
bun run dev
```

The `dev` script runs the build with `--watch`; it rebuilds the whole site when
files change. It is a build watcher, not a development server, so serve the
output directory separately while working.

## Preview drafts and staging builds

Draft entries are excluded by default. For a local preview, set
`includeDrafts: true` instead of editing frontmatter. Environment-specific
toggles can be driven from `process.env`:

```ts
await hummingbunBuild(
  {
    ...siteConfig,
    includeDrafts: process.env.PREVIEW === '1',
    generateSitemap: process.env.PREVIEW === '1' ? false : true,
    generateRobotsTxt: process.env.PREVIEW === '1' ? false : true,
    quiet: process.env.CI === '1',
  },
  Template,
  plugins,
);
```

The same toggles work for private or staging builds where crawlable SEO files,
the 404 page, or static copying should be skipped. See
[Configuration](/configuration.html#feature-toggles).

## GitHub Pages workflow

The repository's `.github/workflows/main.yml` runs on pushes to `main`:

1. Check out the repository and install Bun.
2. Run `bun install`.
3. Run `bun run typecheck`.
4. Run `bun run build` (the root script delegates to the `example/` workspace).
5. Move `example/dist/*` to the root of an orphan `gh-pages` branch, add
   `.nojekyll` and `CNAME`, commit, and force-push that branch.

The workflow must remove `node_modules` and `example/node_modules` before
creating the orphan branch, because `.gitignore` is removed when the old tree
is cleared.

## Custom domain

The deployment step writes a fixed CNAME:

```yaml
echo "hummingbun.pouffer.com" > CNAME
```

Change that line to your domain, and update `siteUrl` in `hummingbun.tsx` so
canonical URLs, the sitemap, and Open Graph tags match. In this repository the
example keeps its `siteUrl` in `example/site.config.ts`. Keep the
custom-domain setting in GitHub Pages pointed at the same host.

## Scaffolded sites

`bun create hummingbun` includes its own `.github/workflows/main.yml`. It
follows the same build-then-force-push-`gh-pages` pattern. Review its CNAME
line and `siteUrl` before the first deploy. If you use the repository's
workflow as a reference, note that the scaffold builds in the project root
rather than in `example/`.

## Deploying elsewhere

Upload the contents of `dist/` to Netlify, Cloudflare Pages, S3, or any other
static host. No runtime is required; the island scripts are ordinary ES
modules.
