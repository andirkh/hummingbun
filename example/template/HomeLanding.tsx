import { entryUrl } from 'hummingbun';
import type { ExampleSiteConfig } from '../site.config';

function HomeLanding({ site }: { site: ExampleSiteConfig }) {
  return (
    <>
      <section class="home-hero">
        <p class="home-hero-eyebrow">a tool</p>
        <h1 class="home-hero-title">For the indie web developer.</h1>
        <p class="home-hero-subhead">
          Hummingbun is a small static site tool for people who still like
          making weird, personal things on the internet. No waiting on a
          platform to ship a feature... just the web they actually pictured.
        </p>
        <div class="home-hero-actions">
          <a class="home-hero-cta" href={entryUrl('getting-started', site)}>
            Read the docs{' '}
            <span class="home-hero-cta-arrow" aria-hidden="true">
              →
            </span>
          </a>
          <a class="home-hero-cta-secondary" href="#what-it-is">
            See how it works
          </a>
        </div>
      </section>

      <hr class="home-rule" />

      <section
        class="home-what"
        id="what-it-is"
        aria-labelledby="what-it-is-label"
      >
        <h2 class="home-section-label" id="what-it-is-label">
          01 / no bloat
        </h2>
        <div class="home-what-body">
          <p>
            You don’t really need a database, an admin panel, or a hosted
            platform deciding what your site is allowed to be.
          </p>
          <p>
            Your site is just pure HTML, CSS, JavaScript, and JSON, like it was.
            Not a bloated JavaScript framework. Build-time plugins do the heavy
            lifting before a page even exists. Islands and widgets let you drop
            in interactivity only where you actually need it.
          </p>
          <p>
            It builds fast, stays easy to tinker with, and belongs to you from
            the first line to the last byte.
          </p>
        </div>
      </section>

      <hr class="home-rule" />

      <section class="home-compare">
        <h2 class="home-compare-title">
          WordPress and Tumblr are built to be platforms. Hummingbun is just
          built to be yours.
        </h2>
        <p class="home-compare-lead">
          It’s for the site those platforms can’t quite give you... shaped for
          one person, one project, or one odd idea that doesn’t fit in a feed:
        </p>
        <ul class="home-compare-list">
          <li>not only a blog, but</li>
          <li>a digital garden</li>
          <li>a whimsical personal web</li>
          <li>a landing page for hidden gem coffee shop</li>
          <li>your own Instagram without the algorithm</li>
          <li>many more</li>
        </ul>
      </section>
    </>
  );
}

export default HomeLanding;
