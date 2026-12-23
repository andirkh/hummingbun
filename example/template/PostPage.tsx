import { Prose, Badge } from 'kinu';
import { absoluteUrl, entryUrl, excerpt, toISODate } from 'hummingbun';
import type { PostPageProps } from 'hummingbun';
import Page from './Page';
import type { ExampleSiteConfig } from '../site.config';
import type { TocEntry } from '../plugins/toc';

function PostPage({
  site,
  post,
  previous,
  next,
}: PostPageProps<ExampleSiteConfig>) {
  const toc = post.toc as TocEntry[] | undefined;

  return (
    <Page
      title={post.title}
      description={post.description || excerpt(post)}
      site={site}
      canonicalUrl={absoluteUrl(entryUrl(post.slug, site), site.siteUrl)}
      imageUrl={absoluteUrl('/favicon.png', site.siteUrl)}
      pageType={post.isPage ? 'website' : 'article'}
      publishedTime={toISODate(post.date)}
    >
      <main class="site-main">
        <article class="post">
          <header class="post-header">
            {post.tags?.length > 0 && (
              <div class="post-tags">
                {post.tags.map((tag) => (
                  <Badge key={tag} variant="secondary">
                    #{tag}
                  </Badge>
                ))}
              </div>
            )}
            <h1 class="post-title">{post.title}</h1>
            {!post.isPage && post.date && (
              <div class="post-meta">
                <time datetime={toISODate(post.date)}>
                  {toISODate(post.date)}
                </time>
                <span class="post-separator">·</span>
                <span>{post.readingTime} min read</span>
              </div>
            )}
          </header>
          {toc && toc.length > 0 && (
            <nav class="post-toc" aria-label="On this page">
              <p class="post-toc-title">On this page</p>
              <ul class="post-toc-list">
                {toc.map((item) => (
                  <li
                    key={item.id}
                    class={`post-toc-item post-toc-depth-${item.depth}`}
                  >
                    <a href={`#${item.id}`}>{item.text}</a>
                  </li>
                ))}
              </ul>
            </nav>
          )}
          <Prose
            class="post-content"
            dangerouslySetInnerHTML={{ __html: post.body }}
          />
        </article>
        {!post.isPage && (previous || next) && (
          <nav class="post-siblings" aria-label="More posts">
            {previous ? (
              <a href={entryUrl(previous.slug, site)} class="nav-link">
                <span class="nav-link-label">Older</span>
                ← {previous.title}
              </a>
            ) : (
              <span />
            )}
            {next ? (
              <a href={entryUrl(next.slug, site)} class="nav-link nav-link-next">
                <span class="nav-link-label">Newer</span>
                {next.title} →
              </a>
            ) : (
              <span />
            )}
          </nav>
        )}
        <nav class="post-nav">
          <a href="/" class="nav-link">
            ← Back to Home
          </a>
        </nav>
      </main>
    </Page>
  );
}

export default PostPage;
