# Agent Guide

Read this before exploring the tree. It maps the package, the build pipeline,
and the places to change for common tasks.

## What this repository is

`hummingbun` is a static site generator for Bun. One repository contains three
pieces:

- **Library** (`index.ts`, `src/`, `package.json`) — the published `hummingbun`
  package: Markdown -> Preact templates -> static HTML.
- **Scaffolder** (`create/`) — the published `create-hummingbun` package that
  `bun create hummingbun <dir>` runs.
- **Example/docs site** (`example/`) — a Bun workspace that consumes the local
  library by package name (`"hummingbun": "workspace:*"`). It is both the demo
  site and the user documentation.

Do not put library code in `example/` or demo content/templates in the root.
The root `package.json` `files` list only publishes `index.ts`, `src/`, and
`create/`; `example/` is not part of the npm package.

## Quick commands

Run from the repository root:

```bash
bun install        # installs the library deps and the example workspace
bun run build      # cd example && bun run build -> example/dist
bun run dev        # cd example && bun run --watch hummingbun.tsx
bun run typecheck  # tsc for root + tsc -p example/tsconfig.json
```

Useful targeted commands:

```bash
cd example && bun run build
cd create && bun run prepublishOnly   # rebuild cli.js from cli.ts
cd create && bun run typecheck        # check the scaffolder sources
```

If Bun's global cache directory is not writable (common in sandboxes), point it
somewhere writable: `BUN_INSTALL_CACHE_DIR=/tmp/bun-cache bun install`.

There is no automated test suite. For every change run
`bun run typecheck && bun run build`, then inspect `example/dist/` (and check
`git status`). Do not commit `dist/` or `*.tgz`; both are gitignored.

## Repository map

```text
.
├── index.ts                     # public server/build exports
├── src/
│   ├── hummingbunBuild.tsx      # main build pipeline
│   ├── writePaginated.tsx       # paginated listing writer
│   ├── buildTaxonomy.tsx        # category/tag listings + indexes
│   ├── buildSitemap.tsx         # sitemap.xml
│   ├── buildRobotsTxt.tsx       # robots.txt
│   ├── islands.tsx              # browser helper: mountIslands (subpath export)
│   ├── helpers/helpers.ts       # path/date/HTML/XML/island helpers
│   └── types/                   # SiteConfig, Post, TemplateConfig, props...
├── create/
│   ├── cli.ts                   # scaffolder source
│   ├── cli.js                   # tracked compiled CLI (rebuilt by prepublishOnly)
│   ├── template/                # scaffold templates copied into new sites
│   ├── content/                 # scaffold starter content
│   ├── static/                  # scaffold starter CSS
│   └── .github/workflows/       # scaffold deploy workflow
├── example/
│   ├── hummingbun.tsx           # example SiteConfig + build call
│   ├── islands.tsx              # example client entrypoint
│   ├── package.json             # workspace package, build/dev scripts
│   ├── tsconfig.json
│   ├── content/                 # demo posts + docs pages
│   ├── template/                # demo Preact templates
│   └── static/                  # Ubuntu-themed CSS, fonts, favicon
├── .github/workflows/main.yml   # builds example and deploys to gh-pages
├── README.md                    # package README
└── AGENTS.md                    # this file
```

## Build pipeline (`src/hummingbunBuild.tsx`)

`hummingbunBuild(site, templates)` runs from the site root (paths are relative
to `process.cwd()`):

1. **Load content** — `Glob('**/*.md').scan(site.contentDir)`. Frontmatter is
   parsed as TOML if the block contains `=`, otherwise YAML. Drafts
   (`draft: true|"true"`) are skipped. Each Markdown file becomes a `Post`
   (fields in `src/types/Post.ts`), with `slug` = relative path minus `.md`.
   Files with `type: page` (or legacy `isPage: true`) go to `pages`; everything
   else goes to `posts`.
2. **Menu** — a copy of `site.menu` is made and pages with `menu: main` are
   appended, sorted by `weight` descending. Do not mutate the caller's menu.
3. **Render single entries** — each post/page goes through
   `templates.PostTemplate` to `<distributionDir>/<slug>.html`. Post entries
   get `previous` (older) and `next` (newer) neighbors.
4. **Homepage** — `writePaginated` with `basePath: ''` writes `index.html` and
   `page/<n>.html`.
5. **Taxonomies** — `buildTaxonomy` for `categories` and `tags`, which calls
   `writePaginated` for each name and writes `<label>/index.html`.
6. **404** — `templates.NotFoundTemplate` -> `404.html`.
7. **SEO** — `buildSitemap` (home, posts, pages, taxonomies) and
   `buildRobotsTxt`.
8. **Static assets** — every file under `staticDir` is copied preserving
   relative paths. `kinuStylesheetPath` + `stylesheetPath` are concatenated
   (in that order) into `distributionDir/styles.css`.
