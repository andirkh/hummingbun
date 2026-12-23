import { entryUrl } from 'hummingbun';
import type { ExampleSiteConfig } from '../site.config';

function HomeSignoff({
  site,
}: {
  site: ExampleSiteConfig;
}) {
  return (
    <footer class="site-footer home-signoff">
      <div class="home-signoff-inner">
        <p class="home-signoff-text">
          Your imagination is the only feature request you need to write down
          now.
        </p>
        <p class="home-signoff-note">
          made for the misfits, the tinkerers, and the people who see the web
          differently.
        </p>
        <nav class="home-signoff-links" aria-label="Footer links">
          <a href={entryUrl('getting-started', site)}>Documentation</a>
          <a href={site.repositoryUrl}>GitHub</a>
          <a href={`${site.repositoryUrl}/tree/main/create`}>
            Starter template
          </a>
          <a href="#last-update">Last Update</a>
        </nav>
      </div>
    </footer>
  );
}

export default HomeSignoff;
