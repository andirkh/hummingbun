---
title: How to Integrate Hummingbun
description: Getting started with your own Hummingbun site
date: 2025-01-02
categories: [guides]
tags: [guide, integration]
---

Setting up your Hummingbun site is as gentle as the flutter of wings.

## Quick Start

```bash
bun create hummingbun my-site
cd my-site
bun install
```

## Create Your Build Script

In your `hummingbun.tsx`, compose the site from a base config and your own
values, then pass templates and optional plugins:

```ts
import { hummingbunBuild } from "hummingbun";
import Template from "./template";
import { plugins } from "./plugins";
import { siteConfig } from "./site.config";
import { userConfig } from "./user.config";

await hummingbunBuild({ ...siteConfig, ...userConfig }, Template, plugins);
```

`SiteConfig` accepts extra fields, so `searchIndexUrl`, `repositoryUrl`, or any
other project-specific value can flow through to templates and plugins. Keep
the shared fields in one file and your own overrides in another; the object
spread is the whole merge.

## Write Your Content

Create Markdown (`.md`) or MDX (`.mdx`) files in the `content/` directory. Each
becomes a post or page. Frontmatter is optional, and custom frontmatter fields
are preserved for templates and plugins.

## Add Build-Time Power

Plugins are the build-time extension point. They are plain objects with hooks
that can transform content, render HTML, generate JSON, append CSS, or write
extra files. Pass as many as you need as the third argument to
`hummingbunBuild`:

```ts
await hummingbunBuild(site, Template, [
  {
    name: "my-site:search-index",
    transformPost(post, ctx) {
      // collect content while it loads
    },
    async buildEnd(ctx) {
      await ctx.emitFile("search-index.json", "[]");
    },
  },
]);
```

## Deploy

Push to GitHub. Let the workflow handle the rest. Your site blooms on the web.