9. **Islands** — each `site.islandEntrypoints` entry is bundled with
   `Bun.build({ target: 'browser', minify: true })` and named with
   `islandScriptFile(entrypoint)` (e.g. `islands.tsx` -> `islands.js`).

`writePaginated` writes page 1 as `<basePath>/index.html` (or `/` for the
homepage) and pages 2+ as `<basePath>/page/<n>.html`. `basePath` has no leading
slash (e.g. `tags/bun`).

Important: the build **does not clean** `distributionDir`. Stale files remain
until removed. `pageSize` must be >= 1.

## Data model

- `SiteConfig` (`src/types/SiteConfig.ts`) — all site options. Required fields
  include title/description/author/siteUrl, directory paths, both stylesheet
  paths, `menu`, `pageSize`, and verification strings. Optional:
  `rssUrl` (reserved; no feed writer), `islandEntrypoints`.
- `Post` (`src/types/Post.ts`) — title, date, slug, body (HTML), description,
  image, authorAvatar, categories, tags, readingTime, isPage, island,
  menuName, menuWeight.
- `TemplateConfig` (`src/types/TemplateConfig.ts`) — maps the four templates:
  `PostTemplate`, `PostListTemplate`, `TaxonomyTemplate`, `NotFoundTemplate`.
- `PageProps` / `PostPageProps` / `PostListProps` / `TaxonomyIndexProps` /
  `NotFoundPageProps` — template prop contracts.

Server entry exports in `index.ts`: `hummingbunBuild`, `writePaginated`,
`buildTaxonomy`, `buildSitemap`, `buildRobotsTxt`, all helpers from
`src/helpers/helpers.ts`, and all types. The browser helper is intentionally
exported only as the `hummingbun/islands` subpath
(`package.json` `exports`) so client bundles do not pull in Bun/server code.

## How to make common changes

### Add or change a site config option

1. Add the field to `SiteConfig` in `src/types/SiteConfig.ts`.
2. Use it in `hummingbunBuild` or the relevant build module.
3. If templates should expose it, pass it through (the whole `site` is passed).
4. Update the example config `example/hummingbun.tsx` if it should be
   demonstrated, and `example/content/configuration.md`.
5. Update `create/hummingbun.tsx` if newly created sites need the field to
   type-check.

### Add a frontmatter field

1. Parse it in the frontmatter block in `src/hummingbunBuild.tsx`.
2. Add it to `Post` in `src/types/Post.ts` if templates should see it.
3. Use it in a template (example `example/template/PostPage.tsx`).
4. Document it in `example/content/content.md`.

Current special cases: `draft`, `type: page` (plus legacy `isPage`), `menu`,
`weight`, `island`, `category`/`categories`, `tags`.

### Add a generated file/page

1. Render with `preact-render-to-string` and `write()` from `bun` (see
   `buildSitemap.tsx` or the 404 step in `hummingbunBuild.tsx`).
2. Add a template component/type if user code must supply markup:
   `src/types/*`, `src/types/TemplateConfig.ts`, `index.ts`, example
   `template/index.tsx`, and `create/template/index.tsx` if the scaffold should
   support it.
3. Update the sitemap if the new page is indexable.
4. Document it in `example/content/site-output.md` and add a file in
   `example/content/` if the feature is user-facing.

### Add a helper or public export

1. Put server-safe helpers in `src/helpers/helpers.ts`; `index.ts` already
   re-exports them.
2. Put browser-safe helpers in their own file and add a subpath in
   `package.json` `exports` if they must not import the server pipeline.
3. Keep TypeScript source (the package ships `.ts`/`.tsx`; Bun compiles it for
   consumers).
4. Document it in `example/content/api-reference.md`.

### Add or change an island

1. Write the client entrypoint (see `example/islands.tsx`);
   `mountIslands(registry)` from `hummingbun/islands` scans `[data-island]`
   elements, parses `data-props` JSON, and Preact-renders the matching
   component.
2. Add the entrypoint to `islandEntrypoints` in the site config.
3. Template script tags use `islandScriptFile(entrypoint)`; the example
   `example/template/Page.tsx` already maps every entrypoint. If you change
   the output naming, change `islandScriptFile` in one place and both the
   build and templates follow.
4. Add island markup with `data-island` / `data-props` (raw HTML survives
   `Bun.markdown.html`) or render it from a template.
5. Put demo styles in `example/static/main.css` and document behavior in
   `example/content/islands.md`.

Note: `post.island` is parsed from frontmatter and exposed to templates, but
core does not render island markup from it.

### Change templates / example UI

- Shared shell: `example/template/Page.tsx` (head, left documentation sidebar,
  footer, island script tags) and `example/template/Head.tsx`
  (SEO/meta/JSON-LD). The sidebar is sticky on desktop and becomes a wrapped
  top navigation row at `max-width: 960px`; the active link is matched against
  `canonicalUrl`.
