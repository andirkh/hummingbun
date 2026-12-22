---
title: Hummingbun v2.1.0
description: Build-time plugins, MDX, optional Kinu, extensible config, and a new documentation site.
date: 2026-12-23
categories: [releases]
tags: [release, changelog]
---

Hummingbun v2.1.0 is out. This release focuses on modularity, content
flexibility, and build-time extension.

## Plugins

- `hummingbunBuild(site, templates, plugins)` now accepts an array of plugins.
- Plugins are plain objects with a name and optional hooks.
- Plugins run at build time, not in the browser.
- Hooks cover content, frontmatter, Markdown, HTML, styles, static files, sitemap, robots, islands, and the end of the build.
- Plugins can write extra files with `ctx.emitFile`.
- `config` hooks can return site config changes.
- `enforce` controls plugin order.
- `definePlugin` gives plugin authors a typed identity helper.
- Existing two-argument `hummingbunBuild(site, templates)` calls still work.

## Extensible configuration

- `SiteConfig` now accepts extra project-specific fields.
- `SiteConfig<T>` types those extra fields.
- Template props and plugin contexts are generic over the site config.
- The example site spreads a base config and a user config object at build time.

## Kinu is optional

- New `useKinu` site option.
- Kinu is enabled by default.
- Set `useKinu: false` to include only your own stylesheet.
- `kinuStylesheetPath` is optional when Kinu is disabled.

## MDX and content

- Content files can be `.md` or `.mdx`.
- `.mdx` files are compiled with `@mdx-js/mdx` and rendered with Preact.
- MDX can import Preact components and pass props to them.
- New `contentExtensions` site option controls which file extensions are scanned.
- Frontmatter is now optional.
- Custom frontmatter fields are preserved.
- Custom fields are available in `post.frontmatter` and on the post itself.

## Islands inside content

- New `Island` example component renders a build-time fallback and serializes props to `data-props`.
- MDX can import island components and pass props through `Island`.
- Markdown can embed islands with raw HTML and JSON props in `data-props`.
- New docs page: [Islands in Markdown & MDX](/islands-in-content.html).
- Shared island components now live in `example/components/`.
- The client registry stays in `example/islands.tsx`.

## New example plugins

- A search plugin collects content and emits `search-index.json`.
- A new search island reads that index.
- A TOC plugin adds heading ids and a table of contents.
- A code-block plugin adds language labels to fenced code.
- A math plugin renders `$...$` and `$$...$$` with KaTeX.
- A new plugin page documents the data shape, context, and every hook.

## Documentation and example site

- The example site now lives in `example/` as a Bun workspace.
- New docs pages explain Extending Hummingbun, Plugins, MDX, and Islands in Markdown & MDX.
- The API reference documents the plugin types and hook helpers.
- Standalone pages now appear in `sitemap.xml`.
- New `hummingbun/islands` browser helper mounts island components.
- New `islandScriptFile` helper derives the output filename for island entrypoints.
- The root scripts now build, dev, and typecheck the example workspace.

## Safety hardening

- Taxonomy names and listing base paths now reject `.` and `..` path segments.
- The islands helper ignores inherited keys on the client registry.
- The example and scaffold JSON-LD blocks escape `<` in titles and descriptions.
- The docs now explain the trust model for content, MDX, and plugins.
- Island props and emitted files are documented as public values.
