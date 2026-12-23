type TaxonomyDefinition = {
  /** Output directory and default property name, e.g. `categories`. */
  name: string;
  /** Post property/frontmatter key holding the values. Defaults to `name`. */
  key?: string;
  /** Human-readable title for the taxonomy index. Defaults to `name`. */
  title?: string;
  /** Set to `false` to keep the definition but skip generating it. */
  enabled?: boolean;
};

type TaxonomyConfigValue =
  | boolean
  | Partial<Omit<TaxonomyDefinition, "name">>;

type TaxonomiesConfig =
  | TaxonomyDefinition[]
  | Record<string, TaxonomyConfigValue | undefined>;

type SitemapTaxonomy = {
  /** Output directory, e.g. `tags`. */
  name: string;
  /** Taxonomy values under that directory. */
  names: string[];
};

export type {
  SitemapTaxonomy,
  TaxonomiesConfig,
  TaxonomyConfigValue,
  TaxonomyDefinition,
};
