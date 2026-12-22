import { Prose, Badge } from 'kinu';
import { absoluteUrl, excerpt, toISODate } from 'hummingbun';
import type { PostPageProps } from 'hummingbun';
import Page from './Page';

function PostPage({ site, post, previous, next }: PostPageProps) {
  return (
    <Page
      title={post.title}
      description={post.description || excerpt(post)}
      site={site}
      canonicalUrl={absoluteUrl(`${post.slug}.html`, site.siteUrl)}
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
          <Prose
            class="post-content"
            dangerouslySetInnerHTML={{ __html: post.body }}
          />
        </article>
        {!post.isPage && (previous || next) && (
          <nav class="post-siblings" aria-label="More posts">
            {previous ? (
              <a href={`/${previous.slug}.html`} class="nav-link">
                <span class="nav-link-label">Older</span>
                ← {previous.title}
              </a>
            ) : (
              <span />
            )}
            {next ? (
              <a href={`/${next.slug}.html`} class="nav-link nav-link-next">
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
