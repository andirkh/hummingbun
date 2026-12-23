import type { ComponentChildren } from 'preact';
import Head from './Head';
import { asset, entryUrl, islandScriptFile, outputFileName } from 'hummingbun';
import type { MenuItem, PageProps } from 'hummingbun';
import type { ExampleSiteConfig } from '../site.config';
import Island from '../components/Island';
import Search from '../components/Search';

function NavLink({
  item,
  currentPath,
}: {
  item: MenuItem;
  currentPath: string;
}) {
  return (
    <a
      href={item.url}
      class={
        item.url === currentPath ? 'site-menu-link is-active' : 'site-menu-link'
      }
      aria-current={item.url === currentPath ? 'page' : undefined}
    >
      {item.name}
    </a>
  );
}

function Page({
  title,
  description,
  site,
  canonicalUrl,
  imageUrl,
  pageType,
  publishedTime,
  children,
  footer,
}: PageProps<ExampleSiteConfig> & { footer?: ComponentChildren }) {
  const siteUrl = site.siteUrl.replace(/\/$/, '');
  const currentPath =
    canonicalUrl && canonicalUrl.startsWith(siteUrl)
      ? canonicalUrl.slice(siteUrl.length) || '/'
      : '/';
  const sections = site.docsNav.map((section) => ({
    title: section.title,
    items: section.slugs
      .map((slug) =>
        site.menu.find((item) => item.url === entryUrl(slug, site)),
      )
      .filter((item): item is MenuItem => item !== undefined),
  }));
  const sectionUrls = new Set(
    sections.flatMap((section) => section.items.map((item) => item.url)),
  );
  const topLevelItems = site.menu.filter(
    (item) => !sectionUrls.has(item.url),
  );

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
          <div class="mobile-bar">
            <a href="/" class="mobile-bar-title">
              {site.title}
            </a>
            <button
              class="sidebar-toggle"
              type="button"
              aria-expanded="false"
              aria-controls="site-sidebar"
            >
              <span class="sidebar-toggle-icon" aria-hidden="true">
                ☰
              </span>
              <span class="sidebar-toggle-label">Menu</span>
            </button>
          </div>
          <aside class="site-sidebar" id="site-sidebar">
            <div class="sidebar-drawer-head">
              <button
                class="sidebar-close"
                type="button"
                aria-label="Close menu"
              >
                <span aria-hidden="true">✕</span>
              </button>
            </div>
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
              {topLevelItems.map((item) => (
                <NavLink key={item.url} item={item} currentPath={currentPath} />
              ))}
              {sections.map((section) => (
                <div class="site-menu-section" key={section.title}>
                  <span class="site-menu-label">{section.title}</span>
                  {section.items.map((item) => (
                    <NavLink
                      key={item.url}
                      item={item}
                      currentPath={currentPath}
                    />
                  ))}
                </div>
              ))}
            </nav>
          </aside>
          <div class="sidebar-overlay" aria-hidden="true"></div>
          <div class="site-content">
            {children}
            {footer ?? (
              <footer class="site-footer">
                <p>
                  {site.copyright}
                  {' · '}
                  <a class="site-footer-link" href={site.repositoryUrl}>
                    Source
                  </a>
                </p>
              </footer>
            )}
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
