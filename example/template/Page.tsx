import Head from './Head';
import { asset, islandScriptFile, outputFileName } from 'hummingbun';
import type { PageProps } from 'hummingbun';
import type { ExampleSiteConfig } from '../site.config';
import Island from '../components/Island';
import Search from '../components/Search';

function Page({
  title,
  description,
  site,
  canonicalUrl,
  imageUrl,
  pageType,
  publishedTime,
  children,
}: PageProps<ExampleSiteConfig>) {
  const siteUrl = site.siteUrl.replace(/\/$/, '');
  const currentPath =
    canonicalUrl && canonicalUrl.startsWith(siteUrl)
      ? canonicalUrl.slice(siteUrl.length) || '/'
      : '/';

  return (
    <html lang={site.language || 'en'} data-color-scheme="dark">
      <head>
        <Head
          title={title}
          description={description}
          site={site}
          canonicalUrl={canonicalUrl}
          imageUrl={imageUrl}
          pageType={pageType}
          publishedTime={publishedTime}
        />
        <link
          rel="stylesheet"
          href={asset(outputFileName(site, 'styles'))}
        />
        <link rel="icon" href="/favicon.png" type="image/png" />
      </head>
      <body class="bg-cutting-mat">
        <div class="site-shell">
          <aside class="site-sidebar">
            <div class="sidebar-brand">
              <a href="/" class="site-title">
                {site.title}
              </a>
              <p class="site-subtitle">{site.subtitle}</p>
            </div>
            <Island
              class="site-search"
              name="search"
              component={Search}
              props={{
                src: site.searchIndexUrl,
                placeholder: 'Search docs…',
              }}
            />
            <nav class="site-menu" aria-label="Documentation navigation">
              <span class="site-menu-label">Documentation</span>
              {site.menu.map((item) => (
                <a
                  key={item.url}
                  href={item.url}
                  class={
                    item.url === currentPath
                      ? 'site-menu-link is-active'
                      : 'site-menu-link'
                  }
                  aria-current={item.url === currentPath ? 'page' : undefined}
                >
                  {item.name}
                </a>
              ))}
            </nav>
          </aside>
          <div class="site-content">
            {children}
            <footer class="site-footer">
              <p>
                {site.copyright}
                {' · '}
                <a class="site-footer-link" href={site.repositoryUrl}>
                  Source
                </a>
              </p>
            </footer>
          </div>
        </div>
        {(site.islandEntrypoints ?? []).map((entrypoint) => (
          <script
            key={entrypoint}
            type="module"
            src={`/${islandScriptFile(entrypoint)}`}
          />
        ))}
      </body>
    </html>
  );
}

export default Page;
