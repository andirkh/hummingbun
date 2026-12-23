import { entryUrl, excerpt } from 'hummingbun';
import type { PostListProps } from 'hummingbun';
import HomeLanding from './HomeLanding';
import HomeSignoff from './HomeSignoff';
import HomeUpdates from './HomeUpdates';
import Page from './Page';
import type { ExampleSiteConfig } from '../site.config';

function PostList({
  site,
  title,
  posts,
  page,
  totalPages,
  basePath,
  canonicalUrl,
}: PostListProps<ExampleSiteConfig>) {
  const prefix = basePath ? `/${basePath}` : '';
  const pageUrl = (target: number) =>
    target === 1 ? `${prefix}/` : `${prefix}/page/${target}.html`;
  const isHome = basePath === '' && page === 1;

  return (
    <Page
      title={title}
      site={site}
      canonicalUrl={canonicalUrl}
      footer={
        isHome ? <HomeSignoff site={site} /> : undefined
      }
    >
      {isHome ? (
        <main class="site-main site-main-landing">
          <HomeLanding site={site} />
          <hr class="home-rule" />
          <HomeUpdates site={site} title={title} posts={posts} />
        </main>
      ) : (
        <main class="site-main">
          <header class="list-header">
            <h1 class="list-title">{title}</h1>
          </header>
          <div class="post-list">
            {posts.map((post) => (
              <article key={post.slug} class="post-card">
                <header class="post-card-header">
                  <a href={entryUrl(post.slug, site)} class="post-card-link">
                    <h2 class="post-card-title">{post.title}</h2>
                  </a>
                  <div class="post-card-meta">
                    {post.date && <time datetime={post.date}>{post.date}</time>}
                    <span class="post-separator">·</span>
                    <span>{post.readingTime} min read</span>
                  </div>
                </header>
                <p class="post-card-excerpt">
                  {post.description || excerpt(post)}
                </p>
                <a href={entryUrl(post.slug, site)} class="post-card-read-more">
                  Read more →
                </a>
              </article>
            ))}
          </div>
          {totalPages > 1 && (
            <nav class="pagination" aria-label="Pagination">
              {page > 1 ? (
                <a class="pagination-link" href={pageUrl(page - 1)}>
                  ← Newer
                </a>
              ) : (
                <span />
              )}
              <span class="pagination-status">
                Page {page} of {totalPages}
              </span>
              {page < totalPages ? (
                <a class="pagination-link" href={pageUrl(page + 1)}>
                  Older →
                </a>
              ) : (
                <span />
              )}
            </nav>
          )}
        </main>
      )}
    </Page>
  );
}

export default PostList;
