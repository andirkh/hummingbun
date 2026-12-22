import type { TaxonomyIndexProps } from 'hummingbun';
import Page from './Page';
import type { ExampleSiteConfig } from '../site.config';

function TaxonomyIndex({
  site,
  label,
  names,
}: TaxonomyIndexProps<ExampleSiteConfig>) {
  const heading = label.charAt(0).toUpperCase() + label.slice(1);
  const noun = label === 'categories' ? 'category' : 'tag';

  return (
    <Page
      title={heading}
      description={`Browse posts by ${label}`}
      site={site}
      canonicalUrl={`${site.siteUrl}/${label}/`}
    >
      <main class="site-main">
        <h1 class="taxonomy-title">{heading}</h1>
        <p class="taxonomy-description">Browse posts by {noun}.</p>
        <div class="taxonomy-list">
          {names.map((name) => (
            <a key={name} href={`/${label}/${name}/`} class="taxonomy-item">
              {name}
            </a>
          ))}
        </div>
      </main>
    </Page>
  );
}

export default TaxonomyIndex;
