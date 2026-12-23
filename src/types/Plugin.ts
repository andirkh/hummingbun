import type { ComponentType } from "preact";
import type { CollectionDefinition } from "./Collection";
import type { FrontmatterResult } from "./Frontmatter";
import type { MaybePromise } from "./MaybePromise";
import type { Post } from "./Post";
import type { PostPageProps } from "./PostPageProps";
import type { BundledIsland } from "./Output";
import type { MenuItem, SiteConfig, SiteConfigBase } from "./SiteConfig";
import type { SortEntries } from "./Sort";
import type { TaxonomyDefinition } from "./Taxonomy";

/**
 * Template component accepted by `resolveTemplate`. The site prop is typed as
 * `any` so generic plugins remain assignable to plugin arrays with a more
 * specific site config.
 */
type EntryTemplateComponent = ComponentType<PostPageProps<any>>;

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
  /**
   * Collection entries keyed by collection name. Entries with
   * `collection: <name>` frontmatter are grouped here.
   */
  collections: Record<string, Post[]>;
  /**
   * Entries marked as drafts, even when `includeDrafts` is false. Use this
   * (or `post.draft`) to inspect unfinished content from plugins.
   */
  drafts: Post[];
  /** Mutable shared state for the current build. Use namespaced keys. */
  data: Record<string, unknown>;
  /**
   * Write a file under `distributionDir`. `path` is relative to the output
   * directory; paths that escape it are rejected.
   */
  emitFile(path: string, content: string | Uint8Array): Promise<void>;
  /**
   * Write a file inside an approved output directory. `directory` must match
   * `distributionDir` or an entry in `site.extraOutputDirs`; `path` is
   * resolved inside that directory.
   */
  emitFileTo(
    directory: string,
    path: string,
    content: string | Uint8Array,
  ): Promise<void>;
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
    /** Whether the current frontmatter marks the entry as a draft. */
    isDraft: boolean;
    /** The post once it exists (available to `transformPost`). */
    post?: Post;
  };

type HtmlKind =
  | "post"
  | "page"
  | "collection"
  | "listing"
  | "taxonomy"
  | "not-found";

type HtmlInfo = {
  /** Output path relative to `distributionDir`, e.g. `guides/hello.html`. */
  path: string;
  kind: HtmlKind;
  /** Present for post, page, and collection entry renders. */
  post?: Post;
  /** Present for collection entry renders. */
  collection?: string;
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
  label?: string;
  names?: string[];
};

type HtmlContext<TSite extends SiteConfigBase = SiteConfig> =
  BuildContext<TSite> & HtmlInfo;

type TemplateResolutionContext<TSite extends SiteConfigBase = SiteConfig> =
  BuildContext<TSite> & {
    /** The entry being rendered. */
    post: Post;
    isPage: boolean;
    /** The `template` frontmatter value, when present. */
    templateName?: string;
    /** The collection name, when the entry belongs to a collection. */
    collection?: string;
    /** The template selected before plugins ran. */
    defaultTemplate: EntryTemplateComponent;
  };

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

  /**
   * Per content file: return a parsed frontmatter/body result to bypass the
   * built-in parser. Return `undefined` to use the next plugin or the default.
   */
  parseFrontmatter?: (
    source: string,
    ctx: ContentContext<TSite>,
  ) => MaybePromise<FrontmatterResult | void>;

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

  /**
   * Per content file: render a non-MDX Markdown source to HTML. Return a
   * string to replace `Bun.markdown.html`, or `undefined` to use the next
   * plugin or configured renderer.
   */
  renderMarkdown?: (
    source: string,
    ctx: ContentContext<TSite>,
  ) => MaybePromise<string | void>;

  /**
   * Per content file: render an MDX source to HTML. Return a string to replace
   * the built-in MDX evaluator, or `undefined` to use the next plugin or
   * configured renderer.
   */
  renderMdx?: (
    source: string,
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

  /**
   * Resolve or reorder posts, pages, and collection entries after the
   * configured sorting and before previous/next links and listings are built.
   * Mutate arrays in place or return replacement arrays.
   */
  sort?: (
    entries: SortEntries,
    ctx: BuildContext<TSite>,
  ) => MaybePromise<SortEntries | void>;

  /**
   * Register or adjust taxonomy definitions before archives and the sitemap
   * are generated.
   */
  taxonomies?: (
    taxonomies: TaxonomyDefinition[],
    ctx: BuildContext<TSite>,
  ) => MaybePromise<TaxonomyDefinition[] | void>;

  /**
   * Register or adjust content collections before entries are resolved for
   * rendering and listing.
   */
  collections?: (
    collections: CollectionDefinition[],
    ctx: BuildContext<TSite>,
  ) => MaybePromise<CollectionDefinition[] | void>;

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

  /**
   * Choose the Preact template used to render one entry. Receives the
   * currently selected template and returns a replacement, or `undefined` to
   * keep it.
   */
  resolveTemplate?: (
    template: EntryTemplateComponent,
    ctx: TemplateResolutionContext<TSite>,
  ) => MaybePromise<EntryTemplateComponent | void>;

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
   * Transform each bundled island artifact (JavaScript, source maps, chunks,
   * assets) before it is written. Return a replacement artifact, `null` to
   * skip it, or `undefined` to keep it.
   */
  transformBundledIsland?: (
    island: BundledIsland,
    ctx: BuildContext<TSite>,
  ) => MaybePromise<BundledIsland | null | void>;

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
  EntryTemplateComponent,
  HtmlContext,
  HtmlInfo,
  HtmlKind,
  HtmlTransformer,
  HummingbunPlugin,
  SitemapEntry,
  SitemapTransformer,
  StaticFile,
  TemplateResolutionContext,
  TextTransformer,
};
