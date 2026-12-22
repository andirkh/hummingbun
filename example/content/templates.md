---
title: Templates
description: The four template components, their props, and the Page shell.
date: 2025-01-13
type: page
menu: main
weight: 50
toc: true
---

The second argument to `hummingbunBuild` is a `TemplateConfig`. It has four
Preact components:

| Template | Props | Used for |
| --- | --- | --- |
| `PostTemplate` | `PostPageProps<TSite>` | Every post and standalone page. |
| `PostListTemplate` | `PostListProps<TSite>` | Homepage and paginated taxonomy listings. |
| `TaxonomyTemplate` | `TaxonomyIndexProps<TSite>` | `categories/index.html` and `tags/index.html`. |
| `NotFoundTemplate` | `NotFoundPageProps<TSite>` | `404.html`. |

## Wiring templates up

`template/index.tsx` exports the configuration object:

```tsx
import type { TemplateConfig } from 'hummingbun';
import type { ExampleSiteConfig } from '../site.config';
import NotFoundPage from './NotFoundPage';
import PostList from './PostList';
import PostPage from './PostPage';
import TaxonomyIndex from './TaxonomyIndex';

const Template: TemplateConfig<ExampleSiteConfig> = {
  PostTemplate: PostPage,
  PostListTemplate: PostList,
  TaxonomyTemplate: TaxonomyIndex,
  NotFoundTemplate: NotFoundPage,
};

export default Template;
```

The type parameter carries project-specific site fields into every prop
contract. `TemplateConfig` without a type parameter defaults to the open
`SiteConfig`, so extra fields are still readable through the index signature,
just not typed. The example site declares `ExampleSiteConfig` in
`site.config.ts` and uses it here, in every template, and in the plugin array.

## Props

### PostTemplate (`PostPageProps`)

| Prop | Type | Notes |
| --- | --- | --- |
| `site` | `TSite` | Current site configuration, including custom fields. |
| `post` | `Post` | Rendered post or page, with custom frontmatter. |
| `previous` | `Post \| undefined` | Older post, when there is one. |
| `next` | `Post \| undefined` | Newer post, when there is one. |

### PostListTemplate (`PostListProps`)

| Prop | Type | Notes |
| --- | --- | --- |
| `site` | `TSite` | Current site configuration. |
| `title` | `string` | `Posts` for the homepage, or the taxonomy name. |
| `posts` | `Post[]` | The current page slice. |
| `page` | `number` | 1-based page number. |
| `totalPages` | `number` | Total pages in this listing. |
| `basePath` | `string` | Empty for the homepage, or e.g. `tags/bun`. |
| `canonicalUrl` | `string` | Absolute URL for this page. |

### TaxonomyTemplate (`TaxonomyIndexProps`)

| Prop | Type | Notes |
| --- | --- | --- |
| `site` | `TSite` | Current site configuration. |
| `label` | `"categories" \| "tags"` | Listing kind. |
| `names` | `string[]` | Sorted taxonomy names. |

### NotFoundTemplate (`NotFoundPageProps`)

Only `site` is passed.

## Custom config fields in templates

`PageProps<TSite>` exposes the whole site object. A template typed with
`PageProps<ExampleSiteConfig>` can read a custom `repositoryUrl` or
`searchIndexUrl` without a cast:

```tsx
import type { PageProps } from 'hummingbun';
import type { ExampleSiteConfig } from '../site.config';

function Page({ site, children }: PageProps<ExampleSiteConfig>) {
  return (
    <html>
      <body>
        <a href={site.repositoryUrl}>Source</a>
        {children}
      </body>
    </html>
  );
}
```

The same generic is available on `PostPageProps`, `PostListProps`,
`TaxonomyIndexProps`, and `NotFoundPageProps`. For plugin-generated post
fields such as `post.toc`, cast the field to its plugin-defined type or use a
small helper.

## The `Page` shell

The demo keeps shared HTML, head, the left documentation sidebar, footer, and
script tags in `template/Page.tsx`. `Head.tsx` adds title, description,
canonical URL, Open Graph/Twitter tags, JSON-LD structured data, and optional
Google site verification.

`Page` receives `PageProps<ExampleSiteConfig>`. The example renders:

- `site.menu` as a vertical sidebar on desktop (a wrapped row on narrow
  screens), highlighting the link matching the current `canonicalUrl`.
- A search box rendered through the example `Island` wrapper with the `search`
  component. Its URL comes from the custom `site.searchIndexUrl` config field
  and the index is emitted by the search plugin.
- A `<link rel="stylesheet" href="/styles.css" />` tag for the concatenated
  Kinu + site styles (or site styles alone when `useKinu` is `false`).
- A footer credit and a repository link from the custom `site.repositoryUrl`
  field.
- One `<script type="module">` tag per island entrypoint, using
  `islandScriptFile()` from the package.

`PostPage.tsx` renders the plugin-generated `post.toc` table of contents when
present, before the article body.

The example also self-hosts the Ubuntu and Ubuntu Mono font files under
`static/fonts/` and loads them with `@font-face` in `static/main.css`. The
font licence is shipped alongside them.

## PageProps

`PageProps` includes `title`, `description`, `site`, `canonicalUrl`,
`imageUrl`, `pageType`, `publishedTime`, `modifiedTime`, `tags`, `noIndex`,
and `children`. Core only passes `PostPageProps` to `PostTemplate`; the
`Page` wrapper is a convention you control.

## Using Kinu

The example uses `Prose` for rendered Markdown and `Badge` for tags, and leaves
`useKinu` at its default `true`:

```tsx
import { Prose, Badge } from 'kinu';

<Badge variant="secondary">#{tag}</Badge>
<Prose
  class="post-content"
  dangerouslySetInnerHTML={{ __html: post.body }}
/>
```

Kinu's stylesheet is included before your site CSS in `dist/styles.css`.
Override Kinu tokens or classes in `static/main.css`. To build without Kinu,
set `useKinu: false`; see [Configuration](/configuration.html).

## Plugin HTML transforms

Template rendering produces the complete HTML document. Plugin
`transformHtml` hooks then run in order on every document, with the output
`path`, document `kind`, and related post(s) in the hook context. That is the
right place to inject markup around the page, rewrite links, or add a banner.
The example's content plugins instead use `transformBody`, which runs before
the template and only sees the rendered body.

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
A plugin's `islands` hook can adjust this list before templates render.
