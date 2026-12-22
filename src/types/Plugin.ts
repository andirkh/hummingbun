import type { MaybePromise } from "./MaybePromise";
import type { Post } from "./Post";
import type { MenuItem, SiteConfig, SiteConfigBase } from "./SiteConfig";

/**
 * Shared state for one build. Passed to every plugin hook. Plugins can use
 * `data` for cross-plugin communication and `emitFile` to write additional
 * artifacts into `distributionDir`.
 */
type BuildContext<TSite extends SiteConfigBase = SiteConfig> = {
  /** The resolved site configuration, including project-specific fields. */
  site: TSite;
  /** Mutable content list. Available after the content-loading phase starts. */
  posts: Post[];
  pages: Post[];
  /** Mutable shared state for the current build. Use namespaced keys. */
  data: Record<string, unknown>;
  /**
   * Write a file under `distributionDir`. `path` is relative to the output
   * directory; paths that escape it are rejected.
   */
  emitFile(path: string, content: string | Uint8Array): Promise<void>;
};

type ContentContext<TSite extends SiteConfigBase = SiteConfig> =
  BuildContext<TSite> & {
    /** Path relative to `contentDir`, including the file extension. */
    path: string;
    /** Lowercase extension including the leading dot, e.g. `.md` or `.mdx`. */
    extension: string;
    /** Path relative to `contentDir` without the extension. */
    slug: string;
    /**
     * Parsed frontmatter. It is empty before parsing, then holds the current
     * value passed through the `transformFrontmatter` chain.
     */
    frontmatter: Record<string, unknown>;
    /** The post once it exists (available to `transformPost`). */
    post?: Post;
  };

type HtmlKind = "post" | "page" | "listing" | "taxonomy" | "not-found";

type HtmlInfo = {
  /** Output path relative to `distributionDir`, e.g. `guides/hello.html`. */
  path: string;
  kind: HtmlKind;
  /** Present for post and page renders. */
  post?: Post;
  /** Present for listings and the taxonomy index. */
  title?: string;
  /** Present for paginated listings. */
  page?: number;
  totalPages?: number;
  /** Present for paginated listings; empty for the homepage. */
  basePath?: string;
  /** Present for paginated listings: the posts on this page. */
  items?: Post[];
  /** Present for the taxonomy index. */
  label?: "categories" | "tags";
  names?: string[];
};

type HtmlContext<TSite extends SiteConfigBase = SiteConfig> =
  BuildContext<TSite> & HtmlInfo;

type StaticFile = {
  /** Path relative to `staticDir` and `distributionDir`. */
  path: string;
  content: Uint8Array;
};

type SitemapEntry = {
  loc: string;
  lastmod?: string;
  changefreq: string;
  priority: string;
};

type HtmlTransformer = (html: string, info: HtmlInfo) => MaybePromise<string>;
type SitemapTransformer = (
  entries: SitemapEntry[],
) => MaybePromise<SitemapEntry[]>;
type TextTransformer = (text: string) => MaybePromise<string>;

type HummingbunPlugin<TSite extends SiteConfigBase = SiteConfig> = {
  /** Unique, human-readable name used in error messages. */
  name: string;
  /**
   * Ordering relative to other plugins. `pre` runs first, `post` runs last,
   * and plugins without a value run in array order in the middle.
   */
  enforce?: "pre" | "normal" | "post";

  /** Runs before the build. Return a partial config to merge into site. */
  config?: (
    site: TSite,
    ctx: BuildContext<TSite>,
  ) => MaybePromise<Partial<TSite> | void>;

  /** Runs once after config hooks and before content is read. */
  buildStart?: (ctx: BuildContext<TSite>) => MaybePromise<void>;

  /** Per content file: raw file text, before frontmatter is parsed. */
  transformSource?: (
    source: string,
    ctx: ContentContext<TSite>,
  ) => MaybePromise<string | void>;

  /** Per content file: parsed frontmatter. Return a replacement object. */
  transformFrontmatter?: (
    frontmatter: Record<string, unknown>,
    ctx: ContentContext<TSite>,
  ) => MaybePromise<Record<string, unknown> | void>;

  /** Per content file: Markdown or MDX source, before rendering. */
  transformMarkdown?: (
    markdown: string,
    ctx: ContentContext<TSite>,
  ) => MaybePromise<string | void>;

  /** Per content file: rendered body HTML. Return replacement HTML. */
  transformBody?: (
    html: string,
    ctx: ContentContext<TSite>,
  ) => MaybePromise<string | void>;

  /** Per content file: the Post after frontmatter and body are built. */
  transformPost?: (
    post: Post,
    ctx: ContentContext<TSite>,
  ) => MaybePromise<Post | void>;

  /** After every content file is loaded. The post/page arrays are mutable. */
  contentLoaded?: (ctx: BuildContext<TSite>) => MaybePromise<void>;

  /** Adjust the site menu after page menu entries have been added. */
  menu?: (
    menu: MenuItem[],
    ctx: BuildContext<TSite>,
  ) => MaybePromise<MenuItem[] | void>;

  /**
   * Adjust the island entrypoint list before rendering and bundling. Return a
   * replacement list; templates that read `site.islandEntrypoints` will see
   * the updated value.
   */
  islands?: (
    entrypoints: string[],
    ctx: BuildContext<TSite>,
  ) => MaybePromise<string[] | void>;

  /** Transform every generated HTML document before it is written. */
  transformHtml?: (
    html: string,
    ctx: HtmlContext<TSite>,
  ) => MaybePromise<string | void>;

  /** Transform the sitemap URL list before it is serialized to XML. */
  sitemap?: (
    entries: SitemapEntry[],
    ctx: BuildContext<TSite>,
  ) => MaybePromise<SitemapEntry[] | void>;

  /** Transform the generated `robots.txt` text. */
  robotsTxt?: (
    text: string,
    ctx: BuildContext<TSite>,
  ) => MaybePromise<string | void>;

  /** Transform the concatenated `styles.css` text. */
  styles?: (css: string, ctx: BuildContext<TSite>) => MaybePromise<string | void>;

  /**
   * Transform one static file before it is copied. Return `null` to skip the
   * file, or a replacement `{ path, content }` object.
   */
  transformStaticFile?: (
    file: StaticFile,
    ctx: BuildContext<TSite>,
  ) => MaybePromise<StaticFile | null | void>;

  /** Runs after the site has been written, including island bundles. */
  buildEnd?: (ctx: BuildContext<TSite>) => MaybePromise<void>;
};

export type {
  BuildContext,
  ContentContext,
  HtmlContext,
  HtmlInfo,
  HtmlKind,
  HtmlTransformer,
  HummingbunPlugin,
  SitemapEntry,
  SitemapTransformer,
  StaticFile,
  TextTransformer,
};
