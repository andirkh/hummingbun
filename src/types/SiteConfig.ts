import type { CollectionsConfig } from "./Collection";
import type { FrontmatterOptions } from "./Frontmatter";
import type {
  BuildLogger,
  IslandBuildOptions,
  OutputFilenames,
  UrlStyle,
} from "./Output";
import type { SortConfig } from "./Sort";
import type { TaxonomiesConfig } from "./Taxonomy";
import type { MarkdownOptions, MdxOptions } from "./Render";

type MenuItem = { name: string; url: string };

type PostsIndexConfig = {
  /**
   * Directory relative to `distributionDir` for the paginated posts listing.
   * Defaults to `""` (the site root).
   */
  basePath?: string;
  /** Title passed to `PostListTemplate`. Defaults to `"Posts"`. */
  title?: string;
  /** Cards per page. Defaults to `site.pageSize`. */
  pageSize?: number;
};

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
  /**
   * Directory scanned and copied to `distributionDir`. Omit it (or set
   * `copyStatic: false`) to skip the static copy pass.
   */
  staticDir?: string;
  distributionDir: string;
  /**
   * Stylesheet read at build time. Optional: when neither this nor Kinu
   * produces CSS, no stylesheet is written.
   */
  stylesheetPath?: string;

  /**
   * Include files with `draft: true` (`true` or `"true"`). Drafts still run
   * through content hooks so plugins can inspect them. Defaults to `false`.
   */
  includeDrafts?: boolean;

  /** Write `sitemap.xml`. Defaults to `true`. */
  generateSitemap?: boolean;
  /** Write `robots.txt`. Defaults to `true`. */
  generateRobotsTxt?: boolean;
  /**
   * Render `NotFoundTemplate` to `404.html` (or `filenames.notFound`).
   * Defaults to `true`; when `NotFoundTemplate` is omitted the step is
   * skipped automatically.
   */
  generate404?: boolean;

  /**
   * Scan and copy `staticDir`. Defaults to `true`. Omit `staticDir` or set
   * this to `false` to skip the pass.
   */
  copyStatic?: boolean;

  /**
   * Merge pages with `menu: main` into `site.menu`, sorted by `weight`
   * descending. Defaults to `true`.
   */
  mergePageMenu?: boolean;

  /** Suppress the stdout build-duration message. Defaults to `false`. */
  quiet?: boolean;
  /** Optional sink for build messages. Defaults to `console.log`. */
  logger?: BuildLogger | ((message: string) => void);

  /**
   * Words per minute used for `post.readingTime`. Defaults to `200`.
   */
  readingTimeWpm?: number;

  /**
   * How post, page, and collection entry files map to URLs and output paths.
   * `"flat"` writes `<slug>.html`; `"directory"` writes `<slug>/index.html`.
   * Defaults to `"flat"`.
   */
  urlStyle?: UrlStyle;

  /**
   * Override output filenames for generated core assets. Paths are relative
   * to `distributionDir`.
   */
  filenames?: Partial<OutputFilenames>;

  /**
   * Additional directories that `ctx.emitFileTo(directory, path, content)` may
   * write to. `distributionDir` is always approved for `ctx.emitFile`.
   * Directories may be relative to the build cwd or absolute.
   */
  extraOutputDirs?: string[];

  /**
   * Overrides for `Bun.build` when bundling island entrypoints. Defaults are
   * still `target: "browser"` and `minify: true`.
   */
  islandBuild?: IslandBuildOptions;

  /**
   * Sorting for posts and pages. Each value can be a key (`date`, `weight`,
   * `title`, `slug`, or a custom frontmatter key), an object
   * `{ key, order }`, or a comparator `(a, b) => number`.
   */
  sort?: SortConfig;

  /**
   * Named content collections. Entries opt in with `collection: <name>`
   * frontmatter. Also accepts an array of definitions or a map of name to
   * definition.
   */
  collections?: CollectionsConfig;

  /**
   * Taxonomy configuration. Built-in `categories` and `tags` can be disabled
   * individually; custom taxonomies can be registered here.
   */
  taxonomies?: TaxonomiesConfig;

  /**
   * Configure or disable the paginated posts listing. `false` disables it.
   * Defaults to `basePath: ""`, `title: "Posts"`.
   */
  postsIndex?: boolean | PostsIndexConfig;

  /** Frontmatter splitting/parsing options. */
  frontmatter?: FrontmatterOptions;
  /** Markdown renderer override. */
  markdown?: MarkdownOptions;
  /**
   * MDX options: remark/rehype plugins passed to `@mdx-js/mdx`, or a custom
   * renderer that replaces MDX evaluation.
   */
  mdx?: MdxOptions;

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

export type { MenuItem, PostsIndexConfig, SiteConfig, SiteConfigBase };
