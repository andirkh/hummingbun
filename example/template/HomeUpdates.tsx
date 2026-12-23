import { entryUrl, excerpt } from 'hummingbun';
import type { Post } from 'hummingbun';
import type { ExampleSiteConfig } from '../site.config';

function HomeUpdates({
  site,
  title,
  posts,
}: {
  site: ExampleSiteConfig;
  title: string;
  posts: Post[];
}) {
  return (
    <section
      class="home-updates"
      id="last-update"
      aria-labelledby="last-update-label"
    >
      <h2 class="home-section-label" id="last-update-label">
        02 / {title.toLowerCase()}
      </h2>
      <div class="home-updates-body">
        {posts.length === 0 ? (
          <p class="home-updates-empty">No updates yet.</p>
        ) : (
          <ol class="home-updates-list">
            {posts.map((post) => (
              <li class="home-update" key={post.slug}>
                <article>
                  <p class="home-update-meta">
                    {post.date && (
                      <time datetime={post.date}>{post.date}</time>
                    )}
                    {post.date && (
                      <span
                        class="home-update-meta-separator"
                        aria-hidden="true"
                      >
                        ·
                      </span>
                    )}
                    <span>{post.readingTime} min read</span>
                  </p>
                  <h3 class="home-update-title">
                    <a href={entryUrl(post.slug, site)}>{post.title}</a>
                  </h3>
                  <p class="home-update-excerpt">
                    {post.description || excerpt(post)}
                  </p>
                  <a
                    class="home-update-link"
                    href={entryUrl(post.slug, site)}
                  >
                    Read more <span aria-hidden="true">→</span>
                  </a>
                </article>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}

export default HomeUpdates;
