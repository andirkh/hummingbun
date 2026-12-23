---
title: Hummingbun v2.2.0
description: Feature toggles, collections, configurable outputs, and new plugin hooks.
date: 2026-12-24
categories: [releases]
tags: [release, changelog]
---

Hummingbun v2.2.0 is a modularity-focused release that lets a site describe
what it needs instead of working around hardcoded behavior. Build steps can
now be switched off, content can be organized into collections, output paths
and bundles are configurable, and plugins can step into more of the pipeline.
The defaults are unchanged, so existing sites keep building as before while
new projects can opt into only the capabilities they need.

## Feature toggles

- Categories and tags can be switched off individually, and custom taxonomies
  can be registered.
- The main posts listing can be disabled or moved to a custom path with its own
  title.
- Drafts can be included in local previews without editing their frontmatter.
- Sitemap and robots generation can each be turned off.
- The 404 page can be skipped with a config flag or by omitting its template.
- A site can omit its stylesheet path, and no stylesheet is written when there
  is no CSS to emit.
- Automatic merging of page frontmatter into the site menu can be disabled.
- The static directory scan and copy pass can be skipped with a flag or by
  omitting the directory.
- Build timing output can be suppressed or routed through a custom logger.

## Content pipeline

- Frontmatter parsing now handles YAML values containing `=` correctly and
  supports custom parsers, formats, and delimiters.
- Markdown and MDX rendering can be replaced, and MDX can receive remark or
  rehype plugins.
- Named content collections give sections such as docs or changelogs their own
  listing and previous/next navigation.
- Posts and pages can be ordered with a custom sort key or comparator.
- Pages can use an optional page template, and entries can select named
  templates or have a plugin choose one.
- Reading time can be tuned per site instead of using a fixed 200 words per
  minute.

## Output and bundling

- Entry pages can use flat file URLs or directory-style URLs, with menu and
  sitemap links following the same choice.
- Generated core files such as the stylesheet, 404 page, sitemap, and robots
  file can be renamed.
- Island bundles can override Bun options such as minification, source maps,
  and splitting.
- Plugins can write to explicitly approved extra directories while normal
  emitted files stay inside the distribution directory.

## Plugin hooks

- Plugins can post-process each bundled island artifact before it is written.
- A plugin can choose the rendering template for an entry at build time.
- A sort hook can reorder posts, pages, and collections before listings and
  navigation are generated.
- Taxonomy and collection hooks let plugins register archives and content
  collections.
- Drafts now run through content hooks so plugins can inspect them while they
  stay out of output unless included.

## Documentation and safety

- The example documentation and scaffold templates now describe and use the new
  configuration, URL, and output helpers.
- Output writing is boundary-checked across the pipeline, and approved extra
  directories are explicitly opt-in.
