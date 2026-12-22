# Agent Guide

Read this before exploring the tree. It maps the package, the build pipeline,
and the places to change for common tasks.

## What this repository is

`hummingbun` is a static site generator for Bun. One repository contains three
pieces:

- **Library** (`index.ts`, `src/`, `package.json`) — the published `hummingbun`
  package: Markdown/MDX -> Preact templates -> static HTML, with build-time
  plugins.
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
│   ├── plugins.ts               # plugin ordering, hook runners, definePlugin
│   ├── paths.ts                 # relative-path segment validation
│   ├── islands.tsx              # browser helper: mountIslands (subpath export)
│   ├── helpers/helpers.ts       # path/date/HTML/XML/island helpers
│   └── types/                   # SiteConfig, Post, TemplateConfig, Plugin, props...
├── create/
│   ├── cli.ts                   # scaffolder source
│   ├── cli.js                   # tracked compiled CLI (rebuilt by prepublishOnly)
│   ├── template/                # scaffold templates copied into new sites
│   ├── content/                 # scaffold starter content
│   ├── static/                  # scaffold starter CSS
│   └── .github/workflows/       # scaffold deploy workflow
├── example/
│   ├── hummingbun.tsx           # spread config + build call with plugins
│   ├── site.config.ts           # base SiteConfig + ExampleSiteConfig type
│   ├── user.config.ts           # project-specific config values
│   ├── plugins/                 # example build-time plugins
│   ├── components/              # shared Preact components + Island wrapper
│   ├── islands.tsx              # client registry for counter + search
│   ├── package.json             # workspace package, build/dev scripts
│   ├── tsconfig.json
│   ├── content/                 # demo posts + docs pages (.md and .mdx)
│   ├── template/                # demo Preact templates
│   └── static/                  # Ubuntu-themed CSS, fonts, favicon
├── .github/workflows/main.yml   # builds example and deploys to gh-pages
├── README.md                    # package README
└── AGENTS.md                    # this file
```

## Build pipeline (`src/hummingbunBuild.tsx`)

`hummingbunBuild(site, templates, plugins?)` runs from the site root (paths
are relative to `process.cwd()`). Plugins are sorted by `enforce` (`pre`,
array order, `post`) and hooks run in the order listed below.

1. **Resolve config** — copy the caller's site object (never mutate it),
   apply defaults (`useKinu: true`, `contentExtensions: ['.md', '.mdx']`), run
   the `config` hooks (their returned partials are shallow-merged), validate,
   then run `buildStart`.
2. **Load content** — scan `site.contentDir` for files whose extension is in
   `contentExtensions`. For each file: read source, run `transformSource`,
   parse optional frontmatter (TOML if the block contains `=`, otherwise
   YAML), run `transformFrontmatter`, skip drafts
   (`draft: true|"true"`), run `transformMarkdown`, render (`.mdx` with
   `@mdx-js/mdx` + Preact's JSX runtime, every other extension with
   `Bun.markdown.html`), run `transformBody`, build the `Post` (core fields in
   `src/types/Post.ts`, custom frontmatter copied top-level and in
   `post.frontmatter`), then run `transformPost`. Files with `type: page` (or
   legacy `isPage: true`) go to `pages`; everything else goes to `posts`.
3. **Content loaded / menu / islands** — run `contentLoaded` (post/page arrays
   are mutable), append page entries with `menu: main` sorted by `weight`
   descending, run the `menu` and `islands` hooks. The caller's menu is never
   mutated.
4. **Render single entries** — each post/page goes through
   `templates.PostTemplate` to `<distributionDir>/<slug>.html`. Post entries
   get `previous` (older) and `next` (newer) neighbors. Every HTML document
   then runs through `transformHtml` before writing.
5. **Homepage** — `writePaginated` with `basePath: ''` writes `index.html` and
   `page/<n>.html`, with `transformHtml` applied to each listing.
6. **Taxonomies** — `buildTaxonomy` for `categories` and `tags`, which calls
   `writePaginated` for each name and writes `<label>/index.html` (both apply
   `transformHtml`).
7. **404** — `templates.NotFoundTemplate` -> `404.html` (`transformHtml`).
8. **SEO** — `buildSitemap` (home, posts, pages, taxonomies) and
   `buildRobotsTxt`, with `sitemap` / `robotsTxt` hooks.
9. **Static assets and styles** — each file under `staticDir` goes through
   `transformStaticFile` then is copied preserving relative paths. When
   `useKinu !== false`, `kinuStylesheetPath` is prepended to `stylesheetPath`;
   the result goes through `styles` and becomes `distributionDir/styles.css`.
10. **Islands** — each `site.islandEntrypoints` entry is bundled with
    `Bun.build({ target: 'browser', minify: true })` and named with
    `islandScriptFile(entrypoint)` (e.g. `islands.tsx` -> `islands.js`).
11. **Build end** — run `buildEnd`; `ctx.emitFile(path, content)` writes extra
    files under `distributionDir` and rejects path traversal.

`writePaginated` writes page 1 as `<basePath>/index.html` (or `/` for the
homepage) and pages 2+ as `<basePath>/page/<n>.html`. `basePath` has no leading
slash (e.g. `tags/bun`). `writePaginated`, `buildTaxonomy`, `buildSitemap`, and
`buildRobotsTxt` accept optional transform callbacks used by the build to run
plugin hooks.

Important: the build **does not clean** `distributionDir`. Stale files remain
until removed. `pageSize` must be >= 1.

## Data model

- `SiteConfig` (`src/types/SiteConfig.ts`) — all site options. Required fields
  include title/description/author/siteUrl, directory paths,
  `stylesheetPath`, `menu`, `pageSize`, and verification strings. Optional:
  `rssUrl` (reserved; no feed writer), `islandEntrypoints`, `useKinu`
  (default `true`), `kinuStylesheetPath` (required unless `useKinu: false`),
  `contentExtensions` (default `['.md', '.mdx']`). Extra keys are allowed via
  an index signature; `SiteConfig<TExtensions>` types them.
- `Post` (`src/types/Post.ts`) — title, date, slug, body (HTML), description,
  image, authorAvatar, categories, tags, readingTime, isPage, island,
  menuName, menuWeight, `frontmatter` (full parsed object). Indexable for
  custom/plugin fields.
- `TemplateConfig<TSite>` (`src/types/TemplateConfig.ts`) — maps the four
  templates: `PostTemplate`, `PostListTemplate`, `TaxonomyTemplate`,
  `NotFoundTemplate`.
- `PageProps` / `PostPageProps` / `PostListProps` / `TaxonomyIndexProps` /
  `NotFoundPageProps` — template prop contracts, generic over `TSite`.
- `HummingbunPlugin<TSite>` (`src/types/Plugin.ts`) — build-time plugin
  contract. Hooks: `config`, `buildStart`, `transformSource`,
  `transformFrontmatter`, `transformMarkdown`, `transformBody`,
  `transformPost`, `contentLoaded`, `menu`, `islands`, `transformHtml`,
  `sitemap`, `robotsTxt`, `styles`, `transformStaticFile`, `buildEnd`.
  Context types: `BuildContext`, `ContentContext`, `HtmlContext`.

Server entry exports in `index.ts`: `hummingbunBuild`, `writePaginated`,
`buildTaxonomy`, `buildSitemap`, `buildRobotsTxt`, `definePlugin`, all helpers
from `src/helpers/helpers.ts`, and all types (including the plugin contract).
The browser helper is intentionally
exported only as the `hummingbun/islands` subpath
(`package.json` `exports`) so client bundles do not pull in Bun/server code.

## How to make common changes

### Add or change a site config option

1. Add the field to `SiteConfig` in `src/types/SiteConfig.ts`.
2. Use it in `hummingbunBuild` or the relevant build module.
3. If templates should expose it, pass it through (the whole `site` is passed).
4. Update the example config in `example/site.config.ts` /
   `example/user.config.ts` if it should be demonstrated, and
   `example/content/configuration.md` (plus `extending.md` if it affects the
   extension story).
5. Update `create/hummingbun.tsx` if newly created sites need the field to
   type-check.

### Add a frontmatter field

Custom frontmatter fields already pass through to `post.frontmatter` and top-
level post properties, so most fields need no core change. Only add a field
when it needs special parsing or semantics:

1. Parse it in the content loop in `src/hummingbunBuild.tsx` (and add it to
   `coreFrontmatterKeys` so it is not copied as an extra property twice).
2. Add it to `Post` in `src/types/Post.ts` if templates should see it typed.
3. Use it in a template (example `example/template/PostPage.tsx`) or a plugin
   (example `example/plugins/toc.ts`).
4. Document it in `example/content/content.md`.

Current special cases: `draft`, `type: page` (plus legacy `isPage`), `menu`,
`weight`, `island`, `category`/`categories`, `tags`.

### Add or change a plugin hook

1. Add the hook signature and context fields to `src/types/Plugin.ts`.
2. Invoke it at the right pipeline point in `src/hummingbunBuild.tsx` using
   `applyTransform` / `applySideEffectHook` from `src/plugins.ts` (or add a
   runner there). Lower-level build functions accept transform callbacks so
   the build can pass closures.
3. Export any new context/type from `src/types/index.ts` and document it in
   `example/content/plugins.md` and `api-reference.md`.
4. Update `example/plugins/` if the example site should demonstrate it.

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
5. For content-level usage, import the pure component into `.mdx` and wrap it
   with `example/components/Island.tsx`; pass JSON-serializable props. Markdown
   content uses raw `data-props` markup. Keep the client registry in
   `example/islands.tsx`.
6. Put demo styles in `example/static/main.css` and document behavior in
   `example/content/islands.md`.

Note: `post.island` is parsed from frontmatter and exposed to templates, but
core does not render island markup from it.

### Change templates / example UI

- Shared shell: `example/template/Page.tsx` (head, left documentation sidebar,
  search island, footer, island script tags) and `example/template/Head.tsx`
  (SEO/meta/JSON-LD). The sidebar is sticky on desktop and becomes a wrapped
  top navigation row at `max-width: 960px`; the active link is matched against
  `canonicalUrl`.
- Entry rendering: `example/template/PostPage.tsx`.
- Listings: `example/template/PostList.tsx` (cards + pagination).
- Taxonomy indexes: `example/template/TaxonomyIndex.tsx`.
- Example content plugins: `example/plugins/` (code blocks, math, search
  index, TOC). They are wired in `example/plugins/index.ts` and used by
  `example/hummingbun.tsx`.
- Shared components: `example/components/Counter.tsx`,
  `example/components/Search.tsx`, and `example/components/Callout.tsx`.
  `example/components/Island.tsx` wraps a component with `data-island` and
  serializes props; use it from MDX so server fallback and browser props stay
  in sync.
- Client registry: `example/islands.tsx`. `Page.tsx` renders the search island
  through `Island`; `content/islands-in-content.mdx` is the live guide for
  passing props in MDX and Markdown.
- Changelog post: `example/content/hummingbun-2-1-0.md`.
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
  block contains `=`. Frontmatter is optional. `.mdx` content is compiled by
  `@mdx-js/mdx` with Preact's JSX runtime; every other configured extension
  uses `Bun.markdown.html`.
- `@mdx-js/mdx` is a runtime dependency; MDX content can import files relative
  to the content file and is evaluated at build time (trusted content).
- Plugins run in `enforce` order. Transform hooks chain when they return a
  value; returning `undefined` keeps the previous value. `config` partials are
  shallow-merged. `transformHtml` covers post/page/listing/taxonomy/not-found;
  `islands` runs before templates render.
- The example uses `useKinu: true`; its `kinuStylesheetPath` is
  `../node_modules/kinu/dist/index.css` because deps are hoisted. `useKinu:
  false` skips Kinu and makes `kinuStylesheetPath` unnecessary. The example's
  math plugin resolves KaTeX through `Bun.resolveSync`, appends KaTeX CSS in
  `styles`, and emits WOFF2 fonts with `ctx.emitFile` in `buildEnd`.
- `Bun.build` is called for island entrypoints from the site cwd; the output
  name is derived from the basename after stripping `.ts`/`.tsx`.
- The example workspace's dependencies are hoisted to the root `node_modules`,
  so its `kinuStylesheetPath` is `../node_modules/kinu/dist/index.css`. A
  scaffolded site, which is not a workspace, uses
  `node_modules/kinu/dist/index.css`.
- The build does not clear `dist/`; stale output can hide removed content.
- The example `Page.tsx` links only `/styles.css`, which already contains
  `static/main.css`; static files are still copied into `dist/`.
- Custom frontmatter keys appear at the top level of `Post` (except the
  reserved core/control keys) and in `post.frontmatter`; use `post.frontmatter`
  for the raw parsed values.
- Taxonomy names and `writePaginated` `basePath` reject `.` / `..` path
  segments (via `src/paths.ts`) so content cannot write outside the intended
  output directory. `ctx.emitFile` and transformed static paths also reject
  escapes from `distributionDir`.
- Markdown raw HTML, MDX evaluation, templates, and plugins are trusted
  build-time code. The library does not sandbox them; docs warn users not to
  build untrusted content and not to put secrets in content/config/island props.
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
| Change plugin contract or hooks | `src/types/Plugin.ts` |
| Change hook scheduling / definePlugin | `src/plugins.ts` |
| Change build-time plugin order | `src/hummingbunBuild.tsx` |
| Change output path validation | `src/paths.ts` |
| Change island mount behavior | `src/islands.tsx` |
| Change config/type contracts | `src/types/` |
| Change example docs | `example/content/` |
| Change example plugins | `example/plugins/` |
| Change example look/feel | `example/template/`, `example/static/main.css` |
| Change example config | `example/site.config.ts`, `example/user.config.ts`, `example/hummingbun.tsx` |
| Change new-site scaffold | `create/` (rebuild `cli.js` after `cli.ts`) |
| Change deployment | `.github/workflows/main.yml` |
| Understand consumer-facing exports | `package.json` `exports`, `index.ts` |