- Entry rendering: `example/template/PostPage.tsx`.
- Listings: `example/template/PostList.tsx` (cards + pagination).
- Taxonomy indexes: `example/template/TaxonomyIndex.tsx`.
- Styles: `example/static/main.css`; it uses the Ubuntu palette with aubergine
  backgrounds (`--aubergine-*`, `--ubuntu-orange`, etc.) and overrides Kinu
  tokens via `--k-*`. Kinu's CSS is concatenated before this file, so this
  file wins on ties. The page body uses `.bg-cutting-mat`: a 100px major /
  20px minor grid with dots, layered over the aubergine radial glow.
- Fonts: the example self-hosts Ubuntu (400/500/700) and Ubuntu Mono
  (400/700) WOFF2 files in `example/static/fonts/` with `@font-face` rules at
  the top of `main.css`. The Woff2 files are served from `/fonts/...`; keep
  the Ubuntu Font Licence file with them when adding or replacing fonts.
- Keep docs in `example/content/` accurate when behavior changes. Pages are
  created with `type: page`, `menu: main`, and `weight`; the menu is built
  from those weights.

### Update the scaffolder

- Templates/content copied into new projects live under `create/`. The CLI
  copies everything except `cli.ts` and `node_modules`.
- If you edit `create/cli.ts`, rebuild the tracked right-hand side:
  `cd create && bun build cli.ts --outfile cli.js --target bun`.
- The scaffold's `Page.tsx` is intentionally simpler than the example's
  Ubuntu-themed design; do not copy example styling there unless intended.
- Keep `$PROJECT_NAME` placeholders in scaffold files.

## CI and deployment

`.github/workflows/main.yml` on pushes to `main`:

1. `bun install`
2. `bun run typecheck`
3. `bun run build` (root script delegates to `example/`)
4. Removes `node_modules` and `example/node_modules`.
5. Creates an orphan `gh-pages` branch, moves `example/dist/*` to its root,
   adds `.nojekyll` and `CNAME`, and force-pushes.

If the example output directory or build command changes, update this
workflow (especially the `mv ./example/dist/* .` line). The workflow needs
`permissions: contents: write`. `create/.github/workflows/main.yml` is the
scaffold's separate deploy workflow; keep it updated for generated sites.

## Gotchas checklist

- Library root scripts delegate to `example/`; `bun run build` must keep
  working from the repository root.
- Root `tsconfig.json` includes only `index.ts` and `src/`; example files are
  checked by `example/tsconfig.json` via the composite `typecheck` script.
- `example` depends on the library through a workspace, not relative imports.
  Import from `'hummingbun'` / `'hummingbun/islands'`.
- `siteUrl` should not have a trailing slash (code builds
  `${siteUrl}/...`).
- Pages (`type: page`) are excluded from homepage/taxonomies but are included
  in the sitemap; posts are the opposite for homepage/taxonomies.
- Posted menu entries come only from pages with `menu: main`; weights sort
  descending. Base `site.menu` items are not sorted.
- Frontmatter detection is line-based: a leading `---` block, YAML unless the
  block contains `=`. Raw Markdown/HTML is converted with
  `Bun.markdown.html`.
- `Bun.build` is called for island entrypoints from the site cwd; the output
  name is derived from the basename after stripping `.ts`/`.tsx`.
- The example workspace's dependencies are hoisted to the root `node_modules`;
  its `kinuStylesheetPath` is therefore `../node_modules/kinu/dist/index.css`.
  A scaffolded site, which is not a workspace, uses
  `node_modules/kinu/dist/index.css`.
- The build does not clear `dist/`; stale output can hide removed content.
- The example `Page.tsx` links only `/styles.css`, which already contains
  `static/main.css`; static files are still copied into `dist/`.
- No `dist/` or `*.tgz` files are committed.

## Where to look for...

| Need | File |
| --- | --- |
| Change build order or outputs | `src/hummingbunBuild.tsx` |
| Change pagination paths | `src/writePaginated.tsx` |
| Change category/tag output | `src/buildTaxonomy.tsx` |
| Change sitemap URLs | `src/buildSitemap.tsx` |
| Change crawler rules | `src/buildRobotsTxt.tsx` |
| Add shared logic | `src/helpers/helpers.ts` |
| Change island mount behavior | `src/islands.tsx` |
| Change config/type contracts | `src/types/` |
| Change example docs | `example/content/` |
| Change example look/feel | `example/template/`, `example/static/main.css` |
| Change example config | `example/hummingbun.tsx` |
| Change new-site scaffold | `create/` (rebuild `cli.js` after `cli.ts`) |
| Change deployment | `.github/workflows/main.yml` |
| Understand consumer-facing exports | `package.json` `exports`, `index.ts` |
