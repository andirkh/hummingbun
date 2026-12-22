---
title: Getting Started
description: Scaffold, build, and publish a Hummingbun site.
date: 2025-01-10
type: page
menu: main
weight: 80
---

Hummingbun is a small static site generator for Bun. It reads Markdown from a
content directory, renders Preact templates to HTML, and copies static assets
into a distribution directory.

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
    menu: [{ name: 'Home', url: '/' }],
    pageSize: 10,
  },
  Template,
);
```

Then add the four templates described in [Templates](/templates.html). See
[Configuration](/configuration.html) for every option.

## Commands

| Command | Purpose |
| --- | --- |
| `bun run build` | Render the site once into `dist/`. |
| `bun run dev` | Rebuild on file changes (`bun run --watch hummingbun.tsx`). |

In this repository the root scripts delegate to the `example/` workspace:

```bash
bun install        # install library + example workspace
bun run build      # build example/dist
bun run dev        # rebuild example on changes
bun run typecheck  # type-check library and example
```

## Next steps

- [Configuration](/configuration.html) — all site options.
- [Content & Frontmatter](/content.html) — how Markdown becomes pages and
  posts.
- [Islands](/islands.html) — add client-side interactivity.
- [Deployment](/deployment.html) — publish to GitHub Pages.
