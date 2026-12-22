---
title: Templates
description: The four template components, their props, and the Page shell.
date: 2025-01-13
type: page
menu: main
weight: 50
---

The second argument to `hummingbunBuild` is a `TemplateConfig`. It has four
Preact components:

| Template | Props | Used for |
| --- | --- | --- |
| `PostTemplate` | `PostPageProps` | Every post and standalone page. |
| `PostListTemplate` | `PostListProps` | Homepage and paginated taxonomy listings. |
| `TaxonomyTemplate` | `TaxonomyIndexProps` | `categories/index.html` and `tags/index.html`. |
| `NotFoundTemplate` | `NotFoundPageProps` | `404.html`. |

## Wiring templates up

`template/index.tsx` exports the configuration object:

```tsx
import type { TemplateConfig } from 'hummingbun';
import NotFoundPage from './NotFoundPage';
import PostList from './PostList';
import PostPage from './PostPage';
import TaxonomyIndex from './TaxonomyIndex';

const Template: TemplateConfig = {
  PostTemplate: PostPage,
  PostListTemplate: PostList,
  TaxonomyTemplate: TaxonomyIndex,
  NotFoundTemplate: NotFoundPage,
};

export default Template;
```

## Props

### PostTemplate (`PostPageProps`)

| Prop | Type | Notes |
| --- | --- | --- |
| `site` | `SiteConfig` | Current site configuration. |
| `post` | `Post` | Rendered post or page. |
| `previous` | `Post \| undefined` | Older post, when there is one. |
| `next` | `Post \| undefined` | Newer post, when there is one. |

### PostListTemplate (`PostListProps`)

| Prop | Type | Notes |
| --- | --- | --- |
| `site` | `SiteConfig` | Current site configuration. |
| `title` | `string` | `Posts` for the homepage, or the taxonomy name. |
| `posts` | `Post[]` | The current page slice. |
| `page` | `number` | 1-based page number. |
| `totalPages` | `number` | Total pages in this listing. |
| `basePath` | `string` | Empty for the homepage, or e.g. `tags/bun`. |
| `canonicalUrl` | `string` | Absolute URL for this page. |

### TaxonomyTemplate (`TaxonomyIndexProps`)

| Prop | Type | Notes |
| --- | --- | --- |
| `site` | `SiteConfig` | Current site configuration. |
| `label` | `"categories" \| "tags"` | Listing kind. |
| `names` | `string[]` | Sorted taxonomy names. |

### NotFoundTemplate (`NotFoundPageProps`)

Only `site` is passed.

## The `Page` shell

The demo keeps shared HTML, head, the left documentation sidebar, footer, and
script tags in `template/Page.tsx`. `Head.tsx` adds title, description,
canonical URL, Open Graph/Twitter tags, JSON-LD structured data, and optional
Google site verification.

`Page` receives `PageProps` plus its children. The example renders:

- `site.menu` as a vertical sidebar on desktop (a wrapped row on narrow
  screens), highlighting the link matching the current `canonicalUrl`.
- A `<link rel="stylesheet" href="/styles.css" />` tag for the concatenated
  Kinu + site styles.
- One `<script type="module">` tag per island entrypoint, using
  `islandScriptFile()` from the package.

The example also self-hosts the Ubuntu and Ubuntu Mono font files under
`static/fonts/` and loads them with `@font-face` in `static/main.css`. The
font licence is shipped alongside them.

## PageProps

`PageProps` includes `title`, `description`, `site`, `canonicalUrl`,
`imageUrl`, `pageType`, `publishedTime`, `modifiedTime`, `tags`, `noIndex`,
and `children`. Core only passes `PostPageProps` to `PostTemplate`; the
`Page` wrapper is a convention you control.

## Using Kinu

The example uses `Prose` for rendered Markdown and `Badge` for tags:

```tsx
import { Prose, Badge } from 'kinu';

<Badge variant="secondary">#{tag}</Badge>
<Prose
  class="post-content"
  dangerouslySetInnerHTML={{ __html: post.body }}
/>
```

Kinu's stylesheet is included before your site CSS in `dist/styles.css`.
Override Kinu tokens or classes in `static/main.css`.

## Adding an island script tag

The example `Page.tsx` does this for every configured entrypoint:

```tsx
import { islandScriptFile } from 'hummingbun';

{(site.islandEntrypoints ?? []).map((entrypoint) => (
  <script
    key={entrypoint}
    type="module"
    src={`/${islandScriptFile(entrypoint)}`}
  />
))}
```

Leave `islandEntrypoints` empty or undefined and no script tags are rendered.
