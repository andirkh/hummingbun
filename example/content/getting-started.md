---
title: Getting Started
description: Scaffold, build, and publish a basic Hummingbun site.
date: 2025-01-10
type: page
menu: main
weight: 100
toc: true
---

Hummingbun is a small static site generator for Bun. It reads Markdown from a
content directory, renders Preact templates to HTML, and copies static assets
into a distribution directory.

This page covers the smallest useful setup. Collections, MDX components,
islands, and build-time plugins are optional; they are introduced in the
Advanced section when you need them.

## Requirements

- Bun 1.4.2 or newer.
- A `template/` directory exporting a `TemplateConfig` object.
- A `hummingbun.tsx` file that calls `hummingbunBuild`.

## Create a site

```bash
bun create hummingbun my-site
cd my-site
bun install
bun run build
```

`bun create hummingbun` runs the scaffolder from `create/`. It copies the
starter configuration, templates, styles, Markdown, and a GitHub Pages
workflow, and replaces `$PROJECT_NAME` with the directory name. The build
output is written to `dist/`.

## Project layout

```text
my-site/
├── content/           # Markdown, one file per post or page
├── static/            # CSS and other assets copied into dist/
├── template/          # Preact templates
├── plugins/           # Optional build-time plugins (advanced)
├── hummingbun.tsx     # Site configuration + build entrypoint
├── .github/workflows/ # GitHub Pages deployment
└── package.json
```

The repository's demo site lives in `example/`. Its source is a working
reference for every feature described in these pages.

## Manual setup

If you prefer not to use the scaffolder:

```bash
bun add hummingbun kinu preact preact-render-to-string
```

Create `hummingbun.tsx`:

```ts
import { hummingbunBuild } from 'hummingbun';
import Template from './template';

await hummingbunBuild(
  {
    title: 'My Site',
    subtitle: 'Words and things',
    description: 'A site built with Hummingbun',
    copyright: '© Me',
    orgName: 'Me',
    authorAvatar: '',
    authorName: 'Me',
    authorUrl: 'https://example.com',
    language: 'en',
    googleSiteVerification: '',
    bingSiteVerification: '',
    siteUrl: 'https://example.com',
    contentDir: 'content',
    staticDir: 'static',
    distributionDir: 'dist',
    kinuStylesheetPath: 'node_modules/kinu/dist/index.css',
    stylesheetPath: 'static/main.css',
    useKinu: true,
    menu: [{ name: 'Home', url: '/' }],
    pageSize: 10,
  },
  Template,
  [], // optional plugins
);
```

Then add the templates described in [Templates](/templates.html). See
[Configuration](/configuration.html) for the core site options.

## Commands

| Command | Purpose |
| --- | --- |
| `bun run build` | Render the site once into `dist/`. |
| `bun run dev` | Rebuild on file changes (`bun run --watch hummingbun.tsx`). |

## Next steps

Finish the basic path:

- [Configuration](/configuration.html) — the core site options.
- [Content & Frontmatter](/content.html) — how Markdown becomes pages and
  posts.
- [Templates](/templates.html) — the components that render the site.
- [Deployment](/deployment.html) — publish to a static host.

When you need more, continue to the Advanced section:

- [Introduction to Advanced](/introduction-to-advanced.html) — a gentle tour of
  what the optional tools make possible.
- [Extending Hummingbun](/extending.html) — an overview of the optional layers.
- [Plugins](/plugins.html) — build-time hooks for search, math, code, and
  anything else.
