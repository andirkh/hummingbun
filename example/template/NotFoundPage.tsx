import { absoluteUrl, outputFileName } from 'hummingbun';
import type { NotFoundPageProps } from 'hummingbun';
import Page from './Page';
import type { ExampleSiteConfig } from '../site.config';

function NotFoundPage({ site }: NotFoundPageProps<ExampleSiteConfig>) {
  return (
    <Page
      title="Not Found"
      description="The page you're looking for doesn't exist."
      site={site}
      canonicalUrl={absoluteUrl(
        outputFileName(site, 'notFound'),
        site.siteUrl,
      )}
    >
      <main class="site-main">
        <div class="not-found">
          <h1>404</h1>
          <p>The page you're looking for doesn't exist.</p>
          <a href="/" class="cta-button">
            Go back home
          </a>
        </div>
      </main>
    </Page>
  );
}

export default NotFoundPage;
