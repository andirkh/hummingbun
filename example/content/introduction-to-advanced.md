---
title: Introduction to Advanced
description: A gentle guide to what the advanced tools let you build, and when to reach for them.
date: 2025-02-06
type: page
menu: main
weight: 55
toc: true
---

You can build a useful site with the basics alone: Markdown files become
pages and posts, a few templates wrap them, and Hummingbun writes static HTML.
If that is all you need, stop there.

The advanced section is for the moment when that basic shape starts to feel
too small. Its features are optional and independent. You can adopt one
without the others, and you do not need to learn all of them before building
something.

## What advanced means here

The advanced tools add four kinds of power to a basic site:

1. **Organization** — collections, sorting, taxonomies, and paginated listings
   change how content is grouped and found.
2. **Content formats** — MDX lets a page import and render Preact components,
   while custom renderers and frontmatter parsers let you change how content
   is read.
3. **Build-time logic** — plugins run during the build and can transform
   content, HTML, CSS, sitemaps, and more.
4. **Browser behavior** — islands are small Preact components that run in the
   browser on otherwise static pages.

Each one is optional. The deductive path is simple:

- If your content needs a new shape, change how it is organized.
- If a page needs to compose itself from code, use MDX.
- If the build needs to compute or emit something, use a plugin.
- If the reader needs to do something on the page, use an island.

## What the advanced tools let you build

A basic site is mostly a library of documents. Advanced features let that
library behave like a small application while remaining a static site.

| Kind of site | Advanced tools that help |
| --- | --- |
| Personal wiki or digital garden | Collections, taxonomies, a search plugin, and islands for filtering |
| Documentation or knowledge base | Collections, sorting, MDX, and search |
| Portfolio or case-study showcase | Named templates, collections, and MDX components |
| Photo, zine, or art project | Custom templates, static files, and small islands for playful interaction |
| Interactive essay or field guide | MDX, plugins that prepare data, and islands that respond to the reader |
| Calculator, filter, or small tool | A plugin for data and logic, an island for the browser interaction |
| Release archive or changelog | Collections, sorting, and taxonomies |
| A fictional world or personal experiment | Content, templates, plugins, and islands combined |

None of these require a backend. The output is still HTML, CSS, JavaScript, and
JSON. What changes is how much the build can prepare and how much the page can
do after it is loaded.

## Why plugins and islands are a pair

A static page is written once. That is its strength: it is fast, portable, and
easy to host. It also means a page cannot think for itself after it is written.

A build-time plugin runs before the page is written. It can read all the
content, add computed fields, transform HTML, generate JSON, or emit extra
files. So the page can arrive already containing the data it needs.

An island runs in the browser and can respond to events. It can update a
filter, open a panel, or play with a small visualization. But an island needs
something to work with.

Put the two together: the plugin prepares the data at build time, and the
island uses it in the browser. The result is a static site that can search,
filter, calculate, react, and play without a server. A search box, an
interactive diagram, a tiny calculator, or a fictional field guide is not a
different kind of website; it is the same static site with a little more
preparation and a little more code.

## For the indie web, not the platform web

Hummingbun is for the indie web: the punks, the misfits, the round pegs in
square holes, the people who see the web differently. Not the ones waiting for
a platform to ship a feature, but the ones who want to make the web they
imagine. That web is finally within reach.

You do not need a database, an admin panel, or a hosted platform deciding what
your site can be. Your site is HTML, CSS, JavaScript, and JSON. Build-time
plugins do the heavy lifting before a page exists, and islands add isolated
pockets of interactivity where you want them. It builds fast, stays simple to
modify and extend, and remains yours from the first line to the last byte.

WordPress and Tumblr are built to be platforms. Hummingbun is built to be
yours. It is the tool for the site those platforms cannot give you: the one
shaped for one person, one project, one odd idea. A fake museum. A personal
field guide. A site that turns notes into an explorable map. A small instrument
rather than a feed. Your imagination is the only feature request you need to
file.

## Where to start

The advanced pages are independent, so start with the problem you have:

- **You want to group or reorder content** —
  [Collections, Sorting & Taxonomies](/content-organization.html)
- **You want components inside content** — [MDX & Components](/mdx.html)
- **You want the page to respond to the reader** — [Islands](/islands.html)
  and [Islands in Markdown & MDX](/islands-in-content.html)
- **You want the build to compute or emit something** —
  [Plugins](/plugins.html)
- **You want control over the generated files and SEO** —
  [Generated Output & SEO](/site-output.html)
- **You want the technical map of all the layers** —
  [Extending Hummingbun](/extending.html)
- **You want the full export and hook list** —
  [API Reference](/api-reference.html)

If you have not built a basic site yet, start with
[Getting Started](/getting-started.html). You do not need to read the whole
advanced section in order; each page can be picked up when its question becomes
yours.
