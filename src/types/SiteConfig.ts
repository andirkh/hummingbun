type MenuItem = { name: string; url: string };

type SiteConfigBase = {
  title: string;
  subtitle: string;
  description: string;
  copyright: string;
  orgName: string;
  authorAvatar: string;
  authorName: string;
  authorUrl: string;
  language: string;
  googleSiteVerification: string;
  bingSiteVerification: string;
  rssUrl?: string;
  menu: MenuItem[];
  pageSize: number;
  siteUrl: string;

  contentDir: string;
  staticDir: string;
  distributionDir: string;
  stylesheetPath: string;

  /**
   * Whether to include Kinu's stylesheet in the generated `styles.css`.
   * Defaults to `true`. Set to `false` to use only `stylesheetPath`.
   */
  useKinu?: boolean;

  /**
   * Path to Kinu's CSS file. Required when `useKinu` is not `false`.
   */
  kinuStylesheetPath?: string;

  /**
   * File extensions scanned in `contentDir`. Defaults to `[".md", ".mdx"]`.
   * `.mdx` files are compiled as MDX; every other extension is rendered as
   * Markdown.
   */
  contentExtensions?: string[];

  islandEntrypoints?: string[];

  /**
   * Additional project-specific options are allowed at every level. They are
   * passed through to templates and plugins unchanged.
   */
  [key: string]: unknown;
};

/**
 * Extra project-specific options are allowed. They are passed through to
 * templates, plugins, and the `transformHtml` hook. Use the generic form to
 * give those options a concrete type:
 *
 * ```ts
 * type MySiteConfig = SiteConfig<{ repositoryUrl: string }>;
 * ```
 */
type SiteConfig<
  TExtensions extends object = Record<string, unknown>,
> = SiteConfigBase & TExtensions;

export type { MenuItem, SiteConfig, SiteConfigBase };
