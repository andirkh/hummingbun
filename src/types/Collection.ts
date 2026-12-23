import type { Post } from "./Post";
import type { SortSpec } from "./Sort";

type CollectionListingConfig = {
  /** Base path for the collection listing. Defaults to the collection name. */
  basePath?: string;
  /** Listing title. Defaults to the collection title or name. */
  title?: string;
  /** Cards per page. Defaults to `site.pageSize`. */
  pageSize?: number;
};

type CollectionDefinition = {
  /** Collection name, matched by `collection` frontmatter. */
  name: string;
  /** Default listing title. Defaults to `name`. */
  title?: string;
  /**
   * Generate a paginated listing for this collection. Defaults to `true`.
   * Pass `false` to keep the collection grouping without a listing page.
   */
  listing?: boolean | CollectionListingConfig;
  /** Sort order for entries in this collection. Defaults to `site.sort.posts`. */
  sort?: SortSpec;
  /** Whether entries receive previous/next neighbors. Defaults to `true`. */
  previousNext?: boolean;
  /** Include collection entries and its listing in `sitemap.xml`. Defaults to `true`. */
  sitemap?: boolean;
};

type CollectionConfigValue =
  | boolean
  | Partial<Omit<CollectionDefinition, "name">>;

type CollectionsConfig =
  | CollectionDefinition[]
  | Record<string, CollectionConfigValue | undefined>;

type SitemapCollection = {
  name: string;
  entries: Post[];
  listing?: { basePath: string } | false;
};

export type {
  CollectionConfigValue,
  CollectionDefinition,
  CollectionListingConfig,
  CollectionsConfig,
  SitemapCollection,
};
