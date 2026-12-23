---
title: Templates
description: The template components, their props, per-entry selection, and the Page shell.
date: 2025-01-13
type: page
menu: main
weight: 50
toc: true
---

The second argument to `hummingbunBuild` is a `TemplateConfig`. It maps Preact
components to the generated pages.

| Template | Props | Used for |
| --- | --- | --- |
| `PostTemplate` | `PostPageProps<TSite>` | Every post by default. |
| `PageTemplate` | `PostPageProps<TSite>` | Optional. Standalone pages, falling back to `PostTemplate`. |
| `PostListTemplate` | `PostListProps<TSite>` | Main listing, collection listings, and paginated taxonomy listings. |
| `TaxonomyTemplate` | `TaxonomyIndexProps<TSite>` | Enabled taxonomy indexes such as `categories/index.html`. |
| `NotFoundTemplate` | `NotFoundPageProps<TSite>` | Optional. The 404 page. Omit it or set `generate404: false` to skip. |
| `entryTemplates` | `Record<string, ComponentType<PostPageProps<TSite>>>` | Optional named templates selected by `template` frontmatter. |

## Wiring templates up

`template/index.tsx` exports the configuration object:

```tsx
import type { TemplateConfig } from 'hummingbun';
import type { ExampleSiteConfig } from '../site.config';
import NotFoundPage from './NotFoundPage';
import PostList from './PostList';
import PostPage from './PostPage';
import StaticPage from './StaticPage';
import TaxonomyIndex from './TaxonomyIndex';
import LandingTemplate from './LandingTemplate';

const Template: TemplateConfig<ExampleSiteConfig> = {
  PostTemplate: PostPage,
  PageTemplate: StaticPage,
  PostListTemplate: PostList,
  TaxonomyTemplate: TaxonomyIndex,
  NotFoundTemplate: NotFoundPage,
  entryTemplates: {
    landing: LandingTemplate,
  },
};

export default Template;
```

The type parameter carries project-specific site fields into every prop
contract. `TemplateConfig` without a type parameter defaults to the open
`SiteConfig`, so extra fields are still readable through the index signature,
just not typed. The example site declares `ExampleSiteConfig` in
`site.config.ts` and uses it here, in every template, and in the plugin array.

## Choosing a template per entry

There are three layers, from least to most dynamic:

1. **Default by kind** — posts use `PostTemplate`; pages use `PageTemplate`
   when present and otherwise fall back to `PostTemplate`.
2. **Frontmatter selection** — a file with `template: landing` uses the
   component registered under `entryTemplates.landing`. A missing named
   template throws a descriptive error.
3. **Plugin selection** — the `resolveTemplate` hook receives the currently
   selected component and the entry context (`post`, `isPage`, `templateName`,
   `collection`, `defaultTemplate`) and may return a replacement component.
   Hooks chain in plugin order; returning `undefined` keeps the current one.

This keeps a landing page or gallery layout out of the shared post template:

```ts
const plugin = definePlugin({
  name: 'site:landing',
  resolveTemplate(template, ctx) {
    if (ctx.post.frontmatter.landing === true) {
      return LandingTemplate;
    }
    return template;
  },
});
```

## Props

### PostTemplate and PageTemplate (`PostPageProps`)

| Prop | Type | Notes |
| --- | --- | --- |
| `site` | `TSite` | Current site configuration, including custom fields. |
| `post` | `Post` | Rendered post, page, or collection entry, with custom frontmatter. |
| `previous` | `Post \| undefined` | Previous entry in the sorted list, when there is one. |
| `next` | `Post \| undefined` | Next entry in the sorted list, when there is one. |

Posts and collection entries receive neighbors within their own list. Pages do
not receive neighbors. Use `entryUrl(post.slug, site)` for links rather than
hardcoding `.html`, so the template works with either `urlStyle`.

### PostListTemplate (`PostListProps`)

| Prop | Type | Notes |
| --- | --- | --- |
| `site` | `TSite` | Current site configuration. |
| `title` | `string` | `Posts` for the main listing, a collection/listing title, or the taxonomy value. |
| `posts` | `Post[]` | The current page slice. |
| `page` | `number` | 1-based page number. |
| `totalPages` | `number` | Total pages in this listing. |
| `basePath` | `string` | Empty for a root listing, or e.g. `tags/bun`, `docs`, `blog`. |
| `canonicalUrl` | `string` | Absolute URL for this page. |

### TaxonomyTemplate (`TaxonomyIndexProps`)

| Prop | Type | Notes |
| --- | --- | --- |
| `site` | `TSite` | Current site configuration. |
| `label` | `string` | Taxonomy name, e.g. `categories`, `tags`, or `authors`. |
| `names` | `string[]` | Sorted taxonomy values. |
| `title` | `string \| undefined` | Human-readable taxonomy title from config, when provided. |

### NotFoundTemplate (`NotFoundPageProps`)

Only `site` is passed. The template is optional: when it is missing or
`generate404` is `false`, the build skips both rendering and writing the 404
file. Its output path is configurable via `filenames.notFound`.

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
- A stylesheet link resolved with `outputFileName(site, 'styles')`, so custom
  `filenames.styles` values work.
- A footer credit and a repository link from the custom `site.repositoryUrl`
  field.
- One `<script type="module">` tag per island entrypoint, using
  `islandScriptFile()` from the package.

`PostPage.tsx` renders the plugin-generated `post.toc` table of contents when
present, before the article body. It builds canonical and previous/next links
with `entryUrl(post.slug, site)`, so it follows `urlStyle`.

The example also self-hosts the Ubuntu and Ubuntu Mono font files under
`static/fonts/` and loads them with `@font-face` in `static/main.css`. The
font licence is shipped alongside them.

## PageProps

`PageProps` includes `title`, `description`, `site`, `canonicalUrl`,
`imageUrl`, `pageType`, `publishedTime`, `modifiedTime`, `tags`, `noIndex`,
and `children`. Core only passes `PostPageProps` to `PostTemplate` and
`PageTemplate`; the `Page` wrapper is a convention you control.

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
set `useKinu: false`; see [Configuration](/configuration.html#kinu). If you
also omit `stylesheetPath`, the build skips emitting a stylesheet unless a
`styles` hook generates CSS.

## Plugin HTML transforms

Template rendering produces the complete HTML document. Plugin
`transformHtml` hooks then run in order on every document, with the output
`path`, document `kind` (`post`, `page`, `collection`, `listing`, `taxonomy`,
or `not-found`), and related post(s) in the hook context. That is the right
place to inject markup around the page, rewrite links, or add a banner. The
example's content plugins instead use `transformBody`, which runs before the
template and only sees the rendered body.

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
